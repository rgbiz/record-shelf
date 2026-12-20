// Swipes from Home's crates, saved under an anonymous ID (Rob, Dec 19), so that once enough people have dug the site can learn
// which records go together ("people who want X also want Y"). The ID is random, made in the visitor's browser, and never joined to a
// Discogs name or anything else about them. Only the album's id, what they did with it, where, and when are kept.
// POST {id, ev:[[album, kind, where, time], ...]} adds swipes. DELETE {id} wipes everything under that ID (Taste profile > Start over).
// GET says how many people have swiped and how many swipes there are, nothing more.
import {say,no} from '../../lib/discogs.js';
const T='CREATE TABLE IF NOT EXISTS taste(who TEXT NOT NULL,album TEXT NOT NULL,k TEXT NOT NULL,w TEXT NOT NULL,at INTEGER NOT NULL)',IX='CREATE INDEX IF NOT EXISTS taste_who ON taste(who)';
const ID=/^[A-Za-z0-9]{22}$/,ALB=/^[\w.'&+!-]{1,160}$/,KINDS=new Set(['pass','want','got','view','spin','like','hear','reject','share','skip']),PER=5000,DAY=864e5;
let made=false;const table=async db=>{if(!made){await db.batch([db.prepare(T),db.prepare(IX)]);made=true}};
export async function onRequest({request:q,env}){const db=env.DB,u=new URL(q.url);if(!db)return no('off',503);
  if(q.method!=='GET'&&q.headers.get('origin')!==u.origin&&q.headers.get('sec-fetch-site')!=='same-origin')return no('origin',403);
  await table(db);
  if(q.method==='GET'){const r=await db.prepare('SELECT COUNT(DISTINCT who) AS people,COUNT(*) AS swipes FROM taste').first();return say({people:r?.people||0,swipes:r?.swipes||0},200,{'cache-control':'public, max-age=300'})}
  const x=await q.text();if(x.length>20000)return no('big',413);let b;try{b=JSON.parse(x)}catch{return no('json')}if(!ID.test(b?.id||''))return no('id');
  if(q.method==='DELETE'){await db.prepare('DELETE FROM taste WHERE who=?').bind(b.id).run();return say({ok:true})}
  if(q.method!=='POST')return no('method',405);
  const now=Date.now(),ev=(Array.isArray(b.ev)?b.ev:[]).slice(0,50).filter(e=>Array.isArray(e)&&ALB.test(e[0]||'')&&KINDS.has(e[1])).map(e=>[e[0],e[1],e[2]==='d'?'d':'o',Math.min(now,Math.max(now-DAY,+e[3]||now))]);
  if(!ev.length)return say({ok:true,n:0});
  const n=(await db.prepare('SELECT COUNT(*) AS n FROM taste WHERE who=?').bind(b.id).first())?.n||0;if(n>=PER)return say({ok:true,n:0,full:true});
  await db.batch(ev.slice(0,PER-n).map(e=>db.prepare('INSERT INTO taste(who,album,k,w,at) VALUES(?,?,?,?,?)').bind(b.id,...e)));return say({ok:true,n:Math.min(ev.length,PER-n)})}
