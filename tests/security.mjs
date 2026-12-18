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

// 1. The browser claims to be someone else: the server asks Discogs and uses Discogs' answer.
answers=[{username:'rae.digs'}];asked=[];let r=await done({t:'acctok',s:'accsec',u:'hellobiz'},await tryCookie());
ck('sign-in works',r.status===200,r.status);ck('the name comes from Discogs, not the browser',await nameIn(r)==='rae.digs',await nameIn(r));
ck('asks Discogs who this is, with the login just traded',asked.length===1&&/\/oauth\/identity$/.test(asked[0].u.split('?')[0])&&/oauth_token="acctok"/.test(asked[0].auth),asked);
// 2. Discogs busy for a moment: retried, then fine.
answers=[429,429,{username:'rae.digs'}];asked=[];r=await done({t:'acctok',s:'accsec'},await tryCookie());ck('busy Discogs is retried',r.status===200&&asked.length===3&&await nameIn(r)==='rae.digs',[r.status,asked.length]);
// 3. Discogs busy the whole time: "busy", and no login.
answers=[429];asked=[];r=await done({t:'acctok',s:'accsec',u:'hellobiz'},await tryCookie());ck('still busy says busy, signs nobody in',r.status===503&&(await r.json()).error==='busy'&&!await nameIn(r),r.status);
// 4. A made-up login: Discogs says no, so no login.
answers=[401];asked=[];r=await done({t:'fake',s:'fake',u:'hellobiz'},await tryCookie());ck('a fake login is refused',r.status===401&&!await nameIn(r)&&asked.length===1,[r.status,asked.length]);
// 5. A strange name from Discogs is refused too.
answers=[{username:'<b>x</b>'}];r=await done({t:'acctok',s:'accsec'},await tryCookie());ck('an odd name is refused',r.status===401&&!await nameIn(r),r.status);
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
globalThis.fetch=F;process.exit(bad?1:0)
