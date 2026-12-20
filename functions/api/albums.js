// Search, Spotify first: albums and EPs from Spotify's own catalog, so whatever you tap is sure to play.
// Records Spotify doesn't have still come back from Discogs, marked as not streaming, because they can still be collected.
// Both are asked with the site's own keys. Nobody signs in. Answers are kept at the edge for a day so a busy minute doesn't cost twice.
import {ask,plain} from '../../lib/spotify.js';
import {call,ready} from '../../lib/discogs.js';
const say=(d,s=200,age=0)=>new Response(JSON.stringify(d),{status:s,headers:{'content-type':'application/json','cache-control':age?`public, max-age=600, s-maxage=${age}`:'no-store','x-content-type-options':'nosniff'}});
const yr=s=>+String(s||'').slice(0,4)||null;
export async function onRequestGet({request:q,env,waitUntil}){const u=new URL(q.url),from=q.headers.get('sec-fetch-site');if(from&&from!=='same-origin')return say({error:'origin'},403);
  // One album by its Spotify ID, for a pasted Spotify link. Kept a day like any search.
  const sid=u.searchParams.get('spotify');if(sid!==null){if(!/^[A-Za-z0-9]{22}$/.test(sid))return say({error:'id'},400);if(!env.SPOTIFY_SECRET)return say({error:'nokey'},503);
    try{const x=await ask(env,'/albums/'+sid);return say({albums:[{spotify:x.id,title:x.name,artist:(x.artists||[]).map(n=>n.name).join(', '),year:yr(x.release_date),cover:x.images?.[0]?.url||'',ep:x.album_type==='single',n:x.total_tracks}],off:[]},200,86400)}catch(e){console.error(e.message);return say({error:e.status===404||/404/.test(e.message)?'none':'busy'},503)}}
  const raw=(u.searchParams.get('q')||'').replace(/\s+/g,' ').trim().slice(0,120);if(raw.length<2)return say({error:'short'},400);
  // A copy of the site without the keys (a test link, say) answers "nokey", so the page can search Apple instead of showing nothing.
  if(!env.SPOTIFY_SECRET&&!ready(env))return say({error:'nokey'},503);
  const key=new Request('https://cache.local/albums2?q='+encodeURIComponent(raw.toLowerCase())),box=caches.default;try{const hit=await box.match(key);if(hit)return hit}catch{}
  const out={albums:[],off:[]};let busy=false;
  if(env.SPOTIFY_SECRET)try{// Two pages of ten: apps still in Spotify's development mode may ask for at most ten at a time.
    const l=(await Promise.all([0,10].map(o=>ask(env,`/search?type=album&limit=10&offset=${o}&q=`+encodeURIComponent(raw))))).flatMap(d=>d.albums?.items||[]);
    // Albums, compilations and EPs. Spotify files EPs as singles, so a "single" counts only with four songs or more.
    out.albums=l.filter(x=>x&&(x.album_type!=='single'||x.total_tracks>=4)).map(x=>({spotify:x.id,title:x.name,artist:x.artists.map(n=>n.name).join(', '),year:yr(x.release_date),cover:x.images?.[0]?.url||'',ep:x.album_type==='single',n:x.total_tracks}))}catch(e){busy=true;console.error(e.message)}
  if(ready(env))try{const d=await(await call(env,'/database/search?'+new URLSearchParams({type:'master',q:raw,per_page:'15'}))).json(),have=new Set(out.albums.map(a=>plain(a.artist.split(', ')[0])+'|'+plain(a.title)));
    for(const r of d.results||[]){const m=/^(.*?) - (.*)$/.exec(r.title||'');if(!m)continue;const artist=m[1].replace(/\s*\(\d+\)$/,''),title=m[2];if(have.has(plain(artist)+'|'+plain(title))||out.albums.some(a=>plain(a.title)===plain(title)&&plain(a.artist).includes(plain(artist))))continue;
      out.off.push({discogs:r.id,title,artist,year:yr(r.year),cover:r.cover_image&&!/spacer\.gif/.test(r.cover_image)?r.cover_image:''})}out.off=out.off.slice(0,12)}catch(e){console.error(e.message)}
  if(busy&&!out.off.length)return say({error:'busy'},503);if(busy)out.busy=true;
  // An empty answer is never kept, so one bad minute can't hide an artist for a day.
  const keep=!busy&&(out.albums.length||out.off.length),res=say(out,200,keep?86400:0);if(keep)try{waitUntil(box.put(key,res.clone()))}catch{}return res}
