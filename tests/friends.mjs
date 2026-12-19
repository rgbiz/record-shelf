// Friends: profiles, one-way follows, private profiles. Runs on plain Node, with the stand-in database.
import{TMP}from'./where.mjs';import fs from'node:fs';const R=new URL('../',import.meta.url).pathname;
fs.mkdirSync(TMP+'lib',{recursive:true});fs.copyFileSync(R+'lib/discogs.js',TMP+'lib/discogs.js');fs.mkdirSync(TMP+'f/a/b',{recursive:true});fs.copyFileSync(R+'functions/api/friends/[[path]].js',TMP+'f/a/b/fr.mjs');fs.writeFileSync(TMP+'lib/package.json','{"type":"module"}');
const {onRequest,avatar,cleanHauls}=await import(TMP+'f/a/b/fr.mjs'),{seal}=await import(TMP+'lib/discogs.js'),{d1}=await import('./api.mjs');
const env={DB:d1(),DISCOGS_KEY:'k',DISCOGS_SECRET:'s',COOKIE_KEY:'test-key'},O='https://x.test';let bad=0;const ck=(k,v,x='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',k,v?'':JSON.stringify(x))};
const who=async n=>(await seal(env,'__Host-gg',{u:n,t:'t',s:'s'},600)).split(';')[0];
const c=async(m,p,b,as,origin=O)=>{const r=await onRequest({request:new Request(O+'/api/friends/'+p,{method:m,headers:{...m!=='GET'&&{origin},...as&&{cookie:await who(as)}},...b!==undefined&&{body:JSON.stringify(b)}}),env});return{s:r.status,...await r.json()}};
ck('signed out can\'t follow',(await c('POST','follow/sam')).s===401);
ck('other sites refused',(await c('POST','follow/sam',undefined,'Rob','https://evil.test')).s===403);
ck('bad names refused',(await c('POST','follow/..%2Fx',undefined,'Rob')).s===400);
ck('can\'t follow yourself',(await c('POST','follow/rob',undefined,'Rob')).s===400);
ck('can\'t follow someone who hasn\'t joined',(await c('POST','follow/Sam',undefined,'Rob')).s===409&&(await c('GET','me',undefined,'Rob')).following.length===0);
await c('PUT','me',{},'Sam');ck('follow',(await c('POST','follow/Sam',undefined,'Rob')).ok);ck('follow twice is fine',(await c('POST','follow/sam',undefined,'Rob')).ok);
await c('PUT','me',{avatar:'https://i.discogs.com/a.jpg',hauls:[{id:'h1',at:5,src:'unbox',ps:[{id:'x',artist:'A',title:'B',year:1970,cover:'https://evil.test/x.png',k:'want'},{id:'y',artist:'C',title:'D',cover:'https://is1-ssl.mzstatic.com/a.jpg'}]},{id:'empty',ps:[]}],hv:2,private:false},'Sam');
let m=await c('GET','me',undefined,'Rob');ck('following list has their picture',m.following.length===1&&m.following[0].name==='sam'&&m.following[0].avatar==='https://i.discogs.com/a.jpg',m);
let p=await c('GET','u/sam');ck('anyone can see a public profile',p.s===200&&p.hauls.length===1&&p.followers===1&&!p.following,p);
ck('only safe covers are kept',p.hauls[0].ps[0].cover===''&&p.hauls[0].ps[1].cover.startsWith('https://is1')&&p.hauls[0].ps[0].k==='want'&&p.hauls[0].ps[1].k==='have',p.hauls);
ck('you see that you follow them',(await c('GET','u/sam',undefined,'Rob')).following===true);
ck('only Discogs or Gravatar pictures',avatar('https://secure.gravatar.com/avatar/1')&&avatar('https://i.discogs.com/x/y.jpg')&&!avatar('https://evil.test/a.jpg')&&!avatar('javascript:alert(1)')&&!avatar('https://i.discogs.com.evil.test/a'));
{const r=n=>Array.from({length:n},(_,i)=>({id:'r'+i})),h=cleanHauls([{ps:[{id:'a'}],cert:['4AD','Blue Note'],cs:[r(3),r(5)]}])[0];ck('a certification needs its five records',h.cert.join()==='Blue Note'&&h.cs.length===1&&h.cs[0].length===5)}
ck('hauls are capped',cleanHauls(Array(50).fill({ps:[{id:'a'}]})).length===30&&cleanHauls('x').length===0);
await c('PUT','me',{private:true},'Sam');p=await c('GET','u/sam',undefined,'Rob');ck('a private profile shows only a name and picture',p.private===true&&!p.hauls&&!p.digital&&p.followers===undefined&&p.avatar,p);
ck('you still see that you follow a private profile',p.following===true&&(await c('GET','u/sam')).following===false);
p=await c('GET','u/sam',undefined,'Sam');ck('you always see your own',p.self&&p.hauls.length===1,p);
ck('a picture change keeps private and hauls',(await c('PUT','me',{avatar:'https://i.discogs.com/b.jpg'},'Sam')).ok&&(await c('GET','u/sam',undefined,'Sam')).private&&(await c('GET','u/sam',undefined,'Sam')).hauls.length===1);
ck('an older page can\'t wipe hauls',(await c('PUT','me',{hauls:[]},'Sam')).ok&&(await c('GET','u/sam',undefined,'Sam')).hauls.length===1);
p=await c('GET','me',undefined,'Sam');ck('your own hauls come back with you, for Hauls on any browser',p.hauls?.length===1&&p.hauls[0].id==='h1',p);
{const n=await c('GET','u/newbie');ck('someone who never came by: a lookup, marked not joined, nothing kept',n.s===200&&n.joined===false&&n.followers===0)}
// Stats bar: follower and following counts and lists, public profiles only.
{await c('PUT','me',{private:false},'Sam');await c('PUT','me',{},'Kim');await c('POST','follow/sam',undefined,'Kim');await c('PUT','me',{private:true},'Kim');await c('POST','follow/sam',undefined,'Rob');await c('POST','follow/kim',undefined,'Sam');
  const p=await c('GET','u/sam');ck('a private follower is not counted',p.followers===1&&p.followingN===0,p);
  const q=await c('GET','people/sam');ck('follower lists name public profiles only',q.followers.map(x=>x.name).join()==='rob'&&q.following.length===0,q);
  const m=await c('GET','me',undefined,'Sam');ck('your own followers list leaves out private profiles',m.followers.map(x=>x.name).join()==='rob',m.followers);
  ck('a private profile keeps its lists to itself',(await c('GET','people/kim',undefined,'Rob')).private===true&&(await c('GET','people/kim',undefined,'Kim')).following.length===1);
  await c('DELETE','follow/sam',undefined,'Kim');await c('DELETE','follow/kim',undefined,'Sam');await c('DELETE','follow/sam',undefined,'Rob');await c('PUT','me',{private:true},'Sam')}
