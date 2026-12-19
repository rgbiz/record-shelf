// Friends: your profile, who you follow, and other people's profiles.
// A profile is your Discogs name, your Discogs picture, whether it's private, and your last 30 hauls (album names and covers, nothing from Discogs).
// Following is one way, like a bookmark: nobody is told and nobody has to say yes. A private profile shows only its name and picture to anyone else.
import {open,IN,ready,say,no} from '../../../lib/discogs.js';
const NAME=/^[\w.-]{1,40}$/,MAXF=500,t=(x,n)=>typeof x==='string'?x.slice(0,n):'',sid=x=>/^[A-Za-z0-9]{22}$/.test(x||'')?x:'';
const img=x=>/^https:\/\/[\w.-]+\.(scdn\.co|spotifycdn\.com|mzstatic\.com|discogs\.com)\/[^\s"'()<>\\]{1,400}$/.test(x||'')?x:'';
export const avatar=x=>/^https:\/\/([\w-]+\.)*(discogs\.com|gravatar\.com)\/[^\s"'<>]{1,500}$/.test(x||'')?x:'';
// A certification travels with the records behind it, and it takes five of them: one without is dropped.
const csOf=l=>(Array.isArray(l)?l:[]).slice(0,12).filter(p=>p&&typeof p==='object'&&t(p.id,120)).map(p=>({id:t(p.id,120),artist:t(p.artist,200),title:t(p.title,200),year:+p.year||null,cover:img(p.cover)})),certs=h=>(Array.isArray(h.cert)?h.cert:[]).slice(0,10).map((x,i)=>[t(x,80),csOf(Array.isArray(h.cs)?h.cs[i]:[])]).filter(([n,l])=>n&&new Set(l.map(p=>p.id)).size>=5);
export const cleanHauls=l=>(Array.isArray(l)?l:[]).slice(0,30).filter(h=>h&&typeof h==='object'&&Array.isArray(h.ps)&&h.ps.length).map(h=>({id:t(h.id,40),at:Math.max(0,+h.at||0),src:h.src==='unbox'?'unbox':'pile',...(c=>({cert:c.map(x=>x[0]),cs:c.map(x=>x[1])}))(certs(h)),ps:h.ps.slice(0,100).filter(p=>p&&typeof p==='object'&&t(p.id,120)).map(p=>({id:t(p.id,120),artist:t(p.artist,200),title:t(p.title,200),year:+p.year||null,cover:img(p.cover),k:p.k==='want'?'want':'have',f:p.f==='plat'||p.f==='legend'?p.f:''}))}));
// What someone is spinning, on their turntable or in Spotify. Kept apart from the profile row because it changes often.
// cur and prev are one album each (prev is "last spun"); log is their last 30 spins for Activity. Nothing is kept while sharing is off.
const SPIN='CREATE TABLE IF NOT EXISTS spinning(name TEXT PRIMARY KEY,share INTEGER NOT NULL DEFAULT 1,cur TEXT,prev TEXT,log TEXT,at INTEGER NOT NULL)';
// Each profile's link card: the picture chat apps show when someone shares /u/name. The owner's own browser draws it (their
// picture and Discogs name on the site's card) and sends it here, because the server has no way to draw. v is the card's design;
// a card drawn from an older design, or from a picture they've since changed, isn't used. Gone when the profile goes private.
export const CARDV=2;const CARD='CREATE TABLE IF NOT EXISTS cards(name TEXT PRIMARY KEY,img TEXT NOT NULL,avatar TEXT NOT NULL DEFAULT \'\',v INTEGER NOT NULL,at INTEGER NOT NULL)';
// Each profile's past Discogs days for Activity: when records went onto their Discogs, grouped by day, the same days their profile shows.
// Their own browser works them out and sends them here, and only while their Discogs collection is public, so followers' feeds can show
// them without anyone's browser reading everyone's Discogs. Newest 20 days, 30 covers each (n still counts them all). Gone when the profile goes private.
const DAYS='CREATE TABLE IF NOT EXISTS pastdays(name TEXT PRIMARY KEY,days TEXT NOT NULL,at INTEGER NOT NULL)';
// Blocks: who blocked whom. A blocked person is taken off your followers (and you off theirs) and can't follow you again until you unblock them.
const BLK='CREATE TABLE IF NOT EXISTS blocks(who TEXT NOT NULL,whom TEXT NOT NULL,at INTEGER NOT NULL,PRIMARY KEY(who,whom))';
// The founder: everyone who joins follows the founder and the founder follows them back, both at the moment they join.
// Each side sees the other as a new follower on their Friends badge. env.FOUNDER overrides it (tests use that).
export const FOUNDER='hellobiz';
let made=false;const spinT=async db=>{if(!made){await db.batch([db.prepare(SPIN),db.prepare(CARD),db.prepare(DAYS),db.prepare(BLK)]);made=true}};
// A JPEG of exactly 1200 by 630, read from its own header. Nothing else is taken.
export const jpegSize=b=>{if(b.length<4||b[0]!==0xFF||b[1]!==0xD8)return null;let i=2;while(i+9<b.length){if(b[i]!==0xFF)return null;const m=b[i+1],n=b[i+2]<<8|b[i+3];if(m>=0xC0&&m<=0xCF&&m!==0xC4&&m!==0xC8&&m!==0xCC)return{h:b[i+5]<<8|b[i+6],w:b[i+7]<<8|b[i+8]};i+=2+n}return null};
const b64=b=>{let s='';for(let i=0;i<b.length;i+=0x8000)s+=String.fromCharCode(...b.subarray(i,i+0x8000));return btoa(s)};
export const cardOf=async(db,n)=>{await spinT(db);return db.prepare('SELECT c.img AS img,c.avatar AS avatar,c.v AS v,c.at AS at,p.avatar AS now,p.private AS private FROM cards c JOIN profiles p ON p.name=c.name WHERE c.name=?').bind(n).first()};
export const fresh=c=>!!c&&!c.private&&c.v===CARDV&&c.avatar===(c.now||'');
const alb=a=>a&&typeof a==='object'&&t(a.id,120)?{id:t(a.id,120),artist:t(a.artist,200),title:t(a.title,200),year:+a.year||null,cover:img(a.cover)}:null,js=(x,d)=>{try{return x?JSON.parse(x):d}catch{return d}};
// Spinning now means a spin heard from in the last 20 minutes. The page checks in every 10 while the record plays.
const FRESH=20*6e4,one=x=>x&&alb(x.a)?{a:alb(x.a),m:x.m==='vinyl'?'vinyl':'spotify',at:Math.max(0,+x.at||0)}:null;
export const cleanDays=l=>(Array.isArray(l)?l:[]).slice(0,20).filter(h=>h&&typeof h==='object'&&Array.isArray(h.ps)&&t(h.id,60)).map(h=>({id:t(h.id,60),at:Math.max(0,+h.at||0),src:'discogs',day:1,n:Math.min(1e6,Math.max(0,Math.floor(+h.n||0))),cat:!!h.cat,ps:h.ps.slice(0,30).filter(p=>p&&typeof p==='object'&&t(p.id,120)).map(p=>({id:t(p.id,120),artist:t(p.artist,200),title:t(p.title,200),year:+p.year||null,cover:img(p.cover),k:p.k==='want'?'want':'have',f:p.f==='plat'||p.f==='legend'?p.f:''}))})).filter(h=>h.ps.length).map(h=>({...h,n:Math.max(h.n,h.ps.length)}));
export const cleanSpins=l=>(Array.isArray(l)?l:[]).slice(0,30).filter(h=>h&&typeof h==='object'&&Array.isArray(h.ps)).map(h=>({id:t(h.id,60),kind:'spin',m:h.m==='vinyl'?'vinyl':'spotify',at:Math.max(0,+h.at||0),ps:h.ps.slice(0,12).map(alb).filter(Boolean)})).filter(h=>h.ps.length);
export const spinOf=r=>{if(!r||!r.share)return null;const c=one(js(r.cur,null));return{now:c&&Date.now()-c.at<FRESH?c:null,last:one(js(r.prev,null))}};
const spinRow=(db,n)=>db.prepare('SELECT name,share,cur,prev,log FROM spinning WHERE name=?').bind(n).first();
// Followers of a profile, and who it follows: public profiles only, newest first. A follower who never set up a profile counts as public
// (nothing is kept for them but the name); only someone who joined can be followed, so the following side always has a profile.
const FOLN='SELECT COUNT(*) AS n FROM follows f LEFT JOIN profiles p ON p.name=f.who WHERE f.whom=? AND COALESCE(p.private,0)=0',FINGN='SELECT COUNT(*) AS n FROM follows f JOIN profiles p ON p.name=f.whom WHERE f.who=? AND p.private=0';
const FOLL='SELECT f.who AS name,COALESCE(p.avatar,\'\') AS avatar,f.at AS at FROM follows f LEFT JOIN profiles p ON p.name=f.who WHERE f.whom=? AND COALESCE(p.private,0)=0 ORDER BY f.at DESC LIMIT 500',FINGL='SELECT f.whom AS name,p.avatar AS avatar FROM follows f JOIN profiles p ON p.name=f.whom WHERE f.who=? AND p.private=0 ORDER BY f.at DESC LIMIT 500';
const row=(db,n)=>db.prepare('SELECT name,avatar,private,hauls FROM profiles WHERE name=?').bind(n).first();
// What anyone may see of a Digital library: the playlists and the albums from them. Spotify's public album info only.
async function digi(db,n){const r=await db.prepare('SELECT data FROM digital WHERE name=?').bind(n).first();if(!r)return null;try{const d=JSON.parse(r.data);return{links:(d.links||[]).slice(0,60),crates:(d.crates||[]).slice(0,600),albums:(d.albums||[]).slice(0,300)}}catch{return null}}
export async function onRequest({request:q,env}){const db=env.DB,u=new URL(q.url);if(!db||!ready(env))return no('off',503);
  let what,who;try{[what='',who='']=u.pathname.replace(/^\/api\/friends\/?/,'').split('/').map(decodeURIComponent);who=who.toLowerCase()}catch{return no('name')}
  const from=q.headers.get('sec-fetch-site');if(q.method==='GET'?from&&from!=='same-origin':q.headers.get('origin')!==u.origin&&from!=='same-origin')return no('origin',403);
  const me=(await open(env,q,IN))?.u?.toLowerCase()||'';await spinT(db);
  // Someone's profile. Anyone can look, signed in or not, unless it's private.
  if(what==='u'&&q.method==='GET'){if(!NAME.test(who))return no('name');const p=await row(db,who),self=me===who,priv=!!p?.private,f=me&&!self?!!(await db.prepare('SELECT 1 AS y FROM follows WHERE who=? AND whom=?').bind(me,who).first()):false;
    // A private profile shows only its name and picture, and whether you already follow it (that part is about you, not them).
    if(priv&&!self)return say({name:who,avatar:p.avatar||'',private:true,joined:true,following:f});
    // Followers and following count public profiles only: a private profile can follow people without anyone being told.
    const n=(await db.prepare(FOLN).bind(who).first())?.n||0,fn=(await db.prepare(FINGN).bind(who).first())?.n||0;
    let hauls=[];try{hauls=p?.hauls?JSON.parse(p.hauls):[]}catch{}const sr=await spinRow(db,who);
    // joined: they've signed in here at least once. Anyone else is only a Discogs name someone typed, and nothing is kept for them.
    return say({name:who,avatar:p?.avatar||'',private:priv,joined:!!p,self,following:f,followers:n,followingN:fn,hauls,digital:await digi(db,who),spinning:spinOf(sr),spins:sr?.share?cleanSpins(js(sr.log,[])):[],...self&&{spinShare:sr?!!sr.share:true}})}
  // A profile's Discogs picture, from here, so a browser may draw it on that profile's link card. Only the picture saved on a
  // public profile (or your own), only from Discogs or Gravatar, and only an image.
  if(what==='avatar'&&q.method==='GET'){const n=who||me;if(!NAME.test(n))return no('name');const p=await row(db,n),a=avatar(p?.avatar);if(!a||p.private&&n!==me)return no('none',404);
    try{const r=await fetch(a,{headers:{'user-agent':'GoingGold/2.0 +https://goinggoldvinyl.com'}}),ty=(r.headers.get('content-type')||'').split(';')[0];
      if(!r.ok||!/^image\/(jpeg|png|gif|webp)$/.test(ty))return no('none',404);const b=await r.arrayBuffer();if(b.byteLength>3_000_000)return no('big',413);
      return new Response(b,{headers:{'content-type':ty,'cache-control':'private, max-age=3600','x-content-type-options':'nosniff'}})}catch{return no('none',502)}}
  // Who follows a profile and who it follows, for the counts on its stats bar. Public profiles only, on both lists, so nobody
  // private is ever named. A private profile's lists are only for its owner.
  if(what==='people'&&q.method==='GET'){if(!NAME.test(who))return no('name');const p=await row(db,who);if(!p)return say({followers:[],following:[]});if(p.private&&who!==me)return say({private:true,followers:[],following:[]});
    const [a,b]=await Promise.all([db.prepare(FOLL).bind(who).all(),db.prepare(FINGL).bind(who).all()]),m=x=>({name:x.name,avatar:avatar(x.avatar)});return say({followers:a.results.map(m),following:b.results.map(m)})}
  if(!me)return no('login',401);
  // Your Activity feed: your hauls and the hauls of everyone you follow, newest first. Private profiles stay out of other people's feeds.
  if(what==='feed'&&q.method==='GET'){const l=(await db.prepare('SELECT name,avatar,hauls FROM profiles WHERE name=? OR (private=0 AND name IN (SELECT whom FROM follows WHERE who=?))').bind(me,me).all()).results,out=[];
    for(const r of l){let h=[];try{h=JSON.parse(r.hauls||'[]')}catch{}for(const x of cleanHauls(h))out.push({...x,who:r.name,avatar:r.avatar||''})}
    // Spins from the same people, if they share what they're spinning.
    const sl=(await db.prepare('SELECT s.name AS name,s.log AS log,COALESCE(p.avatar,\'\') AS avatar FROM spinning s LEFT JOIN profiles p ON p.name=s.name WHERE s.share=1 AND (s.name=? OR (COALESCE(p.private,0)=0 AND s.name IN (SELECT whom FROM follows WHERE who=?)))').bind(me,me).all()).results;
    for(const r of sl)for(const x of cleanSpins(js(r.log,[])))out.push({...x,who:r.name,avatar:r.avatar||''});
    // Past Discogs days of the people you follow, as each of them posted them (yours come from your own browser).
    const dl=(await db.prepare('SELECT d.name AS name,d.days AS days,COALESCE(p.avatar,\'\') AS avatar FROM pastdays d JOIN profiles p ON p.name=d.name WHERE p.private=0 AND d.name IN (SELECT whom FROM follows WHERE who=?)').bind(me).all()).results;
    for(const r of dl)for(const x of cleanDays(js(r.days,[])))out.push({...x,who:r.name,avatar:r.avatar||''});
    return say({feed:out.sort((a,b)=>b.at-a.at).slice(0,60)})}
  if(what==='me'){
    if(q.method==='GET'){const p=await row(db,me),l=(await db.prepare('SELECT f.whom AS name,COALESCE(p.avatar,\'\') AS avatar,COALESCE(p.private,0) AS private FROM follows f LEFT JOIN profiles p ON p.name=f.whom WHERE f.who=? ORDER BY f.at DESC').bind(me).all()).results;
      const sr=await spinRow(db,me),cd=await cardOf(db,me);return say({name:me,joined:!!p,hauls:cleanHauls(js(p?.hauls,[])),avatar:p?.avatar||'',private:!!p?.private,spinShare:sr?!!sr.share:true,card:{v:CARDV,ok:fresh(cd)},following:l.map(x=>({name:x.name,avatar:x.avatar,private:!!x.private})),followers:(await db.prepare(FOLL).bind(me).all()).results.map(x=>({name:x.name,avatar:avatar(x.avatar),at:+x.at||0})),blocked:(await db.prepare('SELECT b.whom AS name,COALESCE(p.avatar,\'\') AS avatar FROM blocks b LEFT JOIN profiles p ON p.name=b.whom WHERE b.who=? ORDER BY b.at DESC LIMIT 500').bind(me).all()).results.map(x=>({name:x.name,avatar:avatar(x.avatar)}))})}
    if(q.method==='PUT'){const x=await q.text();if(x.length>400_000)return no('big',413);let b;try{b=JSON.parse(x)}catch{return no('json')}if(!b||typeof b!=='object')return no('json');
      // Hauls are taken only from pages that read the account's hauls first (hv 2). An older page could send a new browser's empty list and wipe them.
      const p=await row(db,me),hs=b.hauls!==undefined&&b.hv===2?JSON.stringify(cleanHauls(b.hauls)):p?.hauls??null;if(hs&&hs.length>350_000)return no('big',413);
      await db.prepare('INSERT INTO profiles(name,avatar,private,hauls,at) VALUES(?,?,?,?,?) ON CONFLICT(name) DO UPDATE SET avatar=excluded.avatar,private=excluded.private,hauls=excluded.hauls,at=excluded.at')
        .bind(me,b.avatar!==undefined?avatar(b.avatar):p?.avatar||'',b.private!==undefined?(b.private?1:0):p?.private||0,hs,Date.now()).run();
      // Joining: a brand-new profile and the founder follow each other, if the founder has joined and hasn't blocked them.
      const fo=(env.FOUNDER??FOUNDER).toLowerCase();let met='';if(!p&&fo&&fo!==me&&await row(db,fo)&&!await db.prepare('SELECT 1 AS y FROM blocks WHERE (who=? AND whom=?) OR (who=? AND whom=?)').bind(fo,me,me,fo).first()){const n=Date.now();
        await db.batch([db.prepare('INSERT OR IGNORE INTO follows(who,whom,at) VALUES(?,?,?)').bind(me,fo,n),db.prepare('INSERT OR IGNORE INTO follows(who,whom,at) VALUES(?,?,?)').bind(fo,me,n)]);met=fo}
      if(b.private)await db.batch([db.prepare('DELETE FROM cards WHERE name=?').bind(me),db.prepare('DELETE FROM pastdays WHERE name=?').bind(me)]);return say({ok:true,...met&&{met}})}
    if(q.method==='DELETE'){await db.batch([db.prepare('DELETE FROM profiles WHERE name=?').bind(me),db.prepare('DELETE FROM follows WHERE who=? OR whom=?').bind(me,me),db.prepare('DELETE FROM blocks WHERE who=?').bind(me),db.prepare('DELETE FROM spinning WHERE name=?').bind(me),db.prepare('DELETE FROM cards WHERE name=?').bind(me),db.prepare('DELETE FROM pastdays WHERE name=?').bind(me)]);return say({ok:true})}}
  // What you're spinning. now: a record went on (a turntable spin goes in Activity right away). heard: you've stayed with a
  // Spotify album for a few songs, and every album of one listening session goes in one Activity entry. off: you put it away.
  if(what==='spin'){const r=await spinRow(db,me),share=r?!!r.share:true,n=Date.now();
    if(q.method==='PUT'){let b;try{b=JSON.parse(await q.text())}catch{return no('json')}if(!b||typeof b.share!=='boolean')return no('json');
      // Turning it off clears what was shared, so nothing lingers on your profile or in friends' Activity.
      await db.prepare('INSERT INTO spinning(name,share,cur,prev,log,at) VALUES(?,?,NULL,NULL,NULL,?) ON CONFLICT(name) DO UPDATE SET share=excluded.share,cur=CASE WHEN excluded.share=1 THEN cur END,prev=CASE WHEN excluded.share=1 THEN prev END,log=CASE WHEN excluded.share=1 THEN log END,at=excluded.at').bind(me,b.share?1:0,n).run();return say({ok:true})}
    if(q.method==='POST'){const x=await q.text();if(x.length>8000)return no('big',413);let b;try{b=JSON.parse(x)}catch{return no('json')}const a=alb(b?.a),m=b?.m==='vinyl'?'vinyl':'spotify',ev=b?.ev,ss=t(b?.sid,40).replace(/[^\w-]/g,'');
      if(!['now','heard','off'].includes(ev)||ev!=='off'&&!a)return no('json');if(!share)return say({ok:true,shared:false});
      let cur=one(js(r?.cur,null)),prev=one(js(r?.prev,null)),log=cleanSpins(js(r?.log,[]));
      if(ev==='off')cur=null;
      if(ev==='now'){cur=prev={a,m,at:n};if(m==='vinyl'&&!log.some(h=>h.m==='vinyl'&&h.ps[0]?.id===a.id&&n-h.at<3*36e5))log.unshift({id:'v'+n,kind:'spin',m,at:n,ps:[a]})}
      if(ev==='heard'&&m==='spotify'){const id='s'+(ss||n);let h=log.find(y=>y.id===id);if(!h){h={id,kind:'spin',m,at:n,ps:[]};log.unshift(h)}if(!h.ps.some(p=>p.id===a.id))h.ps=[a,...h.ps].slice(0,12);h.at=n;log.sort((x,y)=>y.at-x.at)}
      await db.prepare('INSERT INTO spinning(name,share,cur,prev,log,at) VALUES(?,1,?,?,?,?) ON CONFLICT(name) DO UPDATE SET cur=excluded.cur,prev=excluded.prev,log=excluded.log,at=excluded.at').bind(me,cur?JSON.stringify(cur):null,prev?JSON.stringify(prev):null,JSON.stringify(log.slice(0,30)),n).run();return say({ok:true})}}
  // Your past Discogs days. Only from you, only for a public profile; an empty list clears them (your browser sends that when your Discogs collection is private).
  if(what==='days'&&q.method==='PUT'){const x=await q.text();if(x.length>300_000)return no('big',413);let b;try{b=JSON.parse(x)}catch{return no('json')}const p=await row(db,me),d=cleanDays(b?.days);
    if(!p||p.private||!d.length){await db.prepare('DELETE FROM pastdays WHERE name=?').bind(me).run();return say({ok:true,kept:0})}
    await db.prepare('INSERT INTO pastdays(name,days,at) VALUES(?,?,?) ON CONFLICT(name) DO UPDATE SET days=excluded.days,at=excluded.at').bind(me,JSON.stringify(d),Date.now()).run();return say({ok:true,kept:d.length})}
  // Your link card. Only for a public profile, only from you, and only a 1200 by 630 JPEG.
  if(what==='card'&&q.method==='PUT'){const p=await row(db,me);if(!p||p.private)return no('private',409);const v=+u.searchParams.get('v');if(v!==CARDV)return no('old',409);
    const x=new Uint8Array(await q.arrayBuffer());if(x.length>500_000)return no('big',413);const d=jpegSize(x);if(!d||d.w!==1200||d.h!==630)return no('image');
    await db.prepare('INSERT INTO cards(name,img,avatar,v,at) VALUES(?,?,?,?,?) ON CONFLICT(name) DO UPDATE SET img=excluded.img,avatar=excluded.avatar,v=excluded.v,at=excluded.at').bind(me,b64(x),p.avatar||'',v,Date.now()).run();return say({ok:true})}
  if(what==='follow'){if(!NAME.test(who))return no('name');if(who===me)return no('self');
    // Only people who have joined can be followed, so a shelf someone looked up is never saved here.
    if(q.method==='POST'){if(!await row(db,who))return no('notjoined',409);if(await db.prepare('SELECT 1 AS y FROM blocks WHERE (who=? AND whom=?) OR (who=? AND whom=?)').bind(who,me,me,who).first())return no('blocked',403);const n=(await db.prepare('SELECT COUNT(*) AS n FROM follows WHERE who=?').bind(me).first())?.n||0;if(n>=MAXF)return no('many',429);await db.prepare('INSERT OR IGNORE INTO follows(who,whom,at) VALUES(?,?,?)').bind(me,who,Date.now()).run();return say({ok:true})}
    if(q.method==='DELETE'){await db.prepare('DELETE FROM follows WHERE who=? AND whom=?').bind(me,who).run();return say({ok:true})}}
  // Remove a follower: they stop following you. Nobody is told, and they can follow you again (block them to stop that).
  if(what==='follower'&&q.method==='DELETE'){if(!NAME.test(who))return no('name');await db.prepare('DELETE FROM follows WHERE who=? AND whom=?').bind(who,me).run();return say({ok:true})}
  // Block: takes them off your followers and you off theirs, and neither can follow the other until you unblock. Nobody is told.
  // Their public profile stays public, like any profile. Unblocking lets them follow again; it doesn't put anyone back.
  if(what==='block'){if(!NAME.test(who))return no('name');if(who===me)return no('self');
    if(q.method==='POST'){const n=(await db.prepare('SELECT COUNT(*) AS n FROM blocks WHERE who=?').bind(me).first())?.n||0;if(n>=MAXF)return no('many',429);
      await db.batch([db.prepare('INSERT OR IGNORE INTO blocks(who,whom,at) VALUES(?,?,?)').bind(me,who,Date.now()),db.prepare('DELETE FROM follows WHERE (who=? AND whom=?) OR (who=? AND whom=?)').bind(who,me,me,who)]);return say({ok:true})}
    if(q.method==='DELETE'){await db.prepare('DELETE FROM blocks WHERE who=? AND whom=?').bind(me,who).run();return say({ok:true})}}
  return no('method',405)}
