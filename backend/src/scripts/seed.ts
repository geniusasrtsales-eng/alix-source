import path from 'node:path';
import fs from 'node:fs';
import { createLocalD1 } from '../utils/db.js';

import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_DIR = path.resolve(__dirname, '../../../database');
const DB_PATH = path.join(DB_DIR, 'alix.db');

async function runSeed() {
  console.log('🌱 Seeding ALIX Community data...');
  const db = createLocalD1(DB_PATH);
  const seedFile = path.join(DB_DIR, 'seeds/seed.sql');

  if (fs.existsSync(seedFile)) {
    const sql = fs.readFileSync(seedFile, 'utf-8');
    await db.exec(sql);
    console.log('✅ Community data seeded successfully.');
  } else {
    console.warn('Seed file not found at:', seedFile);
  }
}

runSeed().catch(console.error);
