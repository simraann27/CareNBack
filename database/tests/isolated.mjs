// Isolated PostgreSQL only. No project keys or remote connections.
import { PGlite } from '@electric-sql/pglite';
import { readdirSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
const db = new PGlite();
const dir = new URL('../../supabase/migrations/', import.meta.url);
const baseline = JSON.parse(readFileSync(new URL('../baseline.json', import.meta.url), 'utf8'));
assert.equal(Object.keys(baseline).length, 14);
for (const [name, expected] of Object.entries(baseline)) {
  const sql = readFileSync(new URL(name, dir), 'utf8').replaceAll('\r\n', '\n');
  assert.equal(createHash('sha256').update(sql).digest('hex'), expected, name);
}
const run = async (sql) => (await db.query(sql)).rows;
await db.exec(`
  create role anon;
  create role authenticated;
  create schema auth;
  create schema storage;
  create table auth.users (id uuid primary key, raw_user_meta_data jsonb default '{}',
    email text, email_confirmed_at timestamptz, last_sign_in_at timestamptz, deleted_at timestamptz,
    is_anonymous boolean default false, banned_until timestamptz);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
  create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
  create table storage.objects(id uuid primary key default gen_random_uuid(), bucket_id text, name text, owner_id text, metadata jsonb, unique(bucket_id,name));
  create function storage.foldername(text) returns text[] language sql immutable as
    $$ select (string_to_array($1,'/'))[1:array_length(string_to_array($1,'/'),1)-1] $$;
  alter table storage.objects enable row level security;
  grant usage on schema auth,storage to anon,authenticated;
  grant select,insert,delete on storage.objects to authenticated;
  alter default privileges in schema public grant all on tables to authenticated,anon;
  alter default privileges in schema public grant all on sequences to authenticated,anon;
`);
const files = readdirSync(dir)
  .filter((f) => f.endsWith('.sql'))
  .sort();
for (const file of files) {
  try {
    await db.exec(readFileSync(new URL(file, dir), 'utf8'));
  } catch (e) {
    console.error(file, e.message, e.position);
    process.exit(1);
  }
}
assert.equal((await run("select count(*) n from pg_tables where schemaname='public'"))[0].n, 40);
console.log(files.length, 'migrations replayed');
export { db, run };
