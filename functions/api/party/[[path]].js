// Party pages. Spotify runs the Jam; this only passes along what's playing and which songs friends picked.
// Stores nothing about guests beyond a first name and a random browser tag, and deletes it all when the party is over.
const HOURS=12,MAX_PARTIES=200,MAX_ASKS=300,ID=/^[A-HJ-NP-Z2-9]{6}$/;
const say=(d,s=200)=>new Response(JSON.stringify(d),{status:s,headers:{'content-type':'application/json','cache-control':'no-store','x-content-type-options':'nosniff'}});
const no=(code,s=400)=>say({error:code},s);
const text=(x,n)=>typeof x==='string'?x.replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim().slice(0,n):'';
const hash=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(b=>b.toString(16).padStart(2,'0')).join('');
const pickId=()=>{const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';return[...crypto.getRandomValues(new Uint8Array(6))].map(b=>A[b%32]).join('')};
// Only real Spotify invite links. Anything else could send friends somewhere they didn't expect.
export function jamLink(x){let u;try{u=new URL(text(x,300))}catch{return''}if(u.protocol!=='https:'||u.username||u.port)return'';
  if(/^(spotify\.link|spotify\.app\.link)$/.test(u.hostname)&&/^\/[\w-]{4,64}$/.test(u.pathname))return u.origin+u.pathname;
  if(u.hostname==='open.spotify.com'&&/^\/(intl-[a-z]+\/)?socialsession\/[\w-]{6,80}$/.test(u.pathname))return u.origin+u.pathname;return''}
const on=(x,host)=>{try{const u=new URL(x);return u.protocol==='https:'&&u.hostname===host&&x.length<200?u.href:''}catch{return''}};
const track=n=>n&&typeof n==='object'&&text(n.title,200)?{title:text(n.title,200),artist:text(n.artist,200),song:text(n.song,200),year:+n.year||null,cover:on(n.cover,'i.scdn.co'),link:on(n.link,'open.spotify.com'),playing:!!n.playing,frac:Math.min(1,Math.max(0,+n.frac||0)),next:(Array.isArray(n.next)?n.next:[]).slice(0,10).map(x=>({song:text(x?.song,120),artist:text(x?.artist,100),cover:on(x?.cover,'i.scdn.co')})).filter(x=>x.song)}:null;
async function view(db,p,host){const l=(await db.prepare("SELECT n,name,song,artist,state FROM asks WHERE party=? AND (?=1 OR state<>'gone') ORDER BY n DESC LIMIT 40").bind(p.id,host?1:0).all()).results;
  return{id:p.id,jam:p.jam,shelf:p.shelf,now:p.now?JSON.parse(p.now):null,live:Date.now()-p.seen<45e3,ends:p.ends,cap:p.cap,paused:!!p.paused,asks:l.filter(a=>a.state!=='gone')}}
export async function onRequest({request:q,env}){
  const db=env.DB,url=new URL(q.url),[id='',act='']=url.pathname.replace(/^\/api\/party\/?/,'').split('/'),now=Date.now();if(!db)return no('off',503);
  let body={};if(q.method!=='GET'){if(q.headers.get('origin')!==url.origin)return no('origin',403);const t=await q.text();if(t.length>9000)return no('big',413);try{body=t?JSON.parse(t):{}}catch{return no('json')}if(!body||typeof body!=='object')return no('json')}
  if(!id){if(q.method!=='POST')return no('method',405);const jam=jamLink(body.jam);if(!jam)return no('link');const shelf=text(body.shelf,40).toLowerCase();if(shelf&&!/^[\w.-]+$/.test(shelf))return no('shelf');
    await db.batch([db.prepare('DELETE FROM asks WHERE party IN (SELECT id FROM parties WHERE ends<?)').bind(now),db.prepare('DELETE FROM parties WHERE ends<?').bind(now)]);
    if((await db.prepare('SELECT COUNT(*) AS c FROM parties').first()).c>=MAX_PARTIES)return no('full',503);
    const key=[...crypto.getRandomValues(new Uint8Array(24))].map(b=>b.toString(16).padStart(2,'0')).join(''),nid=pickId(),ends=now+HOURS*36e5;
    await db.prepare('INSERT INTO parties(id,key,jam,shelf,seen,ends) VALUES(?,?,?,?,?,?)').bind(nid,await hash(key),jam,shelf,now,ends).run();return say({id:nid,key,ends},201)}
  if(!ID.test(id))return no('gone',404);const p=await db.prepare('SELECT * FROM parties WHERE id=?').bind(id).first();
  const wipe=()=>db.batch([db.prepare('DELETE FROM asks WHERE party=?').bind(id),db.prepare('DELETE FROM parties WHERE id=?').bind(id)]);
  if(!p)return no('gone',404);if(p.ends<now){await wipe();return no('gone',404)}
  if(q.method==='GET'&&!act)return say(await view(db,p));
  if(q.method==='POST'&&act==='ask'){const name=text(body.name,20),song=text(body.song,200),artist=text(body.artist,200),who=text(body.who,40);if(!name||!song||!artist||!who)return no('name');if(p.paused)return no('paused',409);
    const c=await db.prepare("SELECT COUNT(*) AS total,COALESCE(SUM(song=? AND artist=? AND state IN('go','adding')),0) AS same FROM asks WHERE party=?").bind(song,artist,id).first();
    if(c.same)return no('same',409);// The limit is songs in a row: once someone else picks, the count starts over.
    if(p.cap){const l=(await db.prepare("SELECT who FROM asks WHERE party=? AND state NOT IN('gone','missing') ORDER BY n DESC LIMIT ?").bind(id,p.cap).all()).results;if(l.length===p.cap&&l.every(a=>a.who===who))return no('cap',409)}
    if(c.total>=MAX_ASKS)return no('full',409);
    const state='go';await db.prepare('INSERT INTO asks(party,who,name,song,artist,state) VALUES(?,?,?,?,?,?)').bind(id,who,name,song,artist,state).run();return say({state},201)}
  // Everything below belongs to the host.
  const key=(q.headers.get('authorization')||'').replace(/^Bearer /,'');if(!key||await hash(key)!==p.key)return no('host',403);
  if(q.method==='DELETE'&&!act){await wipe();return say({ok:true})}
  if(q.method==='POST'&&act==='now'){const t=track(body.now);p.now=t?JSON.stringify(t):null;p.seen=now;await db.prepare('UPDATE parties SET now=?,seen=? WHERE id=?').bind(p.now,now,id).run();return say(await view(db,p,true))}
  if(q.method==='POST'&&act==='set'){p.cap=Math.min(20,Math.max(0,body.cap|0));p.paused=body.paused?1:0;await db.prepare('UPDATE parties SET cap=?,paused=? WHERE id=?').bind(p.cap,p.paused,id).run();return say(await view(db,p,true))}
  if(q.method==='POST'&&act==='mark'){const from={gone:['go'],adding:['go'],done:['adding'],missing:['adding']}[body.state];if(!from)return no('state');
    const r=await db.prepare(`UPDATE asks SET state=? WHERE party=? AND n=? AND state IN(${from.map(()=>'?').join()})`).bind(body.state,id,body.n|0,...from).run();return say({ok:r.meta.changes===1})}
  return no('method',405)}
