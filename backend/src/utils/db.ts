import { DatabaseSync } from 'node:sqlite';

/**
 * Cloudflare D1 Compatible Statement Interface
 */
export interface D1PreparedStatementCompat {
  bind(...values: any[]): D1PreparedStatementCompat;
  all<T = any>(): Promise<{ results: T[]; success: boolean }>;
  first<T = any>(colName?: string): Promise<T | null>;
  run(): Promise<{ success: boolean; meta: { changes: number; last_row_id: number | bigint } }>;
}

/**
 * Cloudflare D1 Compatible Database Interface
 */
export interface D1DatabaseCompat {
  prepare(query: string): D1PreparedStatementCompat;
  batch(statements: D1PreparedStatementCompat[]): Promise<any[]>;
  exec(query: string): Promise<void>;
}

/**
 * Creates a D1-compatible adapter on top of Node.js built-in `node:sqlite`
 */
export function createLocalD1(dbPath: string): D1DatabaseCompat {
  const sqlite = new DatabaseSync(dbPath);

  // Enable WAL mode & foreign keys for concurrency and integrity
  sqlite.exec('PRAGMA journal_mode = WAL;');
  sqlite.exec('PRAGMA foreign_keys = ON;');

  return {
    prepare(query: string): D1PreparedStatementCompat {
      let boundValues: any[] = [];

      const statementWrapper: D1PreparedStatementCompat = {
        bind(...values: any[]) {
          boundValues = values.map((v) => (v === undefined ? null : v));
          return statementWrapper;
        },
        async all<T = any>() {
          const stmt = sqlite.prepare(query);
          const results = stmt.all(...boundValues) as T[];
          return { results, success: true };
        },
        async first<T = any>(colName?: string) {
          const stmt = sqlite.prepare(query);
          const row = stmt.get(...boundValues) as any;
          if (!row) return null;
          if (colName) return row[colName] as T;
          return row as T;
        },
        async run() {
          const stmt = sqlite.prepare(query);
          const result = stmt.run(...boundValues);
          return {
            success: true,
            meta: {
              changes: Number(result.changes),
              last_row_id: result.lastInsertRowid,
            },
          };
        },
      };

      return statementWrapper;
    },

    async batch(statements: D1PreparedStatementCompat[]) {
      const results: any[] = [];
      sqlite.exec('BEGIN TRANSACTION;');
      try {
        for (const stmt of statements) {
          results.push(await stmt.run());
        }
        sqlite.exec('COMMIT;');
      } catch (err) {
        sqlite.exec('ROLLBACK;');
        throw err;
      }
      return results;
    },

    async exec(query: string) {
      sqlite.exec(query);
    },
  };
}
