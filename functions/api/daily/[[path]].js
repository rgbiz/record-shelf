// The daily Discogs check: once a day the helper on Vercel (helper/daily.js) reads each member's newest Discogs adds, because Cloudflare
// can't reach Discogs, and sends them here. This saves them as that member's past Discogs days, exactly like their own browser does when
// they open the site, so followers see a friend's Discogs adds within a day even if that friend never comes by.
// Only the helper can call it: every request is sealed with IDENTITY_KEY and must be fresh. It only ever reads public Discogs collections,
// and never writes to anyone's Discogs.
//   POST /api/daily/who   starts a run (at most one every 20 hours) and answers who to check: public profiles, the longest unchecked first.
//   POST /api/daily/days  one member's Discogs rows. A private Discogs collection (403) clears their saved days, as their browser would.
import {say,no,hmac} from '../../../lib/discogs.js';
import {rowOf,albumsFrom,pastDays,mergeDays} from '../../../lib/past-days.js';
import {cleanDays,cleanHauls} from '../friends/[[path]].js';
const NAME=/^[\w.-]{1,40}$/,GAP=20*36e5,MANY=40,js=(x,d)=>{try{return x?JSON.parse(x):d}catch{return d}};
const same=(a,b)=>{if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0};
const TABLES=['CREATE TABLE IF NOT EXISTS pastdays(name TEXT PRIMARY KEY,days TEXT NOT NULL,at INTEGER NOT NULL)','CREATE TABLE IF NOT EXISTS jobs(k TEXT PRIMARY KEY,at INTEGER NOT NULL)'];
const data=async(env,u)=>{const get=async f=>{try{return await(await env.ASSETS.fetch(new URL(`/data/${f}.json`,u))).json()}catch{return f==='extras'?{}:[]}};const[G,RN,PT,X]=await Promise.all(['must-haves','runs','platinum','extras'].map(get));return{G,RN,PT,X}};
export async function onRequest({request:q,env}){const db=env.DB,u=new URL(q.url),key=env.IDENTITY_KEY||'';
  if(!db||key.length<24)return no('off',503);if(q.method!=='POST')return no('method',405);
  const body=await q.text();if(body.length>600_000)return no('big',413);if(!same(await hmac(key,body),q.headers.get('x-gg-sig')||''))return no('sig',403);
  let b;try{b=JSON.parse(body)}catch{return no('json')}if(!b||Math.abs(Date.now()-Number(b.ts))>12e4)return no('old',403);
  await db.batch(TABLES.map(s=>db.prepare(s)));const what=u.pathname.replace(/^\/api\/daily\/?/,''),now=Date.now();
  if(what==='who'){
    // One run a day: a second start within 20 hours gets nobody, so calling the helper's address again does nothing.
    const go=b.dry?true:(await db.prepare('INSERT INTO jobs(k,at) VALUES(\'daily\',?) ON CONFLICT(k) DO UPDATE SET at=excluded.at WHERE jobs.at<?').bind(now,now-GAP).run()).meta?.changes>0;
    if(!go)return say({names:[],again:true});
    // Someone whose days were saved in the last 20 hours (by their browser or by this check) can wait for tomorrow.
    const l=(await db.prepare('SELECT p.name AS name FROM profiles p LEFT JOIN pastdays d ON d.name=p.name WHERE p.private=0 AND COALESCE(d.at,0)<? ORDER BY COALESCE(d.at,0) ASC,p.name LIMIT ?').bind(now-GAP,MANY).all()).results;
    return say({names:l.map(x=>x.name)})}
  if(what==='days'){const name=String(b.name||'').toLowerCase();if(!NAME.test(name))return no('name');
    const p=await db.prepare('SELECT private,hauls FROM profiles WHERE name=?').bind(name).first();if(!p||p.private)return say({ok:true,kept:0,skipped:true});
    if(b.status===403){if(!b.dry)await db.prepare('DELETE FROM pastdays WHERE name=?').bind(name).run();return say({ok:true,kept:0,private:true})}
    if(b.status!==200||!Array.isArray(b.records))return no('rows');
    const rec=b.records.slice(0,100).map(rowOf),wan=Array.isArray(b.wants)?b.wants.slice(0,500).map(rowOf):null,{have,want}=albumsFrom(await data(env,u),rec,wan||[]);
    const fresh=pastDays(have,wan?want:[],cleanHauls(js(p.hauls,[]))),old=(await db.prepare('SELECT days FROM pastdays WHERE name=?').bind(name).first())?.days;
    // How far back we read: everything, or back to the oldest add Discogs gave us. A wish list we couldn't read whole keeps its saved days.
    const oldest=l=>Math.min(...l.map(r=>Date.parse(r.added)).filter(t=>t>0)),since={have:b.moreRecords?(rec.length?oldest(rec):null):0,want:wan&&!b.moreWants?0:null};
    const d=cleanDays(mergeDays(fresh,cleanDays(js(old,[])),since));
    if(!b.dry)await db.prepare('INSERT INTO pastdays(name,days,at) VALUES(?,?,?) ON CONFLICT(name) DO UPDATE SET days=excluded.days,at=excluded.at').bind(name,JSON.stringify(d),now).run();
    return say({ok:true,kept:d.length,...b.dry&&{days:d}})}
  return no('none',404)}
