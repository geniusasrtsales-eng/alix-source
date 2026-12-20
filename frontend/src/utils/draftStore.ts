/**
 * Local draft persistence for the Create Studio.
 *
 * Media files are Blobs, so drafts live in IndexedDB (localStorage cannot hold
 * them reliably). Drafts are scoped per account and cleared after publishing.
 */

export interface DraftMedia {
  id: string;
  name: string;
  type: string;
  size: number;
  lastModified: number;
  blob: Blob;
  altText: string;
}

export interface CreateDraft {
  mode: 'post' | 'reel' | 'story' | 'text';
  caption: string;
  location: string;
  visibility: 'public' | 'followers' | 'private';
  commentsEnabled: boolean;
  taggedUsers: Array<{ id: string; username: string; full_name: string; avatar_url?: string | null }>;
  media: DraftMedia[];
  storyKind: 'media' | 'text';
  storyText: string;
  storyBackground: string;
  updatedAt: string;
}

const DB_NAME = 'alix-create-studio';
const STORE = 'drafts';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Could not open draft storage'));
  });
}

function runTransaction<T>(
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  return openDatabase().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(STORE, mode);
        const request = operation(tx.objectStore(STORE));
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error || new Error('Draft storage error'));
        tx.oncomplete = () => db.close();
      })
  );
}

export async function saveDraft(userId: string, draft: CreateDraft): Promise<void> {
  await runTransaction('readwrite', (store) => store.put(draft, userId));
}

export async function loadDraft(userId: string): Promise<CreateDraft | null> {
  try {
    const draft = await runTransaction<CreateDraft | undefined>('readonly', (store) => store.get(userId));
    return draft ?? null;
  } catch {
    return null;
  }
}

export async function clearDraft(userId: string): Promise<void> {
  try {
    await runTransaction('readwrite', (store) => store.delete(userId));
  } catch {
    // Draft cleanup is best-effort; an unavailable store must not block publishing.
  }
}

export function timeAgo(iso: string): string {
  const seconds = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
