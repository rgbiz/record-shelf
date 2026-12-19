// Everything that talks to Discogs. The app's key and secret, and each person's login, stay on this side.
const API='https://api.discogs.com',UA='GoingGold/2.0 +https://goinggoldvinyl.com';
export const ready=env=>!!(env.DISCOGS_KEY&&env.DISCOGS_SECRET&&env.COOKIE_KEY);
export const say=(d,s=200,h={})=>new Response(JSON.stringify(d),{status:s,headers:{'content-type':'application/json','cache-control':'no-store','x-content-type-options':'nosniff',...h}});
export const no=(code,s=400)=>say({error:code},s);
const enc=new TextEncoder(),b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),un64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const keyOf=async env=>crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',enc.encode(env.COOKIE_KEY)),'AES-GCM',false,['encrypt','decrypt']);
// Cookies are encrypted and signed in one step, tied to their own name, and carry their own expiry.
export async function seal(env,name,data,secs){const iv=crypto.getRandomValues(new Uint8Array(12)),x=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(name)},await keyOf(env),enc.encode(JSON.stringify({...data,exp:Date.now()+secs*1e3})));return`${name}=${b64(iv)}.${b64(x)}; Path=/; Max-Age=${secs}; HttpOnly; Secure; SameSite=Lax`}
export async function open(env,req,name){const m=(req.headers.get('cookie')||'').split(/;\s*/).find(c=>c.startsWith(name+'='));if(!m)return null;try{const[iv,x]=m.slice(name.length+1).split('.').map(un64),d=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:enc.encode(name)},await keyOf(env),x)));return d.exp>Date.now()?d:null}catch{return null}}
export const drop=name=>`${name}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;
export const IN='__Host-gg',TRY='__Host-gg-try',DAYS90=90*86400;
export class Oops extends Error{constructor(code,status){super(code);this.code=code;this.status=status}}
export async function call(env,path){const r=await fetch((env.DISCOGS_API||API)+path,{headers:{'User-Agent':UA,Authorization:`Discogs key=${env.DISCOGS_KEY}, secret=${env.DISCOGS_SECRET}`}});
  if(r.ok)return r;const why=`${r.status} ${(await r.text().catch(()=>'')).replace(/\s+/g,' ').slice(0,120)} left=${r.headers.get('x-discogs-ratelimit-remaining')??'?'}`,o=c=>Object.assign(new Oops(...c),{why});
  if(r.status===429)throw o(['busy',429]);if(r.status===401||r.status===403)throw o(['private',403]);if(r.status===404)throw o(['none',404]);throw o(['discogs',502])}
// Signs one exact request (HMAC-SHA1), so the visitor's own browser can send it. Discogs counts requests by internet address, and
// Cloudflare's addresses are shared and usually used up. The secrets go into the signature and can't be read back out of it.
const pe=x=>encodeURIComponent(x).replace(/[!'()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase());
export async function sign(env,method,path,me,extra={},inAddress){const url=new URL((env.DISCOGS_API||API)+path),o={oauth_consumer_key:env.DISCOGS_KEY,oauth_nonce:crypto.randomUUID(),oauth_signature_method:'HMAC-SHA1',oauth_timestamp:String(Math.floor(Date.now()/1e3)),oauth_version:'1.0',...me?.t&&{oauth_token:me.t},...extra};
  const ps=[...url.searchParams,...Object.entries(o)].map(([k,v])=>[pe(k),pe(v)]).sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:a[1]<b[1]?-1:1).map(x=>x.join('=')).join('&'),base=[method,pe(url.origin+url.pathname),pe(ps)].join('&');
  const key=await crypto.subtle.importKey('raw',enc.encode(pe(env.DISCOGS_SECRET)+'&'+pe(me?.s||'')),{name:'HMAC',hash:'SHA-1'},false,['sign']),sig=btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign('HMAC',key,enc.encode(base)))));
  if(inAddress){for(const[k,v]of Object.entries({...o,oauth_signature:sig}))url.searchParams.set(k,v);return{method,url:url.href}}
  return{method,url:url.href,auth:'OAuth '+Object.entries({...o,oauth_signature:sig}).map(([k,v])=>`${k}="${pe(v)}"`).join(', ')}}
// Who a Discogs login really belongs to, asked by this server itself. The name a browser reports can't be trusted, so sign-in uses this one.
// It's one request per sign-in. Discogs is often busy for Cloudflare's shared addresses, and the next try usually leaves from another one,
// so a busy answer gets a few short retries before the visitor is told to try again.
export async function whoIs(env,me,tries=5){for(let n=0;n<tries;n++){if(n)await new Promise(f=>setTimeout(f,400*n));let r;
    try{const s=await sign(env,'GET','/oauth/identity',me);r=await fetch(s.url,{headers:{'User-Agent':UA,Authorization:s.auth}})}catch{continue}
    if(r.ok){const u=(await r.json().catch(()=>null))?.username;if(typeof u==='string'&&/^[\w.-]{1,40}$/.test(u))return u;throw new Oops('failed',401)}
    if(r.status===401||r.status===403)throw new Oops('failed',401);if(r.status!==429&&r.status<500)throw new Oops('failed',401)}
  throw new Oops('busy',503)}
// The sign-in helper (helper/identity.js on Deno Deploy) asks Discogs for us, because Discogs won't answer Cloudflare's shared addresses.
// It's on once IDENTITY_URL and IDENTITY_KEY are set here; until then sign-in works as before. The request and the answer are both
// sealed with IDENTITY_KEY, and the answer is tied to this exact request, so nobody can fake one or replay an old one.
export const helperOn=env=>!!(env.IDENTITY_URL&&/^https:\/\//.test(env.IDENTITY_URL)&&(env.IDENTITY_KEY||'').length>=24);
export const hmac=async(key,text)=>{const k=await crypto.subtle.importKey('raw',enc.encode(key),{name:'HMAC',hash:'SHA-256'},false,['sign']);return[...new Uint8Array(await crypto.subtle.sign('HMAC',k,enc.encode(text)))].map(x=>x.toString(16).padStart(2,'0')).join('')};
export async function whoViaHelper(env,me){const s=await sign(env,'GET','/oauth/identity',me),body=JSON.stringify({url:s.url,auth:s.auth,ts:Date.now()}),sig=await hmac(env.IDENTITY_KEY,body);
  let r,text;try{r=await Promise.race([fetch(env.IDENTITY_URL.replace(/\/$/,'')+'/identity',{method:'POST',headers:{'content-type':'application/json','x-gg-sig':sig},body}),new Promise((_,no)=>setTimeout(()=>no(Error('slow')),9000))]);text=await r.text()}catch{throw new Oops('busy',503)}
  if(!r.ok||r.headers.get('x-gg-sig')!==await hmac(env.IDENTITY_KEY,sig+'\n'+text))throw new Oops('busy',503);
  let a;try{a=JSON.parse(text)}catch{throw new Oops('busy',503)}
  if(a.status===200){let u;try{u=JSON.parse(a.body)?.username}catch{}if(typeof u==='string'&&/^[\w.-]{1,40}$/.test(u))return u;throw new Oops('failed',401)}
  if(a.status===401||a.status===403)throw new Oops('failed',401);throw new Oops('busy',503)}
