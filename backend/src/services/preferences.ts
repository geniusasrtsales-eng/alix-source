import type { Env } from '../types.js';

export interface FeedWeights {
  relationship: number;
  engagement: number;
  recency: number;
  affinity: number;
  format: number;
  seenPenalty: number;
  negative: number;
  diversity: number;
}

export const DEFAULT_FEED_WEIGHTS: FeedWeights = {
  relationship: 0.28,
  engagement: 0.2,
  recency: 0.22,
  affinity: 0.2,
  format: 0.05,
  seenPenalty: 0.12,
  negative: 0.18,
  diversity: 0.12,
};

const INTERACTION_WEIGHTS: Record<string, number> = {
  like: 3,
  comment: 4,
  save: 5,
  share: 4,
  follow: 3,
  profile_visit: 1,
  reaction: 3,
  watch: 1,
  skip: -2,
  not_interested: -6,
  hide: -5,
  report: -6,
  unfollow: -4,
  unlike: -2,
  unsave: -2,
  unreaction: -1,
};

const NEGATIVE_TYPES = new Set(['skip', 'not_interested', 'hide', 'report', 'unfollow']);

/** Ranking weights are data, never hardcoded at call sites. */
export async function getFeedWeights(env: Env): Promise<FeedWeights> {
  const cacheKey = 'feed:weights:v1';
  if (env.KV) {
    const cached = await env.KV.get(cacheKey, 'json').catch(() => null);
    if (cached) return { ...DEFAULT_FEED_WEIGHTS, ...(cached as Partial<FeedWeights>) };
  }

  const row = await env.DB.prepare("SELECT value FROM application_settings WHERE key = 'feed_ranking_weights'")
    .first<{ value: string }>();
  let weights = DEFAULT_FEED_WEIGHTS;
  if (row?.value) {
    try {
      weights = { ...DEFAULT_FEED_WEIGHTS, ...(JSON.parse(row.value) as Partial<FeedWeights>) };
    } catch {
      /* fall back to defaults on malformed config */
    }
  }

  if (env.KV) {
    await env.KV.put(cacheKey, JSON.stringify(weights), { expirationTtl: 300 }).catch(() => undefined);
  }
  return weights;
}

export interface PreferenceProfile {
  interests: Record<string, number>;
  creators: Record<string, number>;
  formats: Record<string, number>;
  negative: Record<string, number>;
  updated_at: string | null;
}

const EMPTY_PROFILE: PreferenceProfile = {
  interests: {},
  creators: {},
  formats: {},
  negative: {},
  updated_at: null,
};

function normalize(map: Record<string, number>): Record<string, number> {
  const values = Object.values(map).filter((value) => value > 0);
  const max = Math.max(1, ...values);
  return Object.fromEntries(
    Object.entries(map)
      .filter(([, value]) => value > 0)
      .map(([key, value]) => [key, Number((value / max).toFixed(4))])
  );
}

export async function getPreferenceProfile(env: Env, userId: string): Promise<PreferenceProfile> {
  const cacheKey = `prefs:user:${userId}`;
  if (env.KV) {
    const cached = await env.KV.get(cacheKey, 'json').catch(() => null);
    if (cached) return cached as PreferenceProfile;
  }

  const row = await env.DB.prepare(
    'SELECT interests_json, creators_json, formats_json, negative_json, updated_at FROM user_preferences WHERE user_id = ?'
  )
    .bind(userId)
    .first<any>();

  const profile: PreferenceProfile = row
    ? {
        interests: JSON.parse(row.interests_json || '{}'),
        creators: JSON.parse(row.creators_json || '{}'),
        formats: JSON.parse(row.formats_json || '{}'),
        negative: JSON.parse(row.negative_json || '{}'),
        updated_at: row.updated_at ?? null,
      }
    : { ...EMPTY_PROFILE };

  if (env.KV) {
    await env.KV.put(cacheKey, JSON.stringify(profile), { expirationTtl: 600 }).catch(() => undefined);
  }
  return profile;
}

/**
 * Rebuilds a user's personalisation profile from the interaction log.
 * Interests and creators are normalised so engagement volume cannot distort
 * rankings, and negative signals are kept separate from positive affinity.
 */
