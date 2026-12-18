// Security: sign-in takes its name from Discogs, never from the browser, and every page carries the security headers.
// Plain Node, no network: Discogs is a stand-in and the page is index.html from disk.
import fs from'node:fs';const R=new URL('../',import.meta.url).pathname;
const auth=await import('file://'+R+'functions/auth/[step].js'),dg=await import('file://'+R+'lib/discogs.js'),{SECURITY}=await import('file://'+R+'lib/headers.js');
const ub=await import('file://'+R+'functions/unbox.js'),al=await import('file://'+R+'functions/a/[key].js'),pr=await import('file://'+R+'functions/u/[[path]].js');
let bad=0;const ck=(k,v,x='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',k,v?'':JSON.stringify(x))};
const O='https://x.test',ASSETS={fetch:async u=>new Response(fs.readFileSync(R+(new URL(u).pathname==='/'?'index.html':new URL(u).pathname.slice(1))))},env={DISCOGS_KEY:'k',DISCOGS_SECRET:'s',COOKIE_KEY:'test-key',ASSETS};
const F=globalThis.fetch;let answers=[],asked=[];globalThis.fetch=async(u,o)=>{if(!String(u).startsWith('https://api.discogs.com'))return F(u,o);asked.push({u:String(u),auth:o?.headers?.Authorization||''});const a=answers.length>1?answers.shift():answers[0];return typeof a==='number'?new Response('{}',{status:a}):new Response(JSON.stringify(a))};
const tryCookie=async(v='ver')=>(await dg.seal(env,dg.TRY,{t:'reqtok',s:'reqsec',to:'/',v},300)).split(';')[0];
const done=async(body,cookie)=>{const r=await auth.onRequest({request:new Request(O+'/auth/done',{method:'POST',headers:{origin:O,'content-type':'application/json',...cookie&&{cookie}},body:JSON.stringify(body)}),env,params:{step:'done'}});return r};
const nameIn=async r=>{const c=(r.headers.getSetCookie?.()||[r.headers.get('set-cookie')||'']).find(x=>x.startsWith(dg.IN+'='));if(!c)return null;return(await dg.open(env,new Request(O,{headers:{cookie:c.split(';')[0]}}),dg.IN))?.u||null};

// 1. For now the browser's report is used (Discogs often refuses this server); confirming on the server is being redone.
answers=[{username:'rae.digs'}];asked=[];let r=await done({t:'acctok',s:'accsec',u:'rae.digs'},await tryCookie());
ck('sign-in works without asking Discogs from here',r.status===200&&await nameIn(r)==='rae.digs'&&!asked.length,[r.status,asked.length]);
// 2. A page from before the change sends no name: the server asks Discogs, twice at most.
answers=[{username:'rae.digs'}];asked=[];r=await done({t:'acctok',s:'accsec'},await tryCookie());ck('no name sent: the server asks Discogs',r.status===200&&await nameIn(r)==='rae.digs'&&asked.length===1,[r.status,asked.length]);
answers=[429];asked=[];r=await done({t:'acctok',s:'accsec'},await tryCookie());ck('and gives up quickly when Discogs is busy',r.status===503&&asked.length===2&&!await nameIn(r),[r.status,asked.length]);
answers=[401];r=await done({t:'fake',s:'fake'},await tryCookie());ck('a fake login is refused',r.status===401&&!await nameIn(r),r.status);
// 5. A strange name from Discogs is refused too.
answers=[{username:'<b>x</b>'}];r=await done({t:'acctok',s:'accsec',u:'<b>x</b>'},await tryCookie());ck('an odd name is refused',r.status===401&&!await nameIn(r),r.status);
// 6. Without a sign-in that just came back from Discogs, nothing happens and Discogs isn't asked.
answers=[{username:'rae.digs'}];asked=[];r=await done({t:'acctok',s:'accsec',u:'hellobiz'});ck('no fresh sign-in, no login',r.status===401&&!asked.length&&!await nameIn(r),r.status);
r=await done({t:'acctok',s:'accsec',u:'hellobiz'},(await dg.seal(env,dg.TRY,{t:'reqtok',s:'reqsec',to:'/'},300)).split(';')[0]);ck('a sign-in Discogs never said yes to, no login',r.status===401&&!await nameIn(r),r.status);
// 7. Another site can't sign someone in.
r=await auth.onRequest({request:new Request(O+'/auth/done',{method:'POST',headers:{origin:'https://evil.example',cookie:await tryCookie()},body:'{}'}),env,params:{step:'done'}});ck('other sites are turned away',r.status===403,r.status);

