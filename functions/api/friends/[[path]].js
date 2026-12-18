// Friends: your profile, who you follow, and other people's profiles.
// A profile is your Discogs name, your Discogs picture, whether it's private, and your last 30 hauls (album names and covers, nothing from Discogs).
// Following is one way, like a bookmark: nobody is told and nobody has to say yes. A private profile shows only its name and picture to anyone else.
import {open,IN,ready,say,no} from '../../../lib/discogs.js';
const NAME=/^[\w.-]{1,40}$/,MAXF=500,t=(x,n)=>typeof x==='string'?x.slice(0,n):'',sid=x=>/^[A-Za-z0-9]{22}$/.test(x||'')?x:'';
const img=x=>/^https:\/\/[\w.-]+\.(scdn\.co|spotifycdn\.com|mzstatic\.com|discogs\.com)\/\S{1,400}$/.test(x||'')?x:'';
export const avatar=x=>/^https:\/\/([\w-]+\.)*(discogs\.com|gravatar\.com)\/[^\s"'<>]{1,500}$/.test(x||'')?x:'';
// A certification travels with the records behind it, and it takes five of them: one without is dropped.
const csOf=l=>(Array.isArray(l)?l:[]).slice(0,12).filter(p=>p&&typeof p==='object'&&t(p.id,120)).map(p=>({id:t(p.id,120),artist:t(p.artist,200),title:t(p.title,200),year:+p.year||null,cover:img(p.cover)})),certs=h=>(Array.isArray(h.cert)?h.cert:[]).slice(0,10).map((x,i)=>[t(x,80),csOf(Array.isArray(h.cs)?h.cs[i]:[])]).filter(([n,l])=>n&&new Set(l.map(p=>p.id)).size>=5);
export const cleanHauls=l=>(Array.isArray(l)?l:[]).slice(0,30).filter(h=>h&&typeof h==='object'&&Array.isArray(h.ps)&&h.ps.length).map(h=>({id:t(h.id,40),at:Math.max(0,+h.at||0),src:h.src==='unbox'?'unbox':'pile',...(c=>({cert:c.map(x=>x[0]),cs:c.map(x=>x[1])}))(certs(h)),ps:h.ps.slice(0,100).filter(p=>p&&typeof p==='object'&&t(p.id,120)).map(p=>({id:t(p.id,120),artist:t(p.artist,200),title:t(p.title,200),year:+p.year||null,cover:img(p.cover),k:p.k==='want'?'want':'have',f:p.f==='plat'||p.f==='legend'?p.f:''}))}));
const row=(db,n)=>db.prepare('SELECT name,avatar,private,hauls FROM profiles WHERE name=?').bind(n).first();
// What anyone may see of a Digital library: the playlists and the albums from them. Spotify's public album info only.
async function digi(db,n){const r=await db.prepare('SELECT data FROM digital WHERE name=?').bind(n).first();if(!r)return null;try{const d=JSON.parse(r.data);return{links:(d.links||[]).slice(0,60),crates:(d.crates||[]).slice(0,600),albums:(d.albums||[]).slice(0,300)}}catch{return null}}
export async function onRequest({request:q,env}){const db=env.DB,u=new URL(q.url);if(!db||!ready(env))return no('off',503);
  let what,who;try{[what='',who='']=u.pathname.replace(/^\/api\/friends\/?/,'').split('/').map(decodeURIComponent);who=who.toLowerCase()}catch{return no('name')}
  const from=q.headers.get('sec-fetch-site');if(q.method==='GET'?from&&from!=='same-origin':q.headers.get('origin')!==u.origin&&from!=='same-origin')return no('origin',403);
  const me=(await open(env,q,IN))?.u?.toLowerCase()||'';
  // Someone's profile. Anyone can look, signed in or not, unless it's private.
  if(what==='u'&&q.method==='GET'){if(!NAME.test(who))return no('name');const p=await row(db,who),self=me===who,priv=!!p?.private,f=me&&!self?!!(await db.prepare('SELECT 1 AS y FROM follows WHERE who=? AND whom=?').bind(me,who).first()):false;
    // A private profile shows only its name and picture, and whether you already follow it (that part is about you, not them).
    if(priv&&!self)return say({name:who,avatar:p.avatar||'',private:true,following:f});
    const n=(await db.prepare('SELECT COUNT(*) AS n FROM follows WHERE whom=?').bind(who).first())?.n||0;
    let hauls=[];try{hauls=p?.hauls?JSON.parse(p.hauls):[]}catch{}
    return say({name:who,avatar:p?.avatar||'',private:priv,self,following:f,followers:n,hauls,digital:await digi(db,who)})}
  if(!me)return no('login',401);
  // Your Activity feed: your hauls and the hauls of everyone you follow, newest first. Private profiles stay out of other people's feeds.
  if(what==='feed'&&q.method==='GET'){const l=(await db.prepare('SELECT name,avatar,hauls FROM profiles WHERE name=? OR (private=0 AND name IN (SELECT whom FROM follows WHERE who=?))').bind(me,me).all()).results,out=[];
    for(const r of l){let h=[];try{h=JSON.parse(r.hauls||'[]')}catch{}for(const x of cleanHauls(h))out.push({...x,who:r.name,avatar:r.avatar||''})}
    return say({feed:out.sort((a,b)=>b.at-a.at).slice(0,40)})}
  if(what==='me'){
    if(q.method==='GET'){const p=await row(db,me),l=(await db.prepare('SELECT f.whom AS name,COALESCE(p.avatar,\'\') AS avatar,COALESCE(p.private,0) AS private FROM follows f LEFT JOIN profiles p ON p.name=f.whom WHERE f.who=? ORDER BY f.at DESC').bind(me).all()).results;
      return say({name:me,avatar:p?.avatar||'',private:!!p?.private,following:l.map(x=>({name:x.name,avatar:x.avatar,private:!!x.private}))})}
    if(q.method==='PUT'){const x=await q.text();if(x.length>400_000)return no('big',413);let b;try{b=JSON.parse(x)}catch{return no('json')}if(!b||typeof b!=='object')return no('json');
      const p=await row(db,me),hs=b.hauls!==undefined?JSON.stringify(cleanHauls(b.hauls)):p?.hauls??null;if(hs&&hs.length>350_000)return no('big',413);
      await db.prepare('INSERT INTO profiles(name,avatar,private,hauls,at) VALUES(?,?,?,?,?) ON CONFLICT(name) DO UPDATE SET avatar=excluded.avatar,private=excluded.private,hauls=excluded.hauls,at=excluded.at')
        .bind(me,b.avatar!==undefined?avatar(b.avatar):p?.avatar||'',b.private!==undefined?(b.private?1:0):p?.private||0,hs,Date.now()).run();return say({ok:true})}
    if(q.method==='DELETE'){await db.batch([db.prepare('DELETE FROM profiles WHERE name=?').bind(me),db.prepare('DELETE FROM follows WHERE who=?').bind(me)]);return say({ok:true})}}
  if(what==='follow'){if(!NAME.test(who))return no('name');if(who===me)return no('self');
    if(q.method==='POST'){const n=(await db.prepare('SELECT COUNT(*) AS n FROM follows WHERE who=?').bind(me).first())?.n||0;if(n>=MAXF)return no('many',429);await db.prepare('INSERT OR IGNORE INTO follows(who,whom,at) VALUES(?,?,?)').bind(me,who,Date.now()).run();return say({ok:true})}
    if(q.method==='DELETE'){await db.prepare('DELETE FROM follows WHERE who=? AND whom=?').bind(me,who).run();return say({ok:true})}}
  return no('method',405)}
