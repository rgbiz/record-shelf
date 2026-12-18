// A public Spotify playlist, read once with the site's own key: which albums its songs come from, and the genres Spotify gives their artists.
// Nobody signs in to Spotify. Nothing is kept: the link is read, the albums go back to the page, and that's it.
// Spotify's own made-for-you playlists (Wrapped, Discover Weekly) can't be read with a site key, so those come back as "theirs".
// Anything else that fails says why: private (Spotify can't find it), locked (Spotify won't let a site key read it), or busy.
import {ask} from '../../lib/spotify.js';
const say=(d,s=200)=>new Response(JSON.stringify(d),{status:s,headers:{'content-type':'application/json','cache-control':'no-store','x-content-type-options':'nosniff'}});
const PAGES=3;
export async function onRequestGet({request:q,env}){const u=new URL(q.url),from=q.headers.get('sec-fetch-site');if(from&&!['same-origin','none'].includes(from))return say({error:'origin'},403);
  const id=(/playlist[/:]([A-Za-z0-9]{22})/.exec(u.searchParams.get('u')||'')||/^([A-Za-z0-9]{22})$/.exec(u.searchParams.get('u')||''))?.[1];if(!id)return say({error:'link'},400);if(!env.SPOTIFY_SECRET)return say({error:'nokey'},503);
  // Spotify's own playlists have ids starting 37i9dQZ, or are owned by the "spotify" account. Only those are "theirs".
  const code=e=>+(/ (\d{3})$/.exec(e.message)||[])[1]||0;let name='',owner='',items=[],step='meta';
  try{const p=await ask(env,`/playlists/${id}?fields=name,public,owner(id)`);name=p.name||'';owner=p.owner?.id||'';
    const F='&fields=next,items(track(album(id,name,album_type,release_date,images,artists(id,name))),item(album(id,name,album_type,release_date,images,artists(id,name))))';
    step='tracks';let path=`/playlists/${id}/tracks`;
    for(let i=0;i<PAGES;i++){let d;try{d=await ask(env,`${path}?limit=100&offset=${i*100}${F}`)}catch(e){if(i||path.endsWith('/items')||![403,404].includes(code(e)))throw e;step='items';path=`/playlists/${id}/items`;d=await ask(env,`${path}?limit=100&offset=0${F}`)}
      items.push(...(d.items||[]).map(x=>({track:x.track||x.item})));if(!d.next)break}}
  catch(e){const c=code(e),mine=/^37i9dQZ/.test(id)||owner==='spotify';
    // What went wrong, said plainly: Spotify's own list, a private or missing list, Spotify refusing a site key, or Spotify being busy.
    const error=mine&&[403,404].includes(c)?'theirs':step==='meta'&&c===404?'private':[401,403].includes(c)?'locked':'busy';
    return say({error,step,status:c},error==='busy'?502:404)}
  const seen=new Map();for(const t of items){const a=t?.track?.album;if(!a?.id||a.album_type==='single'||seen.has(a.id))continue;seen.set(a.id,{spotify:a.id,title:a.name,artist:(a.artists||[]).map(x=>x.name).join(' & '),aid:a.artists?.[0]?.id||'',year:+String(a.release_date||'').slice(0,4)||null,cover:a.images?.[0]?.url||''})}
  const albums=[...seen.values()].slice(0,150),ids=[...new Set(albums.map(a=>a.aid).filter(Boolean))].slice(0,100),genres=new Map();
  // lite=1 skips the artist genres: the page only wants to know which albums are on the playlist, and it's two fewer calls to Spotify.
  if(u.searchParams.get('lite')!=='1')for(let i=0;i<ids.length;i+=50)try{for(const x of(await ask(env,'/artists?ids='+ids.slice(i,i+50).join(','))).artists||[])if(x)genres.set(x.id,x.genres||[])}catch{break}
  return say({name,albums:albums.map(({aid,...a})=>({...a,genres:genres.get(aid)||[]}))})}
