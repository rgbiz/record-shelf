// The host's crates, for the length of one Spin Party. Friends who scan the code usually aren't signed in to Discogs, so they can't load them live.
// Everyone else's crates always come straight from Discogs, and nothing else is ever kept here. Only that party's guests can read the copy.
import {open,IN,ready,say,no} from '../../../lib/discogs.js';
const PARTY=/^[A-HJ-NP-Z2-9]{6}$/,FRESH=6*36e5,LONG=12*36e5,NAME=/^[\w.-]{1,40}$/,MAX=1_500_000;
const t=(x,n)=>typeof x==='string'?x.slice(0,n):'',art=x=>/^https:\/\/i\.discogs\.com\/[^\s"'()<>\\]{1,400}$/.test(x||'')?x:'';
const tidy=l=>(Array.isArray(l)?l:[]).slice(0,5000).filter(r=>r&&typeof r==='object').map(r=>({artist:t(r.artist,200),title:t(r.title,200),year:+r.year||null,format:t(r.format,200),styles:(Array.isArray(r.styles)?r.styles:[]).slice(0,12).map(x=>t(x,40)),tags:t(r.tags,200),labels:t(r.labels,300),label:t(r.label,100),cat:t(r.cat,60),art:art(r.art)}));
export async function onRequest({request:q,env,params}){const db=env.DB,u=new URL(q.url),name=decodeURIComponent([params.name||[]].flat()[0]||'').toLowerCase(),now=Date.now();if(!db||!ready(env))return no('off',503);
  // Discogs data can't be shown once it's six hours old. A host's tab sends a fresh copy before then, so anything older belongs to a party that's over.
  const sweep=()=>db.prepare('DELETE FROM shelves WHERE ends<? OR at<?').bind(now,now-FRESH).run();
  // Only a guest of the host's party can read the copy: the party code has to name a live party that this shelf is hosting.
  if(name){if(q.method!=='GET')return no('method',405);if(!NAME.test(name))return no('name');const party=String(u.searchParams.get('party')||'').toUpperCase();if(!PARTY.test(party))return no('gone',404);
    const live=await db.prepare('SELECT 1 AS y FROM spins WHERE id=? AND shelf=? AND ends>?').bind(party,name,now).first().catch(()=>null);if(!live)return no('gone',404);await sweep();const r=await db.prepare('SELECT data FROM shelves WHERE name=?').bind(name).first();return r?new Response(r.data,{headers:{'content-type':'application/json','cache-control':'no-store','x-content-type-options':'nosniff'}}):no('gone',404)}
  if(q.headers.get('origin')!==u.origin)return no('origin',403);const me=(await open(env,q,IN))?.u?.toLowerCase();if(!me)return no('login',401);
  if(q.method==='DELETE'){await db.prepare('DELETE FROM shelves WHERE name=?').bind(me).run();return say({ok:true})}
  if(q.method==='PUT'){const x=await q.text();if(x.length>MAX*2)return no('big',413);let b;try{b=JSON.parse(x)}catch{return no('json')}const data=JSON.stringify({records:tidy(b?.records),wants:tidy(b?.wants)});if(data.length>MAX)return no('big',413);await sweep();
    await db.prepare('INSERT INTO shelves(name,data,at,ends) VALUES(?,?,?,?) ON CONFLICT(name) DO UPDATE SET data=excluded.data,at=excluded.at,ends=excluded.ends').bind(me,data,now,now+LONG).run();return say({ok:true})}
  return no('method',405)}
