import fs from 'node:fs';
import path from 'node:path';
import type { D1DatabaseCompat } from './db.js';

/**
 * Applies every SQL file in `migrationsDir` exactly once.
 *
 * `schema_migrations` is created on demand. Databases that predate this table
 * (the original 0001 schema) are detected and recorded as already applied so
 * existing local data is preserved.
 */
export async function applyMigrations(db: D1DatabaseCompat, migrationsDir: string): Promise<string[]> {
  await db.exec(
    `CREATE TABLE IF NOT EXISTS schema_migrations (
       filename TEXT PRIMARY KEY,
       applied_at TEXT DEFAULT (datetime('now'))
     );`
  );

  const appliedRows = await db.prepare('SELECT filename FROM schema_migrations').all<{ filename: string }>();
  const applied = new Set(appliedRows.results.map((row) => row.filename));

  if (applied.size === 0) {
    const legacy = await db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='users'")
      .first<{ name: string }>();
    if (legacy) {
      await db
        .prepare('INSERT OR IGNORE INTO schema_migrations (filename) VALUES (?)')
        .bind('0001_initial_schema.sql')
        .run();
      applied.add('0001_initial_schema.sql');
    }
  }

  const files = fs
    .readdirSync(migrationsDir)
    .filter((file) => file.endsWith('.sql'))
    .sort();

  const newlyApplied: string[] = [];
  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf-8');
    await db.exec(sql);
    await db.prepare('INSERT INTO schema_migrations (filename) VALUES (?)').bind(file).run();
    newlyApplied.push(file);
  }

  return newlyApplied;
}