// Headers: static files (_headers) and the pages functions build carry the same list.
const has=(r,where)=>{const miss=Object.entries(SECURITY).filter(([k,v])=>r.headers.get(k)!==v).map(([k])=>k);ck(where+': security headers',!miss.length,miss)};
has(await ub.onRequestGet({request:new Request(O+'/unbox'),env}),'/unbox');
has(await al.onRequestGet({params:{key:'radiohead-ok-computer'},request:new Request(O+'/a/radiohead-ok-computer'),env}),'/a/ album link');
has(await pr.onRequestGet({params:{path:['rae.digs']},request:new Request(O+'/u/rae.digs'),env}),'/u/ profile (no database)');
has(await pr.onRequestGet({params:{path:['bad name!']},request:new Request(O+'/u/bad%20name!'),env}),'/u/ odd name');
const st=fs.readFileSync(R+'_headers','utf8');ck('_headers covers every static file',/^\/\*$/m.test(st));
const csp=SECURITY['content-security-policy'];ck('no framing, no plugins',/frame-ancestors 'none'/.test(csp)&&/object-src 'none'/.test(csp)&&SECURITY['x-frame-options']==='DENY');
ck('Spotify player still allowed to autoplay and play protected audio',!/autoplay|encrypted-media/.test(SECURITY['permissions-policy']));
ck('deploys copy _headers',fs.readFileSync(R+'.github/workflows/site.yml','utf8').split('\n').filter(l=>/cp -r index\.html/.test(l)).every(l=>/_headers/.test(l)));

// The smaller fixes. A shared in-memory database, like the party tests use.
const {DatabaseSync}=await import('node:sqlite');const raw=new DatabaseSync(':memory:');raw.exec(fs.readFileSync(R+'schema.sql','utf8'));
const sq=(q,a=[])=>({bind:(...b)=>sq(q,b),first:async()=>raw.prepare(q).get(...a)??null,all:async()=>({results:raw.prepare(q).all(...a)}),run:async()=>({meta:{changes:Number(raw.prepare(q).run(...a).changes)}})}),DB={prepare:q=>sq(q),batch:async l=>{for(const x of l)await x.run()}};
const E2={...env,DB},who=async u=>(await dg.seal(E2,dg.IN,{t:'t',s:'s',u},3600)).split(';')[0];
// Covers can't carry quotes or brackets into a page's styles.
const digi=await import('file://'+R+'functions/api/digital.js'),BAD="https://i.scdn.co/a');background-image:url(https://evil.example/p.png);x:url('";
await digi.onRequest({request:new Request(O+'/api/digital',{method:'PUT',headers:{origin:O,cookie:await who('mal')},body:JSON.stringify({crates:[{id:'x',artist:'a',title:'b',cover:BAD},{id:'y',artist:'a',title:'b',cover:'https://i.scdn.co/image/ab67616d0000b273'}]})}),env:E2});
const kept=JSON.parse(raw.prepare("SELECT data FROM digital WHERE name='mal'").get().data).crates;ck('a cover that breaks out of url() is dropped',kept[0].cover===''&&kept[1].cover==='https://i.scdn.co/image/ab67616d0000b273',kept);
const CO=new RegExp(/const COVER_OK=\/(.*)\/;/.exec(fs.readFileSync(R+'js/core/page-kit.js','utf8'))[1]);ck('the page only puts plain covers in url() too',!CO.test(BAD)&&CO.test('https://i.discogs.com/abc/rs:fit/g:sm/q:90/h:600/w:600/czM6.jpeg'));
// Grail owner counts: close numbers replace, a wild one waits for a second person.
const dz=await import('file://'+R+'functions/api/discogs/[[path]].js'),k0=JSON.parse(fs.readFileSync(R+'data/platinum.json','utf8')).map(x=>x.artist+'|'+x.title)[0];
const own=async(n,u)=>(await dz.onRequest({request:new Request(O+'/api/discogs/owners',{method:'POST',headers:{origin:O,cookie:await who(u)},body:JSON.stringify({key:k0,n})}),env:E2})).json(),now=async()=>(await(await dz.onRequest({request:new Request(O+'/api/discogs/owners'),env:E2})).json()).owners[k0]?.n;
await own(120,'ana');ck('first count is kept',await now()===120);
let x=await own(9999999,'mal');ck('silly numbers refused outright',x.error==='name'&&await now()===120,x);
x=await own(150000,'mal');ck('a wild jump is held back',x.held&&await now()===120,x);await own(150000,'mal');ck('the same person again changes nothing',await now()===120);
raw.prepare("DELETE FROM tubes WHERE album LIKE 'ownp|%'").run();raw.prepare("UPDATE tubes SET vids='90000' WHERE album LIKE 'own|%'").run();
await own(125,'ana');ck('one real count can\'t fix a wrong one alone',await now()===90000);await own(128,'bo');ck('two people who agree put it right',await now()===128);
raw.prepare("UPDATE tubes SET at=0 WHERE album LIKE 'own|%'").run();await own(131,'cy');ck('a close count replaces it',await now()===131);

