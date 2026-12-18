// /search?q=<words>: artist names on album pages link here, so a shared artist link gets its own card:
// the artist's name and their Spotify picture (or one of their album covers from Apple), only when the name matches exactly.
// Anything else searched keeps the site's own picture with its own words. Never more than a few seconds.
import {pageCard,plainPage} from '../lib/page-card.js';
import {ask,plain} from '../lib/spotify.js';
const soon=(p,ms=3000)=>Promise.race([p,new Promise(ok=>setTimeout(()=>ok(null),ms))]),SP=/^https:\/\/i\.scdn\.co\/image\/\w{20,80}$/,AP=/^https:\/\/[\w-]+\.mzstatic\.com\//;
export async function artistOf(env,q){const want=plain(q);if(!want)return null;
  if(env.SPOTIFY_SECRET)try{const d=await soon(ask(env,`/search?type=artist&limit=5&q=${encodeURIComponent(q)}`));const a=(d?.artists?.items||[]).find(x=>plain(x.name)===want);
    if(a){const img=(a.images||[]).find(i=>SP.test(i.url||''));return{name:a.name,img:img?.url||''}}}catch(e){console.log('search card '+q+': '+e.message)}
  try{const r=await soon(fetch(`${env.APPLE_API||'https://itunes.apple.com'}/search?country=US&entity=album&limit=10&term=${encodeURIComponent(q)}`,{cf:{cacheEverything:true,cacheTtlByStatus:{'200-299':604800,'300-599':0}}}));
    const m=r&&((await r.json()).results||[]).find(x=>plain(x.artistName||'')===want&&AP.test(x.artworkUrl100||''));if(m)return{name:m.artistName,img:m.artworkUrl100.replace('100x100','600x600')}}catch(e){console.log('search card '+q+': '+e.message)}
  return null}
export async function onRequestGet({request,env}){const u=new URL(request.url),q=(u.searchParams.get('q')||'').trim().slice(0,80);if(!q)return plainPage(env,u);
  const a=await soon(artistOf(env,q),4500),path='/search?q='+encodeURIComponent(q);
  if(a)return pageCard(env,u,{path,title:`Records by ${a.name} | Going Gold Vinyl`,desc:`Play ${a.name}'s albums, put one on the turntable, and add the records you own to your crate.`,...a.img&&{img:a.img,alt:a.name,small:true}});
  return pageCard(env,u,{path,title:`${q} | Going Gold Vinyl`,desc:`Albums for \u201c${q}\u201d on Going Gold Vinyl: play them and add the records you own to your crate.`})}
