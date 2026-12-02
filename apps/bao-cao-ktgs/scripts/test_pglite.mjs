import { PGlite } from '@electric-sql/pglite'
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto'
import fs from 'fs'
const db = new PGlite({ extensions: { pgcrypto } })
const stub = `
create role authenticated; create role anon;
create schema auth; create schema extensions;
create table auth.users(id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.uid', true),'')::uuid $$;
`
await db.exec(stub)
const dir = './supabase/'
for (const f of ['01_schema.sql','02_tham_dinh.sql','03_seed_danh_muc.sql','04_seed_units.sql']) {
  try { await db.exec(fs.readFileSync(dir+f,'utf8')); console.log('OK', f) } catch (e) { console.log('FAIL', f, e.message); process.exit(1) }
}
const r = await db.exec(fs.readFileSync(dir+'tests/test_quy_tac.sql','utf8'))
console.log(JSON.stringify(r.at(-1).rows, null, 1))
const dump = {}
for (const t of ['tdk_units','tdk_periods','tdk_catalog','tdk_rules']) dump[t] = (await db.query(`select * from public.${t}`)).rows
fs.writeFileSync('./web/src/demoData.json', JSON.stringify(dump))
