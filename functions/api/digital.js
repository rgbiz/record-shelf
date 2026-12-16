// Albums someone saved to Digital, kept with their Discogs name so they show up on any device. Only its owner can read, change or delete the list.
import {open,IN,ready,say,no} from '../../lib/discogs.js';
const MAX=1_000_000,t=(x,n)=>typeof x==='string'?x.slice(0,n):'';
const ART=/^https:\/\/([\w-]+\.)*(scdn\.co|spotifycdn\.com|mzstatic\.com|discogs\.com|coverartarchive\.org|udiscovermusic\.com)\/\S{1,400}$/;
const tidy=l=>(Array.isArray(l)?l:[]).slice(0,4000).filter(d=>d&&typeof d==='object'&&t(d.id,300)&&t(d.title,200)).map(d=>({id:t(d.id,300),artist:t(d.artist,200),title:t(d.title,200),year:+d.year||null,spotify:/^[\w:]{0,60}$/.test(d.spotify||'')?d.spotify||'':'',cover:ART.test(d.cover||'')?d.cover:'',...d.bare&&{bare:1}}));
export async function onRequest({request:q,env}){const db=env.DB;if(!db||!ready(env))return no('off',503);
  if(q.method!=='GET'&&q.headers.get('origin')!==new URL(q.url).origin)return no('origin',403);const me=(await open(env,q,IN))?.u?.toLowerCase();if(!me)return no('login',401);
  if(q.method==='GET'){const r=await db.prepare('SELECT data FROM digital WHERE name=?').bind(me).first();return say({albums:r?JSON.parse(r.data):null})}
  if(q.method==='DELETE'){await db.prepare('DELETE FROM digital WHERE name=?').bind(me).run();return say({ok:true})}
  if(q.method==='PUT'){const x=await q.text();if(x.length>MAX*2)return no('big',413);let b;try{b=JSON.parse(x)}catch{return no('json')}if(!Array.isArray(b?.albums))return no('json');const data=JSON.stringify(tidy(b.albums));if(data.length>MAX)return no('big',413);
    await db.prepare('INSERT INTO digital(name,data,at) VALUES(?,?,?) ON CONFLICT(name) DO UPDATE SET data=excluded.data,at=excluded.at').bind(me,data,Date.now()).run();return say({ok:true})}
  return no('method',405)}
