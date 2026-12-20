import path from 'node:path';
import fs from 'node:fs';
import { createLocalD1 } from '../utils/db.js';

import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_DIR = path.resolve(__dirname, '../../../database');
const DB_PATH = path.join(DB_DIR, 'alix.db');

async function runMigrations() {
  console.log('⚡ Running ALIX database migrations...');
  const db = createLocalD1(DB_PATH);
  const migrationsDir = path.join(DB_DIR, 'migrations');
  const files = fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort();

  for (const file of files) {
    console.log(`Applying migration: ${file}`);
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf-8');
    await db.exec(sql);
  }

  console.log('✅ Migrations completed successfully.');
}

runMigrations().catch(console.error);