ck('members are marked joined',(await c('GET','u/sam')).joined===true);
ck('your own row says whether you have joined yet',(await c('GET','me',undefined,'Newbie2')).joined===false&&(await c('PUT','me',{},'Newbie2')).ok&&(await c('GET','me',undefined,'Newbie2')).joined===true);
ck('unfollow',(await c('DELETE','follow/sam',undefined,'Rob')).ok&&(await c('GET','me',undefined,'Rob')).following.length===0);
ck('pages on other sites can\'t read profiles',(await onRequest({request:new Request(O+'/api/friends/u/sam',{headers:{'sec-fetch-site':'cross-site'}}),env})).status===403);
// Spinning now: turntable spins post right away, Spotify listening collapses into one entry a session, and sharing can be turned off.
{const A={id:'r1',artist:'Ali Farka Touré',title:'Talking Timbuktu',year:1994,cover:'https://i.scdn.co/image/x'},B={id:'r2',artist:'B',title:'Two'},C={id:'r3',artist:'C',title:'Three',cover:'https://evil.test/x.png'};
  await c('POST','follow/sam',undefined,'Rob');await c('PUT','me',{private:false},'Sam');
  ck('signed out can\'t post a spin',(await c('POST','spin',{ev:'now',m:'vinyl',a:A})).s===401);
  ck('a spin needs a record',(await c('POST','spin',{ev:'now',m:'vinyl'},'Sam')).s===400&&(await c('POST','spin',{ev:'dance',a:A},'Sam')).s===400);
  ck('a turntable spin',(await c('POST','spin',{ev:'now',m:'vinyl',a:A,sid:'s1'},'Sam')).ok);await c('POST','spin',{ev:'now',m:'vinyl',a:A,sid:'s1'},'Sam');
  let p=await c('GET','u/sam');ck('the profile shows what\'s spinning now',p.spinning?.now?.a.title==='Talking Timbuktu'&&p.spinning.now.m==='vinyl'&&p.spinning.last.a.id==='r1',p.spinning);
  ck('checking in again doesn\'t post the same spin twice',p.spins.length===1&&p.spins[0].m==='vinyl'&&p.spins[0].ps[0].id==='r1',p.spins);
  await c('POST','spin',{ev:'now',m:'spotify',a:B,sid:'s1'},'Sam');p=await c('GET','u/sam');ck('Spotify doesn\'t post until you\'ve stayed a while',p.spins.length===1&&p.spinning.now.m==='spotify',p.spins);
  await c('POST','spin',{ev:'heard',m:'spotify',a:B,sid:'s1'},'Sam');await c('POST','spin',{ev:'heard',m:'spotify',a:C,sid:'s1'},'Sam');await c('POST','spin',{ev:'heard',m:'spotify',a:C,sid:'s1'},'Sam');
  p=await c('GET','u/sam');const sp=p.spins.find(h=>h.m==='spotify');ck('one Spotify session is one entry',p.spins.length===2&&sp.ps.length===2&&sp.ps[0].cover===''&&sp.ps[1].title==='Two',p.spins);
  await c('POST','spin',{ev:'heard',m:'spotify',a:A,sid:'s2'},'Sam');ck('a new session is a new entry',(await c('GET','u/sam')).spins.filter(h=>h.m==='spotify').length===2);
  let f=(await c('GET','feed',undefined,'Rob')).feed;ck('friends see your spins in Activity',f.filter(h=>h.kind==='spin'&&h.who==='sam').length===3,f);
  await c('PUT','me',{hauls:[{id:'hx',at:Date.now(),src:'pile',ps:[{...A,k:'have'}]}],hv:2},'Sam');f=(await c('GET','feed',undefined,'Rob')).feed;ck('a friend\'s new haul lands in your Activity, next to theirs and yours',f.some(h=>h.id==='hx'&&h.who==='sam'&&h.ps[0].id==='r1'),f);
  {const day={id:'dg-have-2026-12-15',at:Date.now()-864e5,src:'discogs',day:1,n:45,cat:true,ps:Array.from({length:40},(_,n)=>({id:'d'+n,artist:'A',title:'T'+n,cover:n?'https://i.discogs.com/x.jpg':'https://evil.test/x.png',k:'have',f:n===1?'legend':'bogus'}))};
    ck('signed out can\'t send past days',(await c('PUT','days',{days:[day]})).s===401);
    ck('your past Discogs days save to your own profile',(await c('PUT','days',{days:[day]},'Sam')).kept===1);
    let r=await c('GET','feed',undefined,'Rob'),d=r.feed.find(h=>h.id===day.id);
    ck('a friend\'s past Discogs days reach your feed, trimmed to 30 covers',d&&d.who==='sam'&&d.ps.length===30&&d.n===45&&d.cat&&d.ps[0].cover===''&&d.ps[1].f==='legend'&&d.ps[2].f==='',d);
    await c('PUT','me',{private:true},'Sam');r=await c('GET','feed',undefined,'Rob');ck('going private clears them from feeds',!r.feed.some(h=>h.id===day.id));await c('PUT','me',{private:false},'Sam');
    ck('public again, they save again',(await c('PUT','days',{days:[day]},'Sam')).kept===1);await c('PUT','days',{days:[]},'Sam');
    ck('an empty list clears them (a private Discogs collection)',!(await c('GET','feed',undefined,'Rob')).feed.some(h=>h.id===day.id))}
  ck('put away, it\'s last spun',(await c('POST','spin',{ev:'off'},'Sam')).ok&&(p=await c('GET','u/sam')).spinning.now===null&&p.spinning.last.a.id==='r2',p.spinning);
  ck('your own profile says sharing is on',(await c('GET','u/sam',undefined,'Sam')).spinShare===true&&(await c('GET','me',undefined,'Sam')).spinShare===true);
  await c('PUT','me',{private:true},'Sam');ck('a private profile keeps spins out of Activity',!(await c('GET','feed',undefined,'Rob')).feed.some(h=>h.kind==='spin')&&!(await c('GET','u/sam')).spinning);await c('PUT','me',{private:false},'Sam');
  ck('sharing off',(await c('PUT','spin',{share:false},'Sam')).ok&&(await c('GET','me',undefined,'Sam')).spinShare===false);
  p=await c('GET','u/sam');ck('sharing off clears what was shared',p.spinning===null&&p.spins.length===0&&!(await c('GET','feed',undefined,'Rob')).feed.some(h=>h.kind==='spin'),p);
  ck('nothing is kept while sharing is off',(await c('POST','spin',{ev:'now',m:'vinyl',a:A},'Sam')).shared===false&&(await c('GET','u/sam')).spins.length===0);
  await c('PUT','spin',{share:true},'Sam');ck('sharing back on',(await c('POST','spin',{ev:'now',m:'vinyl',a:B},'Sam')).ok&&(await c('GET','u/sam')).spins.length===1);
  await c('DELETE','follow/sam',undefined,'Rob')}
