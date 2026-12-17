// A public Spotify playlist, read once with the site's own key: which albums its songs come from, and the genres Spotify gives their artists.
// Nobody signs in to Spotify. Nothing is kept: the link is read, the albums go back to the page, and that's it.
// Spotify's own made-for-you playlists (Wrapped, Discover Weekly) can't be read with a site key, so those come back as "theirs".
import {ask} from '../../lib/spotify.js';
const say=(d,s=200)=>new Response(JSON.stringify(d),{status:s,headers:{'content-type':'application/json','cache-control':'no-store','x-content-type-options':'nosniff'}});
const PAGES=3;
export async function onRequestGet({request:q,env}){const u=new URL(q.url),from=q.headers.get('sec-fetch-site');if(from&&from!=='same-origin')return say({error:'origin'},403);
  const id=(/playlist[/:]([A-Za-z0-9]{22})/.exec(u.searchParams.get('u')||'')||/^([A-Za-z0-9]{22})$/.exec(u.searchParams.get('u')||''))?.[1];if(!id)return say({error:'link'},400);if(!env.SPOTIFY_SECRET)return say({error:'nokey'},503);
  let name='',items=[];
  try{const p=await ask(env,`/playlists/${id}?fields=name`);name=p.name||'';
    for(let i=0;i<PAGES;i++){const d=await ask(env,`/playlists/${id}/tracks?limit=100&offset=${i*100}&fields=next,items(track(album(id,name,album_type,release_date,images,artists(id,name))))`);items.push(...(d.items||[]));if(!d.next)break}}
  catch(e){return say({error:/ 40[34]$/.test(e.message)?'theirs':'busy'},/ 40[34]$/.test(e.message)?404:502)}
  const seen=new Map();for(const t of items){const a=t?.track?.album;if(!a?.id||a.album_type==='single'||seen.has(a.id))continue;seen.set(a.id,{spotify:a.id,title:a.name,artist:(a.artists||[]).map(x=>x.name).join(' & '),aid:a.artists?.[0]?.id||'',year:+String(a.release_date||'').slice(0,4)||null,cover:a.images?.[0]?.url||''})}
  const albums=[...seen.values()].slice(0,150),ids=[...new Set(albums.map(a=>a.aid).filter(Boolean))].slice(0,100),genres=new Map();
  for(let i=0;i<ids.length;i+=50)try{for(const x of(await ask(env,'/artists?ids='+ids.slice(i,i+50).join(','))).artists||[])if(x)genres.set(x.id,x.genres||[])}catch{break}
  return say({name,albums:albums.map(({aid,...a})=>({...a,genres:genres.get(aid)||[]}))})}
