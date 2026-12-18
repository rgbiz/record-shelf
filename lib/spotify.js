// The site's own Spotify key, for looking albums up. It's not anyone's login, and nobody ever connects their own.
export const CLIENT='0e237af26e8a4645a2eafa4d12d41fd1';
let held=null;
async function token(env){if(held&&held.until>Date.now())return held.t;const r=await fetch((env.SPOTIFY_ACCOUNTS||'https://accounts.spotify.com')+'/api/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded',Authorization:'Basic '+btoa(CLIENT+':'+env.SPOTIFY_SECRET)},body:'grant_type=client_credentials'});if(!r.ok)throw Error('spotify key '+r.status);const d=await r.json();held={t:d.access_token,until:Date.now()+(d.expires_in-60)*1e3};return held.t}
// Spotify counts every request the site makes in a rolling window. When it says wait a moment, wait once and ask again, rather than calling it busy.
export async function ask(env,path,again){const r=await fetch((env.SPOTIFY_API||'https://api.spotify.com/v1')+path,{headers:{Authorization:'Bearer '+await token(env)}});if(r.status===401)held=null;
  if(r.status===429&&!again){const w=Number(r.headers.get('retry-after'))||1;if(w<=3){await new Promise(ok=>setTimeout(ok,w*1e3));return ask(env,path,1)}}if(!r.ok)throw Error('spotify '+r.status);return r.json()}
export const plain=s=>String(s).normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/ - (single|ep|.*(remaster|edition|deluxe|version|anniversary|expanded|mono|stereo|bonus).*)$/,'').replace(/[([].*?[)\]]/g,' ').replace(/&/g,' and ').replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/^the /,'');
const alike=(a,b)=>a===b||a.startsWith(b+' ')||b.startsWith(a+' ');
// One album by its ID, with its songs in order.
export async function byId(env,id){const d=await ask(env,'/albums/'+id);return{id,name:d.name,cover:d.images?.[0]?.url||'',tracks:(d.tracks?.items||[]).map(t=>({id:t.id,name:t.name,ms:t.duration_ms}))}}
// The exact album if it's there: same artist, same title, preferring the plain edition over deluxe ones.
// Store titles and Spotify titles often differ by an edition tag ("Deluxe", "2011 Remaster"), so tags are dropped first,
// and if nothing matches exactly, a title that starts the same way by the same artist is close enough.
export async function album(env,artist,title){const A=plain(artist),T=plain(title),seen=new Set(),near=[];
  for(const q of[`album:"${title}" artist:"${artist}"`,`album:"${T}" artist:"${A}"`,`${A} ${T}`]){if(seen.has(q))continue;seen.add(q);
    const l=((await ask(env,'/search?type=album&limit=10&q='+encodeURIComponent(q))).albums?.items||[]).filter(x=>x&&x.artists.some(n=>alike(plain(n.name),A)));
    // A tribute band whose name starts the same way must never beat the real artist.
    const real=x=>x.artists.some(n=>plain(n.name)===A)?0:1,best=k=>k.sort((x,y)=>real(x)-real(y)||(x.album_type==='album'?0:1)-(y.album_type==='album'?0:1)||x.name.length-y.name.length)[0];
    const m=best(l.filter(x=>plain(x.name)===T));if(m)return byId(env,m.id);near.push(...l.filter(x=>T.length>2&&alike(plain(x.name),T)))}
  const m=near.sort((x,y)=>Math.abs(plain(x.name).length-T.length)-Math.abs(plain(y.name).length-T.length))[0];return m?byId(env,m.id):null}
