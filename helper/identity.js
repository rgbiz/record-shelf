// Going Gold Vinyl's sign-in helper. It runs on Vercel (free Hobby plan), outside Cloudflare, and does one thing: when someone signs in,
// it asks Discogs whose login it is. Discogs limits requests per internet address, and Cloudflare's shared addresses are
// nearly always used up, so the site can't ask Discogs itself. The site signs the Discogs request (the Discogs keys never
// leave Cloudflare); this helper only passes that one request on and hands back Discogs' answer, sealed so the site knows
// it came from here and answers that exact request.
//
// Setup: one environment variable, IDENTITY_KEY, the same long random password the site has. No packages.
// Vercel serves it from helper/api/ as /api/identity and /api/check (see helper/README.md). Any host that runs a
// standard fetch handler works too.
// GET /check asks Discogs with a made-up login, to show whether Discogs answers this host at all (it should say 401).
const DISCOGS='https://api.discogs.com/oauth/identity',UA='GoingGoldHelper/1.0 +https://goinggoldvinyl.com',enc=new TextEncoder();
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
export async function seal(key,text){const k=await crypto.subtle.importKey('raw',enc.encode(key),{name:'HMAC',hash:'SHA-256'},false,['sign']);return hex(await crypto.subtle.sign('HMAC',k,enc.encode(text)))}
const same=(a,b)=>{if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0};
const plain=(s,status=200)=>new Response(s,{status,headers:{'content-type':'text/plain; charset=utf-8','cache-control':'no-store'}});
// Discogs is asked up to three times when it says it's busy.
async function ask(auth){let r=null;for(let n=0;n<3;n++){if(n)await new Promise(f=>setTimeout(f,500*n));try{r=await fetch(DISCOGS,{headers:{'User-Agent':UA,Authorization:auth}})}catch{r=null;continue}if(r.status!==429&&r.status<500)break}return r}
export async function handle(req,key){const u=new URL(req.url);
  if(req.method==='GET'&&/\/check\/?$/.test(u.pathname)){const r=await ask('OAuth oauth_consumer_key="check", oauth_token="check", oauth_signature_method="PLAINTEXT", oauth_signature="x%26y", oauth_timestamp="1", oauth_nonce="1", oauth_version="1.0"');
    if(!r)return plain("Couldn't reach Discogs from here.",502);
    return plain(r.status===401||r.status===403?`Discogs answered (${r.status}, as expected for a made-up login). The helper can reach Discogs.`:r.status===429?'Discogs says this host is busy (429). It may not work from here.':`Discogs answered ${r.status}.`)}
  if(req.method!=='POST'||!/\/identity\/?$/.test(u.pathname))return plain('Not here.',404);
  if(!key||key.length<24)return plain('Helper not set up: IDENTITY_KEY is missing or too short.',503);
  const body=await req.text(),sig=req.headers.get('x-gg-sig')||'';if(body.length>4000||!same(await seal(key,body),sig))return plain('No.',403);
  let b;try{b=JSON.parse(body)}catch{return plain('No.',400)}
  // Only Discogs' "who is this" address, only a fresh request (two minutes), only a signed OAuth header.
  if(b?.url!==DISCOGS||typeof b.auth!=='string'||!/^OAuth [\w%=",. -]{20,1500}$/.test(b.auth)||Math.abs(Date.now()-Number(b.ts))>12e4)return plain('No.',400);
  const r=await ask(b.auth),out=JSON.stringify({status:r?r.status:502,body:r?(await r.text()).slice(0,4000):''});
  return new Response(out,{headers:{'content-type':'application/json','cache-control':'no-store','x-gg-sig':await seal(key,sig+'\n'+out)}})}
if(globalThis.Deno?.serve)Deno.serve(req=>handle(req,Deno.env.get('IDENTITY_KEY')||''));
