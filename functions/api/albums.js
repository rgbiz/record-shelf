// Search, Spotify first: albums and EPs from Spotify's own catalog, so whatever you tap is sure to play.
// Records Spotify doesn't have still come back from Discogs, marked as not streaming, because they can still be collected.
// Both are asked with the site's own keys. Nobody signs in. Answers are kept at the edge for a day so a busy minute doesn't cost twice.
import {ask,plain} from '../../lib/spotify.js';
import {call,ready} from '../../lib/discogs.js';
const say=(d,s=200,age=0)=>new Response(JSON.stringify(d),{status:s,headers:{'content-type':'application/json','cache-control':age?`public, max-age=${age}`:'no-store','x-content-type-options':'nosniff'}});
const yr=s=>+String(s||'').slice(0,4)||null;
export async function onRequestGet({request:q,env,waitUntil}){const u=new URL(q.url),from=q.headers.get('sec-fetch-site');if(from&&from!=='same-origin')return say({error:'origin'},403);
  const raw=(u.searchParams.get('q')||'').replace(/\s+/g,' ').trim().slice(0,120);if(raw.length<2)return say({error:'short'},400);
  const key=new Request('https://cache.local/albums?q='+encodeURIComponent(raw.toLowerCase())),box=caches.default;try{const hit=await box.match(key);if(hit)return hit}catch{}
  const out={albums:[],off:[]};let busy=false;
  if(env.SPOTIFY_SECRET)try{const l=(await ask(env,'/search?type=album&limit=40&q='+encodeURIComponent(raw))).albums?.items||[];
    // Albums, compilations and EPs. Spotify files EPs as singles, so a "single" counts only with four songs or more.
    out.albums=l.filter(x=>x&&(x.album_type!=='single'||x.total_tracks>=4)).map(x=>({spotify:x.id,title:x.name,artist:x.artists.map(n=>n.name).join(', '),year:yr(x.release_date),cover:x.images?.[0]?.url||'',ep:x.album_type==='single',n:x.total_tracks}))}catch(e){busy=true;console.error(e.message)}
  if(ready(env))try{const d=await(await call(env,'/database/search?'+new URLSearchParams({type:'master',q:raw,per_page:'15'}))).json(),have=new Set(out.albums.map(a=>plain(a.artist.split(', ')[0])+'|'+plain(a.title)));
    for(const r of d.results||[]){const m=/^(.*?) - (.*)$/.exec(r.title||'');if(!m)continue;const artist=m[1].replace(/\s*\(\d+\)$/,''),title=m[2];if(have.has(plain(artist)+'|'+plain(title))||out.albums.some(a=>plain(a.title)===plain(title)&&plain(a.artist).includes(plain(artist))))continue;
      out.off.push({discogs:r.id,title,artist,year:yr(r.year),cover:r.cover_image&&!/spacer\.gif/.test(r.cover_image)?r.cover_image:''})}out.off=out.off.slice(0,12)}catch(e){console.error(e.message)}
  if(busy&&!out.off.length)return say({error:'busy'},503);if(busy)out.busy=true;
  const res=say(out,200,busy?0:86400);if(!busy)try{waitUntil(box.put(key,res.clone()))}catch{}return res}