// The sign-in helper (helper/identity.js): once it's switched on, Discogs' own answer decides who signs in.
const hp=await import('file://'+R+'helper/identity.js'),HK='k'.repeat(32),HE={...env,IDENTITY_URL:'https://gg-helper.example',IDENTITY_KEY:HK};
let helperKey=HK,tamper=null;const F2=globalThis.fetch;globalThis.fetch=async(u,o)=>{if(String(u).startsWith('https://gg-helper.example')){const r=await hp.handle(new Request(String(u),o),helperKey);if(!tamper)return r;return new Response(tamper(await r.text()),{status:r.status,headers:r.headers})}return F2(u,o)};
const hdone=async(body,cookie)=>auth.onRequest({request:new Request(O+'/auth/done',{method:'POST',headers:{origin:O,'content-type':'application/json',...cookie&&{cookie}},body:JSON.stringify(body)}),env:HE,params:{step:'done'}});
answers=[{username:'rae.digs'}];asked=[];r=await hdone({t:'acctok',s:'accsec',u:'rae.digs'},await tryCookie());ck('helper: a real sign-in works',r.status===200&&await nameIn(r)==='rae.digs'&&asked.length===1&&/oauth_token="acctok"/.test(asked[0].auth),[r.status,asked.length]);
answers=[{username:'rae.digs'}];r=await hdone({t:'acctok',s:'accsec',u:'hellobiz'},await tryCookie());ck('helper: claiming someone else is refused',r.status===401&&!await nameIn(r),r.status);
answers=[{username:'rae.digs'}];r=await hdone({t:'acctok',s:'accsec'},await tryCookie());ck('helper: no name sent, Discogs\' name is used',r.status===200&&await nameIn(r)==='rae.digs',r.status);
answers=[401];r=await hdone({t:'fake',s:'fake',u:'hellobiz'},await tryCookie());ck('helper: a made-up login is refused',r.status===401&&!await nameIn(r),r.status);
answers=[429];asked=[];r=await hdone({t:'acctok',s:'accsec',u:'rae.digs'},await tryCookie());ck('helper: Discogs busy means try again, nobody signed in',r.status===503&&(await r.json()).error==='busy'&&asked.length===3&&!await nameIn(r),[r.status,asked.length]);
helperKey='x'.repeat(32);answers=[{username:'rae.digs'}];r=await hdone({t:'acctok',s:'accsec',u:'rae.digs'},await tryCookie());ck('helper: a helper without the right password can\'t vouch',r.status===503&&!await nameIn(r),r.status);helperKey=HK;
tamper=t=>t.replace('rae.digs','hellobiz');answers=[{username:'rae.digs'}];r=await hdone({t:'acctok',s:'accsec'},await tryCookie());ck('helper: a changed answer is refused',r.status===503&&!await nameIn(r),r.status);tamper=null;
// The helper itself only does the one job.
const call=async(body,sig)=>hp.handle(new Request('https://h/identity',{method:'POST',headers:{'x-gg-sig':sig??await hp.seal(HK,body)},body}),HK);
const okReq={url:'https://api.discogs.com/oauth/identity',auth:'OAuth oauth_consumer_key="k", oauth_token="t", oauth_signature="abc%3D"',ts:Date.now()};
ck('helper refuses requests without the password',(await call(JSON.stringify(okReq),'0'.repeat(64))).status===403);
ck('helper refuses any other address',(await call(JSON.stringify({...okReq,url:'https://api.discogs.com/users/hellobiz'}))).status===400);
ck('helper refuses old requests',(await call(JSON.stringify({...okReq,ts:Date.now()-6e5}))).status===400);
ck('helper is off without a long password',(await hp.handle(new Request('https://h/identity',{method:'POST',body:'{}'}),'short')).status===503);
answers=[401];ck('helper check page says Discogs answered',/Discogs answered \(401/.test(await(await hp.handle(new Request('https://h/check'),'')).text()));
answers=[429];ck('helper check page says when Discogs is busy',/busy \(429\)/.test(await(await hp.handle(new Request('https://h/check'),'')).text()));
// The Vercel files call the same helper.
process.env.IDENTITY_KEY=HK;const vi=await import('file://'+R+'helper/api/identity.js'),vc=await import('file://'+R+'helper/api/check.js');
answers=[{username:'rae.digs'}];{const body=JSON.stringify(okReq.ts?{...okReq,ts:Date.now()}:okReq),r2=await vi.POST(new Request('https://x.vercel.app/api/identity',{method:'POST',headers:{'x-gg-sig':await hp.seal(HK,body)},body}));ck('vercel: /api/identity answers',r2.status===200&&JSON.parse(await r2.text()).status===200,r2.status)}
answers=[401];ck('vercel: /api/check answers',/Discogs answered \(401/.test(await(await vc.GET(new Request('https://x.vercel.app/api/check'))).text()));
globalThis.fetch=F2;
globalThis.fetch=F;process.exit(bad?1:0)
