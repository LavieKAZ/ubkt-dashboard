import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import frontend from '../../assets/task-units.20271229a.js';

const {PGlite}=await import(process.env.PGLITE_MODULE?pathToFileURL(process.env.PGLITE_MODULE).href:'@electric-sql/pglite');
const read=file=>readFileSync(new URL(file,import.meta.url),'utf8');
const fixtures=JSON.parse(read('./fixtures/task-co-units.json'));
function sqlFunction(file,name){
  const source=read(file);
  const start=source.indexOf('create or replace function private.'+name+'(');
  assert(start>=0,name);
  return source.slice(start,source.indexOf('$$;',start)+3);
}
const db=new PGlite();
try {
  await db.exec('create schema private');
  await db.exec(sqlFunction('../migrations/20261005120000_vpdu_scope_and_update_review.sql','normalize_unit_name'));
  await db.exec(sqlFunction('../migrations/20261208090000_don_vi_phoi_hop.sql','task_co_units'));
  assert.ok(fixtures.length>=10);
  for(const task of fixtures){
    const {rows:[{units}]}=await db.query('select private.task_co_units($1) as units',[task]);
    assert.deepEqual(frontend.taskCoUnits(task),units,JSON.stringify(task));
  }
  console.log(`Đạt: taskCoUnits và private.task_co_units trùng nhau trên ${fixtures.length} mẫu.`);
} finally {
  await db.close();
}
