// The daily Discogs check: the helper on Vercel reads each member's public Discogs adds and the site saves them as their past Discogs days,
// so followers see them even if that member never opens the site. Runs on plain Node with the stand-in database and a pretend Discogs.
import{TMP}from'./where.mjs';import fs from'node:fs';import{pathToFileURL}from'node:url';const R=new URL('../',import.meta.url).pathname;
for(const f of['lib/discogs.js','lib/past-days.js','functions/api/friends/[[path]].js','functions/api/daily/[[path]].js','helper/identity.js','helper/daily.js']){fs.mkdirSync(TMP+f.replace(/[^/]+$/,''),{recursive:true});fs.copyFileSync(R+f,TMP+f)}
process.env.DAILY_PACE='1';
const imp=f=>import(pathToFileURL(TMP+f).href),{pastDays,albumsFrom,mergeDays,rowOf}=await imp('lib/past-days.js'),daily=await imp('functions/api/daily/[[path]].js'),fr=await imp('functions/api/friends/[[path]].js');
const{seal}=await imp('lib/discogs.js'),helper=await imp('helper/daily.js'),idSeal=(await imp('helper/identity.js')).seal,{d1}=await import('./api.mjs');
let bad=0;const ck=(k,v,x='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',k,v?'':JSON.stringify(x).slice(0,400))};
const KEY='k'.repeat(32),env={DB:d1(),DISCOGS_KEY:'k',DISCOGS_SECRET:'s',COOKIE_KEY:'test-key',IDENTITY_KEY:KEY,ASSETS:{fetch:async u=>new Response(fs.readFileSync(R+new URL(u).pathname.slice(1)))}},O='https://x.test';
const iso=d=>new Date(Date.now()-d*864e5).toISOString(),item=(id,artist,title,d,o={})=>({date_added:iso(d),basic_information:{id,title,year:o.year||2001,cover_image:'https://i.discogs.com/'+id+'.jpg',artists:[{name:artist}],formats:[{name:o.fmt||'Vinyl',text:'',descriptions:['LP']}],labels:[{name:'L',catno:'C1'}]}});

// The browser and the server work out days the same way.
{const src=fs.readFileSync(R+'js/friends/friends.js','utf8').match(/const CATDAY=25;function pastDays[\s\S]*?return out\.sort\(\(a,b\)=>b\.at-a\.at\)\.slice\(0,40\)\}/)[0];const web=new Function(src+';return pastDays')();
  const A=n=>({id:'a'+n,artist:'A',title:'T'+n,year:2000,cover:'https://i.discogs.com/x.jpg'}),have=[...Array(30)].map((_,i)=>[A(i),iso(40)]).concat([[A(99),iso(3)],[{...A(98),platinum:true},iso(3)],[{...A(97),category:'crown'},iso(5)]]),want=[[A(50),iso(2)]],hs=[{at:Date.parse(iso(3)),ps:[{id:'a99'}]}],now=Date.now();
  ck('server and browser make the same days',JSON.stringify(pastDays(have,want,hs,now))===JSON.stringify(web(have,want,hs,now)))}

// Rows become the site's albums: a Legend keeps its id and glow, a Grail pressing glows, anything else is named from artist and title.
const D={G:JSON.parse(fs.readFileSync(R+'data/must-haves.json')),RN:JSON.parse(fs.readFileSync(R+'data/runs.json')),PT:JSON.parse(fs.readFileSync(R+'data/platinum.json')),X:{}};
{const recs=[item(1,'Cesária Évora','Miss Perfumado',2),item(482493,'Aphex Twin','Caustic Window',2,{year:1994}),item(3,'Nobody Band','First Record',2),item(4,'Tape Band','On Cassette',2,{fmt:'Cassette'})].map(rowOf),{have}=albumsFrom(D,recs,[]);
  const days=pastDays(have,[],[]),ps=days[0]?.ps||[];
  ck('a Legend keeps its own id and Legend glow',ps.some(p=>p.id==='cesaria-evora-miss-perfumado'&&p.f==='legend'),ps);
  ck('a Grail pressing glows as a Grail',ps.some(p=>p.artist==='Aphex Twin'&&p.f==='plat'),ps);
  ck('anything else is named from artist and title',ps.some(p=>p.id==='nobody-band-first-record'&&p.f===''),ps);
  ck('only vinyl counts as owned',!ps.some(p=>p.title==='On Cassette')&&days[0].n===3,days)}

// Putting new days with saved ones.
{const day=(k,id,d,n=1)=>({id:`dg-${k}-${id}`,at:Date.parse(iso(d)),src:'discogs',day:1,n,cat:false,ps:[{id:'x'+id,artist:'A',title:'T',k}]});
  const old=[day('have','old',30),day('have','gone',2),day('want','w',10)],fresh=[day('have','new',1),day('have','edge',5,2)];
  let m=mergeDays(fresh,old,{have:Date.parse(iso(6)),want:null});
  ck('older saved days stay, newer ones come from what was just read',m.map(d=>d.id).join()==='dg-have-new,dg-have-edge,dg-want-w,dg-have-old',m.map(d=>d.id));
  m=mergeDays(fresh,old,{have:0,want:0});ck('when everything was read, saved days that are no longer there go',m.map(d=>d.id).join()==='dg-have-new,dg-have-edge',m.map(d=>d.id));
  m=mergeDays([day('have','edge',5,2)],[day('have','edge',5,9)],{have:Date.parse(iso(5.5)),want:null});ck('a cut-short oldest day keeps its fuller saved copy',m[0].n===9,m)}

