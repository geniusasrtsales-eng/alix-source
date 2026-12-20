import fs from 'node:fs';
import path from 'node:path';
import type { R2Bucket } from '@cloudflare/workers-types';

export interface StorageResult {
  key: string;
  url: string;
  size: number;
  mimeType: string;
}

/**
 * Local disk storage implementation for development mode
 */
export class LocalStorageManager {
  private baseDir: string;
  private publicBaseUrl: string;

  constructor(baseDir: string, publicBaseUrl: string) {
    this.baseDir = baseDir;
    this.publicBaseUrl = publicBaseUrl;
    if (!fs.existsSync(baseDir)) {
      fs.mkdirSync(baseDir, { recursive: true });
    }
  }

  async put(key: string, data: Buffer | ArrayBuffer | Uint8Array, mimeType: string): Promise<StorageResult> {
    const fullPath = path.join(this.baseDir, key);
    const dir = path.dirname(fullPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    const buffer = Buffer.isBuffer(data) ? data : Buffer.from(data as any);
    fs.writeFileSync(fullPath, buffer);

    return {
      key,
      url: `${this.publicBaseUrl}/api/media/${key}`,
      size: buffer.length,
      mimeType,
    };
  }

  get(key: string): { stream: fs.ReadStream; size: number; mimeType: string } | null {
    const fullPath = path.join(this.baseDir, key);
    if (!fs.existsSync(fullPath)) return null;

    const stats = fs.statSync(fullPath);
    const stream = fs.createReadStream(fullPath);

    const ext = path.extname(key).toLowerCase();
    let mimeType = 'application/octet-stream';
    if (ext === '.jpg' || ext === '.jpeg') mimeType = 'image/jpeg';
    else if (ext === '.png') mimeType = 'image/png';
    else if (ext === '.webp') mimeType = 'image/webp';
    else if (ext === '.mp4') mimeType = 'video/mp4';
    else if (ext === '.webm') mimeType = 'video/webm';
    else if (ext === '.mp3') mimeType = 'audio/mpeg';

    return { stream, size: stats.size, mimeType };
  }

  delete(key: string): boolean {
    const fullPath = path.join(this.baseDir, key);
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
      return true;
    }
    return false;
  }
}

/**
 * Cloudflare R2 Bucket storage wrapper
 */
export class R2StorageManager {
  private bucket: R2Bucket;
  private publicBaseUrl: string;

  constructor(bucket: R2Bucket, publicBaseUrl: string) {
    this.bucket = bucket;
    this.publicBaseUrl = publicBaseUrl;
  }

  async put(key: string, data: ArrayBuffer | Uint8Array | ReadableStream, mimeType: string): Promise<StorageResult> {
    const object = await this.bucket.put(key, data, {
      httpMetadata: { contentType: mimeType },
    });

    return {
      key,
      url: `${this.publicBaseUrl}/api/media/${key}`,
      size: object.size,
      mimeType,
    };
  }

  async get(key: string, range?: string) {
    return await this.bucket.get(key, {
      range: range ? parseRangeHeader(range) : undefined,
    });
  }

  async delete(key: string) {
    await this.bucket.delete(key);
  }
}

function parseRangeHeader(rangeHeader: string): { offset: number; length: number } | undefined {
  const match = rangeHeader.match(/bytes=(\d+)-(\d+)?/);
  if (!match) return undefined;
  const offset = parseInt(match[1], 10);
  const end = match[2] ? parseInt(match[2], 10) : offset + 1048576; // Default 1MB chunk
  const length = end - offset + 1;
  return { offset, length };
}
