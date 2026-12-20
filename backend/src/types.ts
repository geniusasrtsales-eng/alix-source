import type { D1Database, R2Bucket, KVNamespace, DurableObjectNamespace } from '@cloudflare/workers-types';
import type { User } from '@alix/shared';

export interface Env {
  DB: D1Database;
  MEDIA_BUCKET: R2Bucket;
  KV?: KVNamespace;
  CHAT_ROOM?: DurableObjectNamespace;
  CALL_ROOM?: DurableObjectNamespace;
  JWT_SECRET: string;
  ENVIRONMENT?: string;
  APP_URL?: string;
}

export type HonoVariables = {
  user?: User;
  token?: string;
};