// The founder: everyone who joins follows them and is followed back. Remove a follower, block and unblock.
{env.FOUNDER='Boss';await c('PUT','me',{},'Boss');
  const j=await c('PUT','me',{},'Newcomer');ck('joining says who you now follow each other with',j.met==='boss',j);
  let m=await c('GET','me',undefined,'Newcomer');ck('a new member follows the founder and is followed back',m.following.some(x=>x.name==='boss')&&m.followers.some(x=>x.name==='boss'&&x.at>0),m);
  ck('only once: coming back again adds nothing',!(await c('PUT','me',{},'Newcomer')).met);
  await c('DELETE','follow/boss',undefined,'Newcomer');await c('PUT','me',{avatar:''},'Newcomer');ck('unfollowing the founder sticks',!(await c('GET','me',undefined,'Newcomer')).following.some(x=>x.name==='boss'));
  ck('remove a follower',(await c('DELETE','follower/newcomer',undefined,'Boss')).ok&&!(await c('GET','me',undefined,'Boss')).followers.some(x=>x.name==='newcomer')&&!(await c('GET','me',undefined,'Newcomer')).following.some(x=>x.name==='boss'));
  ck('a removed follower can follow again',(await c('POST','follow/boss',undefined,'Newcomer')).ok);
  await c('POST','follow/newcomer',undefined,'Boss');
  ck('block',(await c('POST','block/newcomer',undefined,'Boss')).ok);m=await c('GET','me',undefined,'Boss');
  ck('blocking takes them off both lists and lists them as blocked',!m.followers.some(x=>x.name==='newcomer')&&!m.following.some(x=>x.name==='newcomer')&&m.blocked.map(x=>x.name).join()==='newcomer',m);
  ck('a blocked person can\'t follow you again',(await c('POST','follow/boss',undefined,'Newcomer')).s===403);
  ck('and you can\'t follow them while they\'re blocked',(await c('POST','follow/newcomer',undefined,'Boss')).s===403);
  ck('can\'t block yourself',(await c('POST','block/boss',undefined,'Boss')).s===400);
  ck('signed out can\'t block or remove',(await c('POST','block/sam')).s===401&&(await c('DELETE','follower/sam')).s===401);
  ck('unblock lets them follow again',(await c('DELETE','block/newcomer',undefined,'Boss')).ok&&(await c('POST','follow/boss',undefined,'Newcomer')).ok&&!(await c('GET','me',undefined,'Boss')).blocked.length);
  await c('POST','block/blockedkid',undefined,'Boss');await c('PUT','me',{},'BlockedKid');m=await c('GET','me',undefined,'BlockedKid');ck('someone the founder blocked isn\'t auto-followed when they join',!m.following.length&&!m.followers.length,m);
  await c('PUT','me',{},'Other');ck('the founder joining doesn\'t follow themselves',!(await c('GET','me',undefined,'Boss')).following.some(x=>x.name==='boss'));
  await c('DELETE','me',undefined,'Newcomer');ck('deleting your profile takes you off everyone\'s lists',!(await c('GET','me',undefined,'Boss')).followers.some(x=>x.name==='newcomer'));
  delete env.FOUNDER}
process.exit(bad?1:0);
