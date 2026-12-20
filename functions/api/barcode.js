// A record's barcode looked up on Discogs, for shopping mode when nobody is signed in (Rob, Dec 19: scanning shouldn't need a sign-in).
// Signed in, the visitor's own browser asks Discogs with its own allowance (the 'barcode' request in api/discogs). Signed out, this server
// asks with the site's key. Barcodes never change, so a found record is kept at the edge for 30 days and a miss for a day.
// GET ?code=digits. Answers {results:[{id,master_id,title,year,country,label,format,cover_image}]}, only the fields the page uses.
import {call,ready} from '../../lib/discogs.js';
const say=(d,s=200,age=0)=>new Response(JSON.stringify(d),{status:s,headers:{'content-type':'application/json','cache-control':age?`public, max-age=3600, s-maxage=${age}`:'no-store','x-content-type-options':'nosniff'}});
const slim=r=>({id:r.id,master_id:r.master_id||0,title:String(r.title||''),year:String(r.year||''),country:r.country||'',label:(r.label||[]).slice(0,2),format:(r.format||[]).slice(0,6),cover_image:r.cover_image||''});
export async function onRequestGet({request:q,env,waitUntil}){const u=new URL(q.url),from=q.headers.get('sec-fetch-site');if(from&&from!=='same-origin')return say({error:'origin'},403);
  const code=(u.searchParams.get('code')||'').replace(/\D/g,'');if(!/^\d{8,14}$/.test(code))return say({error:'code'},400);
  if(!ready(env))return say({error:'nokey'},503);
  const key=new Request('https://cache.local/barcode?c='+code),box=caches.default;try{const hit=await box.match(key);if(hit)return hit}catch{}
  // A UPC can read with an extra 0 in front (as EAN-13), or without it. Discogs keeps it as printed, so both are tried.
  const tries=[code,...code.length===13&&code[0]==='0'?[code.slice(1)]:code.length===12?['0'+code]:[]];let results=[];
  try{for(const c of tries){const d=await(await call(env,'/database/search?'+new URLSearchParams({type:'release',barcode:c,per_page:'15'}))).json();results=(d.results||[]).map(slim);if(results.length)break}}
  catch(e){console.error('barcode '+code+': '+(e.why||e.message));return say({error:e.code==='busy'?'busy':'discogs'},503)}
  const res=say({results},200,results.length?30*86400:86400);try{waitUntil(box.put(key,res.clone()))}catch{}return res}
