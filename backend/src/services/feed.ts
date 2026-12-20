import type { Env } from '../types.js';
import { getFeedWeights, getPreferenceProfile, type FeedWeights, type PreferenceProfile } from './preferences.js';

interface CandidateRow {
  id: string;
  user_id: string;
  caption: string | null;
  location: string | null;
  visibility: string;
  likes_count: number;
  comments_count: number;
  comments_disabled?: number;
  tagged_user_ids?: string | null;
  created_at: string;
  updated_at: string;
  username: string;
  full_name: string;
  avatar_url: string | null;
  is_verified: number;
  is_following: number;
  category?: string;
  format?: string;
}

interface RankedCandidate {
  row: CandidateRow;
  score: number;
  category: string;
  format: string;
}

export interface FeedPage {
  items: any[];
  nextCursor: string | null;
  hasMore: boolean;
}

const CANDIDATE_LIMIT = 240;
const CACHE_TTL_SECONDS = 45;

function encodeCursor(offset: number): string {
  let binary = '';
  for (const byte of new TextEncoder().encode(JSON.stringify({ o: offset }))) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeCursor(cursor?: string | null): number {
  if (!cursor) return 0;
  try {
    const padded = cursor.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (cursor.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as { o?: number };
    return Math.max(0, Number(parsed.o) || 0);
  } catch {
    // Backwards compatibility with the old ISO-timestamp cursor.
    return 0;
  }
}

function scoreCandidate(
  row: CandidateRow,
  weights: FeedWeights,
  profile: PreferenceProfile,
  seenRecently: boolean
): { score: number; category: string; format: string } {
  const category = row.category || 'general';
  const format = row.format === 'video' ? 'video' : 'image';
  const ageHours = Math.max(0, (Date.now() - new Date(row.created_at).getTime()) / 3_600_000);

  const recency = 1 / (1 + ageHours / 18);
  const engagement = Math.min(1, Math.log1p(row.likes_count + row.comments_count * 2) / 6);
  const relationship = row.is_following ? 1 : 0.12;
  const creatorAffinity = profile.creators[row.user_id] ?? 0;
  const categoryAffinity = profile.interests[category] ?? 0;
  const formatAffinity = profile.formats[format] ?? 0.5;
  const negative =
    (profile.negative[`creator:${row.user_id}`] ?? 0) * 0.6 +
    (profile.negative[`category:${category}`] ?? 0) * 0.4;
  const seenPenalty = seenRecently ? 1 : 0;

  const score =
    weights.relationship * relationship +
    weights.engagement * engagement +
    weights.recency * recency +
    weights.affinity * (creatorAffinity * 0.6 + categoryAffinity * 0.4) +
    weights.format * formatAffinity -
    weights.seenPenalty * seenPenalty -
    weights.negative * negative;

  return { score, category, format };
}

/**
 * Applies a greedy diversity pass so one creator or one category cannot
 * dominate a page, while keeping the ranking order for everything else.
 */
function diversify(ranked: RankedCandidate[], weights: FeedWeights): RankedCandidate[] {
  const remaining = [...ranked];
  const result: RankedCandidate[] = [];
  const perCreator = new Map<string, number>();
  const perCategory = new Map<string, number>();

  while (remaining.length > 0) {
    let bestIndex = 0;
    for (let i = 0; i < remaining.length; i++) {
      const candidate = remaining[i];
      const creatorCount = perCreator.get(candidate.row.user_id) ?? 0;
      const categoryCount = perCategory.get(candidate.category) ?? 0;
      if (creatorCount < 2 && categoryCount < 3) {
        bestIndex = i;
        break;
      }
    }
    const [picked] = remaining.splice(bestIndex, 1);
    result.push(picked);
    perCreator.set(picked.row.user_id, (perCreator.get(picked.row.user_id) ?? 0) + 1);
    perCategory.set(picked.category, (perCategory.get(picked.category) ?? 0) + 1);
  }

  // The diversity weight controls how strongly repeated creators are damped.
  if (weights.diversity > 0) {
    const counts = new Map<string, number>();
    return result.map((candidate) => {
      const seen = counts.get(candidate.row.user_id) ?? 0;
      counts.set(candidate.row.user_id, seen + 1);
      return { ...candidate, score: candidate.score - seen * weights.diversity * 0.05 };
    }).sort((a, b) => b.score - a.score);
  }
  return result;
}

async function hydrate(
  env: Env,
  rows: CandidateRow[],
  viewerId: string | null
): Promise<any[]> {
  if (rows.length === 0) return [];
  const ids = rows.map((row) => row.id);
  const placeholders = ids.map(() => '?').join(',');

  const [media, engagement] = await Promise.all([
    env.DB.prepare(
      `SELECT id, post_id, media_url, thumbnail_url, media_type, width, height, aspect_ratio, alt_text, order_index
       FROM post_media WHERE post_id IN (${placeholders}) ORDER BY order_index ASC`
    )
      .bind(...ids)
      .all<any>(),
    viewerId
      ? env.DB.prepare(
          `SELECT post_id,
                  MAX(CASE WHEN kind = 'like' THEN 1 ELSE 0 END) AS is_liked,
                  MAX(CASE WHEN kind = 'save' THEN 1 ELSE 0 END) AS is_saved
           FROM (
             SELECT post_id, 'like' AS kind FROM post_likes WHERE user_id = ? AND post_id IN (${placeholders})
             UNION ALL
             SELECT post_id, 'save' AS kind FROM saved_posts WHERE user_id = ? AND post_id IN (${placeholders})
           ) GROUP BY post_id`
        )
          .bind(viewerId, ...ids, viewerId, ...ids)
          .all<any>()
      : Promise.resolve({ results: [] as any[] }),
  ]);

  const mediaByPost = new Map<string, any[]>();
  for (const item of media.results) {
    const list = mediaByPost.get(item.post_id) ?? [];
    list.push(item);
    mediaByPost.set(item.post_id, list);
  }
  const engagementByPost = new Map<string, any>();
  for (const row of engagement.results) engagementByPost.set(row.post_id, row);

  return rows.map((row) => {
    const state = engagementByPost.get(row.id);
    return {
      id: row.id,
      user_id: row.user_id,
      caption: row.caption,
      location: row.location,
      visibility: row.visibility,
      likes_count: row.likes_count,
      comments_count: row.comments_count,
      created_at: row.created_at,
      updated_at: row.updated_at,
      is_liked: Boolean(state?.is_liked),
      is_saved: Boolean(state?.is_saved),
      is_following_author: Boolean(row.is_following),
      user: {
        id: row.user_id,
        username: row.username,
        full_name: row.full_name,
        avatar_url: row.avatar_url,
        is_verified: Boolean(row.is_verified),
      },
      comments_disabled: Boolean(row.comments_disabled),
      tagged_user_ids: row.tagged_user_ids ? JSON.parse(row.tagged_user_ids) : [],
      media: mediaByPost.get(row.id) ?? [],
    };
  });
}

async function loadCandidates(
  env: Env,
  viewerId: string,
  includeFollowingOnly: boolean
): Promise<CandidateRow[]> {
  const cutoff = new Date(Date.now() - 14 * 24 * 3_600_000).toISOString();
  const rows = await env.DB.prepare(
    `SELECT p.id, p.user_id, p.caption, p.location, p.visibility, p.comments_disabled, p.tagged_user_ids,
            p.likes_count, p.comments_count,
            p.created_at, p.updated_at, u.username, u.full_name, u.avatar_url, u.is_verified,
            CASE WHEN f.follower_id IS NOT NULL THEN 1 ELSE 0 END AS is_following
     FROM posts p
     JOIN users u ON u.id = p.user_id
     LEFT JOIN follows f ON f.following_id = p.user_id AND f.follower_id = ?
     WHERE p.is_deleted = 0 AND u.is_active = 1
       AND (p.user_id = ? OR p.visibility = 'public'
            OR (p.visibility = 'followers' AND f.follower_id IS NOT NULL))
       AND p.user_id NOT IN (SELECT blocked_id FROM blocked_users WHERE blocker_id = ?)
       AND p.user_id NOT IN (SELECT muted_id FROM muted_users WHERE muter_id = ?)
       AND NOT EXISTS (SELECT 1 FROM hidden_posts h WHERE h.user_id = ? AND h.post_id = p.id)
       AND NOT EXISTS (
         SELECT 1 FROM reports r
         WHERE r.reporter_id = ? AND r.target_type = 'post' AND r.target_id = p.id
       )
       AND p.created_at >= ?
       ${includeFollowingOnly ? 'AND f.follower_id IS NOT NULL' : ''}
     ORDER BY p.created_at DESC
     LIMIT ?`
  )
    .bind(viewerId, viewerId, viewerId, viewerId, viewerId, viewerId, cutoff, CANDIDATE_LIMIT)
    .all<CandidateRow>();

  const candidates = rows.results;
  if (candidates.length === 0) return candidates;

  const ids = candidates.map((row) => row.id);
  const placeholders = ids.map(() => '?').join(',');
  const [categories, formats] = await Promise.all([
    env.DB.prepare(
      `SELECT ph.post_id, h.tag FROM post_hashtags ph
       JOIN hashtags h ON h.id = ph.hashtag_id
       WHERE ph.post_id IN (${placeholders})`
    )
      .bind(...ids)
      .all<{ post_id: string; tag: string }>(),
    env.DB.prepare(
      `SELECT post_id, media_type FROM post_media WHERE post_id IN (${placeholders}) ORDER BY order_index ASC`
    )
      .bind(...ids)
      .all<{ post_id: string; media_type: string }>(),
  ]);

  const categoryByPost = new Map<string, string>();
  for (const row of categories.results) {
    if (!categoryByPost.has(row.post_id)) categoryByPost.set(row.post_id, row.tag.toLowerCase());
  }
  const formatByPost = new Map<string, string>();
  for (const row of formats.results) {
    if (!formatByPost.has(row.post_id)) formatByPost.set(row.post_id, row.media_type);
  }

  return candidates.map((row) => ({
    ...row,
    category: categoryByPost.get(row.id) ?? 'general',
    format: formatByPost.get(row.id) ?? 'image',
  }));
}

async function seenPostIds(env: Env, userId: string): Promise<Set<string>> {
  const cutoff = new Date(Date.now() - 12 * 3_600_000).toISOString();
  const rows = await env.DB.prepare(
    'SELECT post_id FROM post_impressions WHERE user_id = ? AND seen_at > ?'
  )
    .bind(userId, cutoff)
    .all<{ post_id: string }>();
  return new Set(rows.results.map((row) => row.post_id));
}

/**
 * Feed query used by `GET /api/posts/feed`.
 *
 * - `mode=chronological` keeps strict recency.
 * - `mode=personalized` (default) ranks a bounded candidate set with
 *   configurable weights, preference affinity, repetition control and
 *   creator/category diversity.
 */
export async function getFeed(
  env: Env,
  viewerId: string | null,
  mode: 'personalized' | 'chronological',
  cursor: string | null | undefined,
  limit: number
): Promise<FeedPage> {
  if (!viewerId) {
    const rows = await env.DB.prepare(
      `SELECT p.id, p.user_id, p.caption, p.location, p.visibility, p.likes_count, p.comments_count,
              p.created_at, p.updated_at, u.username, u.full_name, u.avatar_url, u.is_verified,
              0 AS is_following
       FROM posts p JOIN users u ON u.id = p.user_id
       WHERE p.is_deleted = 0 AND u.is_active = 1 AND p.visibility = 'public'
       ORDER BY p.created_at DESC LIMIT ?`
    )
      .bind(limit + 1)
      .all<CandidateRow>();
    const page = rows.results.slice(0, limit);
    return {
      items: await hydrate(env, page, null),
      nextCursor: rows.results.length > limit ? encodeCursor(limit) : null,
      hasMore: rows.results.length > limit,
    };
  }

  const offset = decodeCursor(cursor);
  const [weights, profile] = await Promise.all([
    getFeedWeights(env),
    mode === 'personalized' ? getPreferenceProfile(env, viewerId) : Promise.resolve(null),
  ]);

  const signature = JSON.stringify({ mode, weights, prefs: profile?.updated_at ?? null });
  const cacheKey = `feed:v2:${viewerId}:${mode}:${offset}:${limit}:${simpleHash(signature)}`;

  if (env.KV) {
    const cached = await env.KV.get(cacheKey, 'json').catch(() => null);
    if (cached) return cached as FeedPage;
  }

  const candidates = await loadCandidates(env, viewerId, false);
  let ordered: CandidateRow[];

  if (mode === 'personalized') {
    const seen = await seenPostIds(env, viewerId);
    const ranked = candidates.map((row) => {
      const scored = scoreCandidate(row, weights, profile!, seen.has(row.id));
      return { row, ...scored };
    });
    ranked.sort((a, b) => b.score - a.score);
    ordered = diversify(ranked, weights).map((item) => item.row);
  } else {
    ordered = candidates;
  }

  const pageRows = ordered.slice(offset, offset + limit);
  const items = await hydrate(env, pageRows, viewerId);
  const hasMore = offset + limit < ordered.length;
  const result: FeedPage = {
    items,
    nextCursor: hasMore ? encodeCursor(offset + limit) : null,
    hasMore,
  };

  if (env.KV) {
    await env.KV.put(cacheKey, JSON.stringify(result), { expirationTtl: CACHE_TTL_SECONDS }).catch(() => undefined);
  }
  await env.DB.prepare(
    `INSERT INTO feed_cache_metadata (user_id, feed_mode, signature, cached_at, expires_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(user_id, feed_mode) DO UPDATE SET signature = excluded.signature,
       cached_at = excluded.cached_at, expires_at = excluded.expires_at`
  )
    .bind(
      viewerId,
      mode,
      simpleHash(signature),
      new Date().toISOString(),
      new Date(Date.now() + CACHE_TTL_SECONDS * 1000).toISOString()
    )
    .run()
    .catch(() => undefined);

  return result;
}

function simpleHash(value: string): string {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16);
}
