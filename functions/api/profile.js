// A Spotify profile's public playlists, read with the site's own key so someone can pick which ones become Digital crates.
// Nobody signs in to Spotify. Nothing is kept here: the list goes back to the page, and only the playlists the person approves are saved, in their browser.
// Spotify's own playlists (owned by the "spotify" account) are left out, since a site key can't read them.
import {ask} from '../../lib/spotify.js';
const say=(d,s=200)=>new Response(JSON.stringify(d),{status:s,headers:{'content-type':'application/json','cache-control':'no-store','x-content-type-options':'nosniff'}});
export async function onRequestGet({request:q,env}){const u=new URL(q.url),from=q.headers.get('sec-fetch-site');if(from&&!['same-origin','none'].includes(from))return say({error:'origin'},403);
  const v=u.searchParams.get('u')||'',id=(/user[/:]([A-Za-z0-9._-]{1,64})/.exec(v)||/^([A-Za-z0-9._-]{1,64})$/.exec(v))?.[1];if(!id)return say({error:'link'},400);if(!env.SPOTIFY_SECRET)return say({error:'nokey'},503);
  const code=e=>+(/ (\d{3})$/.exec(e.message)||[])[1]||0;let name='',lists=[];
  let step='playlists';try{
    for(let i=0;i<4;i++){const d=await ask(env,`/users/${encodeURIComponent(id)}/playlists?limit=50&offset=${i*50}`);lists.push(...(d.items||[]).filter(Boolean));if(!d.next)break}step='user';try{name=(await ask(env,`/users/${encodeURIComponent(id)}`)).display_name||id}catch{name=id}}
  catch(e){const c=code(e);return say({error:c===404?'none':[401,403].includes(c)?'locked':'busy',status:c,step},c===404?404:502)}
  return say({user:id,name,playlists:lists.filter(x=>x.owner?.id!=='spotify'&&!/^37i9dQZ/.test(x.id)&&x.public!==false).map(x=>({id:x.id,name:x.name||'',n:x.tracks?.total??x.items?.total??null,mine:x.owner?.id===id}))})}
