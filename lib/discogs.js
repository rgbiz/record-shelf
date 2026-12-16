// Everything that talks to Discogs. The app's key and secret, and each person's login, stay on this side.
const API='https://api.discogs.com',UA='GoingGold/2.0 +https://goinggoldrecords.pages.dev';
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
export const oauth=(env,extra={},secret='')=>'OAuth '+Object.entries({oauth_consumer_key:env.DISCOGS_KEY,oauth_nonce:crypto.randomUUID(),oauth_signature:env.DISCOGS_SECRET+'&'+secret,oauth_signature_method:'PLAINTEXT',oauth_timestamp:Math.floor(Date.now()/1e3),...extra}).map(([k,v])=>`${k}="${encodeURIComponent(v)}"`).join(', ');
export class Oops extends Error{constructor(code,status){super(code);this.code=code;this.status=status}}
export async function call(env,path,{me,method='GET',auth,form}={}){const r=await fetch((env.DISCOGS_API||API)+path,{method,headers:{'User-Agent':UA,Authorization:auth||(me?oauth(env,{oauth_token:me.t},me.s):`Discogs key=${env.DISCOGS_KEY}, secret=${env.DISCOGS_SECRET}`),...form&&{'Content-Type':'application/x-www-form-urlencoded'}}});
  if(r.status===429)throw new Oops('busy',429);if(r.status===401)throw new Oops(me?'login':'private',me?401:403);if(r.status===403)throw new Oops('private',403);if(r.status===404)throw new Oops('none',404);if(!r.ok)throw new Oops('discogs',502);return r}
const artist=a=>(a||[]).map(x=>(x.anv||x.name).replace(/\s\(\d+\)$/,'').replace(/^(.*), The$/,'The $1')+(x.join?(x.join===','?', ':` ${x.join} `):'')).join('').trim();
// Only what the shelf needs. Private notes, ratings and prices are never passed on.
export const row=b=>({id:b.id,master:b.master_id||0,artist:artist(b.artists),title:b.title,year:b.year||null,format:(b.formats||[]).map(f=>f.text).filter(Boolean).join(', '),styles:[...(b.styles||[]),...(b.genres||[])],label:(b.labels?.[0]?.name||'').replace(/\s\(\d+\)$/,''),cat:(b.labels?.[0]?.catno||'').replace(/^none$/i,''),art:[b.cover_image,b.images?.[0]?.uri].find(x=>/^https:\/\/i\.discogs\.com\//.test(x||''))||''});
export const vinyl=b=>(b.formats||[]).some(f=>f.name==='Vinyl');
