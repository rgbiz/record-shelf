// Unsaved on your account: the records you've picked but not sent to Discogs yet, so every browser you sign in on shows the same list.
// Only the signed-in person reads or writes their own list. It holds album names, covers and the Discogs pressing ids found for them,
// nothing from your Discogs account. GET reads it. PUT {pile, gone} joins this browser's list with the account's and saves the result.
// The rule that joins them is the same one each browser uses (js/components/unsaved-sync.js): the newest change to a record wins, and a
// record that left (sent or taken off) after its last change stays gone. Leave-notes are kept 30 days.
import {ready,open,IN,say,no} from '../../lib/discogs.js';
import {usMerge,usClean} from '../../lib/unsaved.js';
const T='CREATE TABLE IF NOT EXISTS unsaved(name TEXT PRIMARY KEY,data TEXT NOT NULL,at INTEGER NOT NULL)';
let made=false;const table=async db=>{if(!made){await db.prepare(T).run();made=true}};
const read=async(db,me)=>{const r=await db.prepare('SELECT data FROM unsaved WHERE name=?').bind(me).first();try{return usClean(r?JSON.parse(r.data):null)}catch{return{pile:[],gone:{}}}};
export async function onRequest({request:q,env}){const db=env.DB,u=new URL(q.url);if(!db||!ready(env))return no('off',503);
  if(q.method!=='GET'&&q.headers.get('origin')!==u.origin&&q.headers.get('sec-fetch-site')!=='same-origin')return no('origin',403);
  const me=(await open(env,q,IN))?.u?.toLowerCase()||'';if(!me)return no('login',401);await table(db);
  if(q.method==='GET')return say(await read(db,me));
  if(q.method!=='PUT')return no('method',405);
  const x=await q.text();if(x.length>1e6)return no('big',413);let b;try{b=JSON.parse(x)}catch{return no('json')}
  const next=usClean(usMerge(await read(db,me),usClean(b)));let data=JSON.stringify(next);
  // Kept under about 900 KB: pressing lists go first, oldest records first, and the records themselves always stay.
  for(const p of next.pile){if(data.length<9e5)break;delete p.fv;data=JSON.stringify(next)}
  if(data.length>=9e5)return no('big',413);
  await db.prepare('INSERT INTO unsaved(name,data,at) VALUES(?,?,?) ON CONFLICT(name) DO UPDATE SET data=excluded.data,at=excluded.at').bind(me,data,Date.now()).run();return say(next)}
