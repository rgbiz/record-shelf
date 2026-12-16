// The site's own Spotify key, for looking albums up. It's not anyone's login, and nobody ever connects their own.
export const CLIENT='0e237af26e8a4645a2eafa4d12d41fd1';
let held=null;
async function token(env){if(held&&held.until>Date.now())return held.t;const r=await fetch((env.SPOTIFY_ACCOUNTS||'https://accounts.spotify.com')+'/api/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded',Authorization:'Basic '+btoa(CLIENT+':'+env.SPOTIFY_SECRET)},body:'grant_type=client_credentials'});if(!r.ok)throw Error('spotify key '+r.status);const d=await r.json();held={t:d.access_token,until:Date.now()+(d.expires_in-60)*1e3};return held.t}
export async function ask(env,path){const r=await fetch((env.SPOTIFY_API||'https://api.spotify.com/v1')+path,{headers:{Authorization:'Bearer '+await token(env)}});if(r.status===401)held=null;if(!r.ok)throw Error('spotify '+r.status);return r.json()}
export const plain=s=>String(s).normalize('NFKD').toLowerCase().replace(/ - (single|ep|remaster.*|.*edition.*)$/,'').replace(/[([].*?[)\]]/g,' ').replace(/&/g,' and ').replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/^the /,'');
const alike=(a,b)=>a===b||a.startsWith(b+' ')||b.startsWith(a+' ');
// One album by its ID, with its songs in order.
export async function byId(env,id){const d=await ask(env,'/albums/'+id);return{id,name:d.name,cover:d.images?.[0]?.url||'',tracks:(d.tracks?.items||[]).map(t=>({id:t.id,name:t.name,ms:t.duration_ms}))}}
// The exact album if it's there: same artist, same title, preferring the plain edition over deluxe ones.
export async function album(env,artist,title){const A=plain(artist),T=plain(title);for(const q of[`album:"${title}" artist:"${artist}"`,`${artist} ${title}`]){const l=((await ask(env,'/search?type=album&limit=10&q='+encodeURIComponent(q))).albums?.items||[]).filter(x=>x&&x.artists.some(n=>alike(plain(n.name),A))&&plain(x.name)===T);
    // A tribute band whose name starts the same way must never beat the real artist.
    const real=x=>x.artists.some(n=>plain(n.name)===A)?0:1,m=l.sort((x,y)=>real(x)-real(y)||(x.album_type==='album'?0:1)-(y.album_type==='album'?0:1)||x.name.length-y.name.length)[0];if(m)return byId(env,m.id)}return null}
