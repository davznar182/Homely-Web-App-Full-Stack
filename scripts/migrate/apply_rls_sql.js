#!/usr/bin/env node
import fs from 'fs';
import { Client } from 'pg';
import path from 'path';

const SQL_PATH = path.join(
  process.cwd(),
  'db',
  'migrations',
  '004_enable_rls_and_policies_clean.sql'
);
const sql = fs.existsSync(SQL_PATH) ? fs.readFileSync(SQL_PATH, 'utf8') : null;
if (!sql) {
  console.error('SQL file not found:', SQL_PATH);
  process.exit(1);
}

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error('Set DATABASE_URL env var (postgres://...)');
  process.exit(1);
}

const client = new Client({ connectionString: DATABASE_URL });

async function run() {
  try {
    await client.connect();
    console.log('Connected to DB, applying RLS SQL...');
    await client.query(sql);
    console.log('RLS SQL applied successfully');
    process.exit(0);
  } catch (err) {
    console.error('Error applying RLS SQL:', err.message || err);
    process.exit(2);
  } finally {
    await client.end();
  }
}

run();