// The site's side: sealed requests only, one run a day, saves days, private collections clear.
const call=async(path,b,sig)=>{const body=JSON.stringify({ts:Date.now(),...b}),r=await daily.onRequest({request:new Request(O+'/api/daily/'+path,{method:'POST',headers:{'x-gg-sig':sig??await idSeal(KEY,body)},body}),env});return{s:r.status,...await r.json()}};
const who=async n=>(await seal(env,'__Host-gg',{u:n,t:'t',s:'s'},600)).split(';')[0];
const f=async(m,p,b,as)=>{const r=await fr.onRequest({request:new Request(O+'/api/friends/'+p,{method:m,headers:{...m!=='GET'&&{origin:O},...as&&{cookie:await who(as)}},...b!==undefined&&{body:JSON.stringify(b)}}),env});return{s:r.status,...await r.json()}};
await f('PUT','me',{},'sam');await f('PUT','me',{},'kim');await f('PUT','me',{private:true},'pia');await f('PUT','me',{},'rob');await f('POST','follow/sam',undefined,'rob');
ck('an unsealed request is refused',(await call('who',{},'nope')).s===403);
{const body=JSON.stringify({ts:Date.now()-5*6e4}),r=await daily.onRequest({request:new Request(O+'/api/daily/who',{method:'POST',headers:{'x-gg-sig':await idSeal(KEY,body)},body}),env});ck('an old request is refused',r.status===403)}
ck('nothing runs without the key',(await daily.onRequest({request:new Request(O+'/api/daily/who',{method:'POST',body:'{}'}),env:{...env,IDENTITY_KEY:''}})).status===503);
let w=await call('who',{});ck('a run checks public profiles only',w.names.sort().join()==='kim,rob,sam',w);
ck('a second run the same day checks nobody',(await call('who',{})).names.length===0);
let s=await call('days',{name:'sam',status:200,records:[item(10,'Some Band','A Record',1),item(11,'Other Band','B Record',4)],moreRecords:false,wants:[item(12,'Want Band','C Record',2)],moreWants:false});
ck('a member\'s Discogs adds are saved as days',s.kept===3,s);
let feed=await f('GET','feed',undefined,'rob');ck('followers see them in Activity, marked as Discogs',feed.feed.filter(x=>x.who==='sam'&&x.src==='discogs').length===3,feed.feed);
ck('a dry run saves nothing',(await call('days',{name:'kim',status:200,records:[item(20,'K','K',1)],dry:true})).days?.length===1&&!(await env.DB.prepare('SELECT 1 AS y FROM pastdays WHERE name=?').bind('kim').first()));
ck('a private Going Gold profile is never saved',(await call('days',{name:'pia',status:200,records:[item(30,'P','P',1)]})).skipped&&!(await env.DB.prepare('SELECT 1 AS y FROM pastdays WHERE name=?').bind('pia').first()));
await env.DB.prepare('UPDATE jobs SET at=0').run();w=await call('who',{});ck('someone saved in the last day waits for tomorrow',w.names.sort().join()==='kim,rob',w);
s=await call('days',{name:'sam',status:403});feed=await f('GET','feed',undefined,'rob');ck('a private Discogs collection clears their days',s.private&&!feed.feed.some(x=>x.who==='sam'&&x.src==='discogs'),feed.feed);

// The helper's side, with a pretend Discogs and the site above: reads, paces, sends, and stops on a private collection.
{const F=globalThis.fetch,asked=[],DK={key:'ck',secret:'cs'},auth=[];await env.DB.prepare('UPDATE jobs SET at=0').run();
  globalThis.fetch=async(u,o={})=>{u=String(u);if(u.startsWith(O+'/api/daily/'))return daily.onRequest({request:new Request(u,o),env});asked.push(u);auth.push(o.headers?.Authorization);
    if(u.includes('/kim/collection'))return new Response(JSON.stringify({pagination:{pages:1},releases:[item(40,'Kim Band','Kim Record',1)]}));if(u.includes('/kim/wants'))return new Response(JSON.stringify({pagination:{pages:1},wants:[]}));
    if(u.includes('/rob/collection'))return new Response('{}',{status:403});return new Response('{}',{status:404})};
  const r=await(await helper.daily(new Request('https://h.test/api/daily'),KEY,'production',O,DK)).json();
  ck('a run saves public collections and clears private ones',r.saved===1&&r.private===1,r);
  ck('only Discogs\' signed-out pages are read',asked.every(u=>u.startsWith('https://api.discogs.com/users/')&&!/oauth|token/.test(u)),asked);
  ck('Discogs is read with the daily check\'s own app keys',auth.every(a=>a==='Discogs key=ck, secret=cs'),auth);
  ck('the friend\'s day lands in the database',JSON.parse((await env.DB.prepare('SELECT days FROM pastdays WHERE name=?').bind('kim').first()).days)[0].ps[0].title==='Kim Record');
  const again=await(await helper.daily(new Request('https://h.test/api/daily'),KEY,'production',O,DK)).json();ck('calling it again the same day does nothing',again.again===true,again);
  ck('production has no dry look',(await helper.daily(new Request('https://h.test/api/daily?dry=kim'),KEY,'production',O,DK).then(r=>r.json())).dry!==true);ck('no app keys, no run',(await helper.daily(new Request('https://h.test/api/daily'),KEY,'production',O,{})).status===503);globalThis.fetch=F}
process.exit(bad?1:0);