export async function recomputePreferences(env: Env, userId: string): Promise<PreferenceProfile> {
  const [byCreator, byCategory, byFormat, negative] = await Promise.all([
    env.DB.prepare(
      `SELECT creator_id AS key, SUM(weight) AS score FROM user_interactions
       WHERE user_id = ? AND creator_id IS NOT NULL AND weight > 0 AND created_at > datetime('now', '-90 days')
       GROUP BY creator_id`
    )
      .bind(userId)
      .all<{ key: string; score: number }>(),
    env.DB.prepare(
      `SELECT category AS key, SUM(weight) AS score FROM user_interactions
       WHERE user_id = ? AND weight > 0 AND created_at > datetime('now', '-90 days')
       GROUP BY category`
    )
      .bind(userId)
      .all<{ key: string; score: number }>(),
    env.DB.prepare(
      `SELECT format AS key, SUM(weight) AS score FROM user_interactions
       WHERE user_id = ? AND weight > 0 AND created_at > datetime('now', '-90 days')
       GROUP BY format`
    )
      .bind(userId)
      .all<{ key: string; score: number }>(),
    env.DB.prepare(
      `SELECT
         COALESCE(creator_id, '') AS creator,
         category,
         SUM(ABS(weight)) AS score
       FROM user_interactions
       WHERE user_id = ? AND weight < 0 AND created_at > datetime('now', '-90 days')
       GROUP BY creator_id, category`
    )
      .bind(userId)
      .all<{ creator: string; category: string; score: number }>(),
  ]);

  const interests = normalize(Object.fromEntries(byCategory.results.map((row) => [row.key || 'general', Number(row.score)])));
  const creators = normalize(Object.fromEntries(byCreator.results.map((row) => [row.key, Number(row.score)])));
  const formats = normalize(Object.fromEntries(byFormat.results.map((row) => [row.key || 'image', Number(row.score)])));

  const negativeMap: Record<string, number> = {};
  for (const row of negative.results) {
    if (row.creator) negativeMap[`creator:${row.creator}`] = (negativeMap[`creator:${row.creator}`] ?? 0) + Number(row.score);
    if (row.category) negativeMap[`category:${row.category}`] = (negativeMap[`category:${row.category}`] ?? 0) + Number(row.score);
  }
  const maxNegative = Math.max(1, ...Object.values(negativeMap));
  const negativeNormalized = Object.fromEntries(
    Object.entries(negativeMap).map(([key, value]) => [key, Number(Math.min(1, value / maxNegative).toFixed(4))])
  );

  const profile: PreferenceProfile = {
    interests,
    creators,
    formats,
    negative: negativeNormalized,
    updated_at: new Date().toISOString(),
  };

  await env.DB.prepare(
    `INSERT INTO user_preferences (user_id, interests_json, creators_json, formats_json, negative_json, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET
       interests_json = excluded.interests_json,
       creators_json = excluded.creators_json,
       formats_json = excluded.formats_json,
       negative_json = excluded.negative_json,
       updated_at = excluded.updated_at`
  )
    .bind(
      userId,
      JSON.stringify(profile.interests),
      JSON.stringify(profile.creators),
      JSON.stringify(profile.formats),
      JSON.stringify(profile.negative),
      profile.updated_at
    )
    .run();

  if (env.KV) {
    await env.KV.put(`prefs:user:${userId}`, JSON.stringify(profile), { expirationTtl: 600 }).catch(() => undefined);
  }

  return profile;
}

export interface InteractionInput {
  postId?: string;
  creatorId?: string;
  category?: string;
  format?: string;
  durationMs?: number;
  metadata?: Record<string, unknown>;
}

/**
 * Records a positive or negative signal, then refreshes the preference
 * profile. With a Queue binding the refresh happens off-request; local dev
 * (and tests) refresh inline so behaviour is deterministic.
 */
export async function recordInteraction(
  env: Env,
  userId: string,
  interactionType: string,
  input: InteractionInput = {}
): Promise<void> {
  let creatorId = input.creatorId ?? null;
  let category = input.category ?? 'general';
  let format = input.format ?? 'image';

  if (input.postId && (!creatorId || !input.category || !input.format)) {
    const post = await env.DB.prepare(
      `SELECT p.user_id AS creator_id, pm.media_type AS format,
              (SELECT h.tag FROM post_hashtags ph JOIN hashtags h ON h.id = ph.hashtag_id
               WHERE ph.post_id = p.id ORDER BY h.posts_count DESC LIMIT 1) AS tag
       FROM posts p LEFT JOIN post_media pm ON pm.post_id = p.id
       WHERE p.id = ? ORDER BY pm.order_index ASC LIMIT 1`
    )
      .bind(input.postId)
      .first<{ creator_id: string; format: string | null; tag: string | null }>();
    if (post) {
      creatorId = creatorId ?? post.creator_id;
      format = input.format ?? (post.format === 'video' ? 'video' : 'image');
      category = input.category ?? (post.tag ? post.tag.toLowerCase() : 'general');
    }
  }

  let weight = INTERACTION_WEIGHTS[interactionType] ?? 1;
  if (interactionType === 'watch') {
    // Watch duration only counts as interest after a meaningful view.
    const seconds = Math.max(0, (input.durationMs ?? 0) / 1000);
    weight = Math.min(3, Math.max(0.2, seconds / 10));
  }

  await env.DB.prepare(
    `INSERT INTO user_interactions
       (id, user_id, post_id, creator_id, interaction_type, weight, category, format, duration_ms, metadata_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      crypto.randomUUID(),
      userId,
      input.postId ?? null,
      creatorId,
      interactionType,
      weight,
      category,
      format,
      input.durationMs ?? null,
      input.metadata ? JSON.stringify(input.metadata) : null,
      new Date().toISOString()
    )
    .run();

  if (NEGATIVE_TYPES.has(interactionType) && input.postId) {
    await env.DB.prepare(
      `INSERT INTO hidden_posts (user_id, post_id, reason) VALUES (?, ?, ?)
       ON CONFLICT(user_id, post_id) DO NOTHING`
    )
      .bind(userId, input.postId, interactionType)
      .run();
  }

  if (env.EVENTS) {
    try {
      await env.EVENTS.send({ kind: 'recompute_preferences', userId });
      return;
    } catch {
      /* fall through to inline recompute */
    }
  }

  await recomputePreferences(env, userId);
}

/** Marks a post as seen for repetition control and "skipped" signals. */
export async function recordImpression(
  env: Env,
  userId: string,
  postId: string,
  creatorId: string,
  surface: string,
  dwellMs = 0,
  skipped = false
): Promise<void> {
  await env.DB.prepare(
    `INSERT INTO post_impressions (user_id, post_id, creator_id, surface, dwell_ms, skipped, seen_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id, post_id, surface) DO UPDATE SET
       dwell_ms = MAX(post_impressions.dwell_ms, excluded.dwell_ms),
       skipped = MAX(post_impressions.skipped, excluded.skipped),
       seen_at = excluded.seen_at`
  )
    .bind(userId, postId, creatorId, surface, Math.max(0, Math.round(dwellMs)), skipped ? 1 : 0, new Date().toISOString())
    .run();
}
