// Needle Drop: one laptop is the speaker, friends add picks from their phones. The host's page plays the music and reports where it is;
// this keeps the line and passes it around. It knows guests by a first name and a random browser tag, and deletes it all when the party is over.
const HOURS=12,MAX_PARTIES=200,MAX_PICKS=300,LIVE=45e3,ID=/^[A-HJ-NP-Z2-9]{6}$/;
const say=(d,s=200)=>new Response(JSON.stringify(d),{status:s,headers:{'content-type':'application/json','cache-control':'no-store','x-content-type-options':'nosniff'}});
const no=(code,s=400)=>say({error:code},s);
const text=(x,n)=>typeof x==='string'?x.replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim().slice(0,n):'';
const num=(x,max)=>Math.min(max,Math.max(0,Math.round(+x)||0));
const hash=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(b=>b.toString(16).padStart(2,'0')).join('');
const pickId=()=>{const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';return[...crypto.getRandomValues(new Uint8Array(6))].map(b=>A[b%32]).join('')};
const ART=/^https:\/\/([\w-]+\.)*(scdn\.co|spotifycdn\.com|mzstatic\.com|discogs\.com|coverartarchive\.org|udiscovermusic\.com)\/[^\s"'()<>\\]{1,400}$/,SONG=/^spotify:track:[A-Za-z0-9]{22}$/;
const art=x=>ART.test(x||'')?x:'';
const line=(db,id)=>db.prepare("SELECT * FROM picks WHERE party=? AND state IN('on','wait') ORDER BY ord,n LIMIT 120").bind(id).all().then(r=>r.results);
// What everyone sees. A guest's browser tag is never sent to anybody else, only whether a pick is yours.
function view(p,l,who,host){const now=p.now?JSON.parse(p.now):null,card=x=>({n:x.n,song:x.song,artist:x.artist,album:x.album,year:x.year,cover:x.cover,by:x.name,...x.who==='host'&&{host:1},...who&&x.who===who&&{mine:1},...host&&{uri:x.uri,ms:x.ms}}),on=l.find(x=>x.state==='on');
  return{id:p.id,shelf:p.shelf,t:Date.now(),live:Date.now()-p.seen<LIVE,ends:p.ends,cap:p.cap,now:on?{...card(on),playing:!!now?.playing&&now.n===on.n,pos:now?.n===on.n?now.pos:0,dur:now?.n===on.n?now.dur:0,at:p.seen}:null,next:l.filter(x=>x.state==='wait').map(card)}}
// Phones ask every few seconds, so answers are shared for a moment instead of going to the database each time.
const warm=new Map();
export async function onRequest({request:q,env}){
  const db=env.DB,url=new URL(q.url),[id='',act='']=url.pathname.replace(/^\/api\/party\/?/,'').split('/'),now=Date.now();if(!db)return no('off',503);
  let body={};if(q.method!=='GET'){if(q.headers.get('origin')!==url.origin)return no('origin',403);const t=await q.text();if(t.length>9000)return no('big',413);try{body=t?JSON.parse(t):{}}catch{return no('json')}if(!body||typeof body!=='object')return no('json')}
  if(!id){if(q.method!=='POST')return no('method',405);const shelf=text(body.shelf,40).toLowerCase();if(shelf&&!/^[\w.-]+$/.test(shelf))return no('shelf');
    await db.batch([db.prepare('DELETE FROM picks WHERE party IN (SELECT id FROM spins WHERE ends<?)').bind(now),db.prepare('DELETE FROM spins WHERE ends<?').bind(now)]);
    if((await db.prepare('SELECT COUNT(*) AS c FROM spins').first()).c>=MAX_PARTIES)return no('full',503);
    const key=[...crypto.getRandomValues(new Uint8Array(24))].map(b=>b.toString(16).padStart(2,'0')).join(''),nid=pickId(),ends=now+HOURS*36e5;
    await db.prepare('INSERT INTO spins(id,key,shelf,seen,ends,cap) VALUES(?,?,?,?,?,1)').bind(nid,await hash(key),shelf,now,ends).run();return say({id:nid,key,ends},201)}
  if(!ID.test(id))return no('gone',404);
  if(q.method==='GET'&&!act){const who=text(url.searchParams.get('who')||'',40),w=warm.get(id);if(w&&now-w.at<1500)return say(view(w.p,w.l,who));
    const p=await db.prepare('SELECT * FROM spins WHERE id=?').bind(id).first();if(!p||p.ends<now){warm.delete(id);return no('gone',404)}const l=await line(db,id);if(warm.size>500)warm.clear();warm.set(id,{at:now,p,l});return say(view(p,l,who))}
  warm.delete(id);const p=await db.prepare('SELECT * FROM spins WHERE id=?').bind(id).first(),wipe=()=>db.batch([db.prepare('DELETE FROM picks WHERE party=?').bind(id),db.prepare('DELETE FROM spins WHERE id=?').bind(id)]);
  if(!p)return no('gone',404);if(p.ends<now){await wipe();return no('gone',404)}
  const key=(q.headers.get('authorization')||'').replace(/^Bearer /,''),host=!!key&&await hash(key)===p.key;if(key&&!host)return no('host',403);
  if(q.method==='POST'&&act==='ask'){const name=text(body.name,20)||(host?'Host':''),song=text(body.song,200),artist=text(body.artist,200),who=host?'host':text(body.who,40),uri=SONG.test(body.uri||'')?body.uri:'';if(!name||!song||!artist||!who||!host&&who==='host')return no('name');
    const l=await line(db,id),wait=l.filter(x=>x.state==='wait'),on=l.find(x=>x.state==='on');
    if(wait.some(x=>uri&&x.uri===uri||x.song===song&&x.artist===artist))return no('same',409);
    const c=await db.prepare('SELECT COUNT(*) AS total,MAX(CASE WHEN who=? AND state<>\'gone\' THEN round END) AS last FROM picks WHERE party=?').bind(who,id).first();if(c.total>=MAX_PICKS||wait.length>=100)return no('full',409);
    // The host's setting (cap) is the most songs in a row from one person; 0 means no limit, so picks just go on the end.
    // Turns go in rounds of up to that many picks each. Your next pick sits right after your last one while that round has room,
    // or else in the round after it, behind everyone whose turn comes first. Nobody is limited in how many songs they can line up.
    const base=on?.round??wait[0]?.round??0,run=p.cap&&c.last!=null&&c.last>=base?(await db.prepare("SELECT COUNT(*) AS k FROM picks WHERE party=? AND who=? AND round=? AND state<>'gone'").bind(id,who,c.last).first()).k:0;
    let round,at;if(!p.cap){round=Math.max(base,wait.at(-1)?.round??base);at=wait.length}else if(run&&run<p.cap){round=c.last;at=wait.findLastIndex(x=>x.who===who&&x.round===round)+1}else{round=Math.max(base,(c.last??-1)+1);at=wait.findLastIndex(x=>x.round<=round)+1}
    const before=wait[at-1]?.ord??on?.ord,after=wait[at]?.ord,ord=after===undefined?(before??0)+1:before===undefined?after-1:(before+after)/2;
    await db.prepare("INSERT INTO picks(party,who,name,song,artist,album,year,cover,uri,ms,round,ord,state) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,'wait')").bind(id,who,name,song,artist,text(body.album,200),num(body.year,2100)||null,art(body.cover),uri,num(body.ms,36e5),round,ord).run();
    return say({...view(p,await line(db,id),who,host),place:at+1},201)}
  // Everything below belongs to the host.
  if(!host)return no('host',403);const back=async()=>say(view(p,await line(db,id),'host',true));
  if(q.method==='DELETE'&&!act){await wipe();return say({ok:true})}if(q.method!=='POST')return no('method',405);
  // Where the needle is. Naming a new song puts it on and retires the one before it.
  if(act==='now'){const n=num(body.n,1e12);p.now=n?JSON.stringify({n,playing:!!body.playing,pos:num(body.pos,36e5),dur:num(body.dur,36e5)}):null;p.seen=now;
    await db.batch([db.prepare('UPDATE spins SET now=?,seen=? WHERE id=?').bind(p.now,now,id),db.prepare("UPDATE picks SET state='done' WHERE party=? AND state='on' AND n<>?").bind(id,n),db.prepare("UPDATE picks SET state='on' WHERE party=? AND state='wait' AND n=?").bind(id,n)]);return back()}
  if(act==='set'){p.cap=num(body.cap,5);await db.prepare('UPDATE spins SET cap=? WHERE id=?').bind(p.cap,id).run();return back()}
  if(act==='drop'){await db.prepare("UPDATE picks SET state='gone' WHERE party=? AND n=? AND state='wait'").bind(id,num(body.n,1e12)).run();return back()}
  if(act==='order'){const l=await line(db,id),on=l.find(x=>x.state==='on'),wait=l.filter(x=>x.state==='wait'),want=(Array.isArray(body.order)?body.order:[]).map(Number),i=x=>{const k=want.indexOf(x.n);return k<0?1e6:k};
    wait.sort((a,b)=>i(a)-i(b)||a.ord-b.ord);if(wait.length)await db.batch(wait.map((x,k)=>db.prepare('UPDATE picks SET ord=? WHERE n=? AND party=?').bind((on?.ord??0)+k+1,x.n,id)));return back()}
  return no('method',405)}
