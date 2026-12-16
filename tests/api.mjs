// A stand-in for the site database, in memory.
import {DatabaseSync} from 'node:sqlite';import fs from 'node:fs';
const R=new URL('../',import.meta.url).pathname;
export function d1(){const db=new DatabaseSync(':memory:');db.exec(fs.readFileSync(R+'schema.sql','utf8'));const st=(s,a=[])=>({bind:(...b)=>st(s,b),first:async()=>db.prepare(s).get(...a)??null,all:async()=>({results:db.prepare(s).all(...a)}),run:async()=>({meta:{changes:Number(db.prepare(s).run(...a).changes)}})});return{raw:db,prepare:s=>st(s),batch:async l=>{for(const x of l)await x.run()}}}
