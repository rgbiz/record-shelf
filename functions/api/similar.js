// Similar artists, for the start screen in Discover (Rob, Dec 20): someone taps Britney Spears, and the records that follow come from the
// artists people who play her also play (Christina Aguilera, NSYNC, Backstreet Boys…), not only from our short starter shelf.
// Who's similar comes from ListenBrainz (open data, free, no key): MusicBrainz names the artist, ListenBrainz lists who's alike.
// Each similar artist's best-known albums come from Spotify with the site's own key, so whatever shows up can play.
// Answers are kept at the edge for 30 days, so each artist costs these lookups once a month, not once a visit.
import {ask,plain} from '../../lib/spotify.js';
const say=(d,s=200,age=0)=>new Response(JSON.stringify(d),{status:s,headers:{'content-type':'application/json','cache-control':age?`public, max-age=3600, s-maxage=${age}`:'no-store','x-content-type-options':'nosniff'}});
const yr=s=>+String(s||'').slice(0,4)||null,UA={'User-Agent':'GoingGoldVinyl/1.0 ( https://goinggoldvinyl.com )',Accept:'application/json'};
const nap=ms=>new Promise(ok=>setTimeout(ok,ms));
// MusicBrainz asks for one request a second and answers "busy" when it's full: one more try after a pause.
async function mbid(name){for(let i=0;i<2;i++){const r=await fetch('https://musicbrainz.org/ws/2/artist/?fmt=json&limit=5&query='+encodeURIComponent(`artist:"${name}"`),{headers:UA});
    if(r.status===503){await nap(1200);continue}if(!r.ok)throw Error('musicbrainz '+r.status);const d=await r.json(),N=plain(name);
    const a=(d.artists||[]).find(x=>plain(x.name)===N&&(x.score||0)>=80)||(d.artists||[]).find(x=>(x.score||0)>=95);return a?.id||null}return null}
const ALGO='session_based_days_7500_session_300_contribution_5_threshold_10_limit_100_filter_True_skip_30';
async function alike(id){const r=await fetch(`https://labs.api.listenbrainz.org/similar-artists/json?algorithm=${ALGO}&artist_mbids=${id}`,{headers:UA});if(!r.ok)throw Error('listenbrainz '+r.status);
  let d=await r.json();if(Array.isArray(d)&&d.length&&Array.isArray(d[0]?.data))d=d.flatMap(x=>x.data);if(!Array.isArray(d))d=d?.data||[];// Two answer shapes are in use.
  return d.filter(x=>x?.name&&x.artist_mbid!==id).sort((a,b)=>(b.score||0)-(a.score||0)).map(x=>x.name)}
// Up to 3 albums by that artist, in Spotify's order (its best-known first), one copy of each title.
async function albums(env,name){const N=plain(name),l=(await ask(env,'/search?type=album&limit=10&q='+encodeURIComponent(`artist:"${name}"`))).albums?.items||[],seen=new Set(),out=[];
  for(const x of l){if(!x||!(x.album_type==='album'||x.total_tracks>=6)||!x.artists?.some(n=>plain(n.name)===N))continue;const t=plain(x.name);if(seen.has(t)||/\b(live|tour|concert|unplugged|sessions?|greatest hits|best of|hits|collection|karaoke|christmas|holiday|remix(es)?|instrumental)\b/i.test(x.name))continue;seen.add(t);
    out.push({spotify:x.id,title:x.name,artist:x.artists.map(n=>n.name).join(', '),year:yr(x.release_date),cover:x.images?.[0]?.url||''});if(out.length>=3)break}return out}
export async function onRequestGet({request:q,env,waitUntil}){const u=new URL(q.url),from=q.headers.get('sec-fetch-site');if(from&&from!=='same-origin')return say({error:'origin'},403);
  const name=(u.searchParams.get('a')||'').replace(/\s+/g,' ').trim().slice(0,80);if(name.length<2)return say({error:'short'},400);if(!env.SPOTIFY_SECRET)return say({error:'nokey'},503);
  const key=new Request('https://cache.local/similar3?a='+encodeURIComponent(plain(name))),box=caches.default;try{const hit=await box.match(key);if(hit)return hit}catch{}
  let names=[];try{const id=await mbid(name);if(!id)return say({artist:name,similar:[]},200,86400*7);names=(await alike(id)).slice(0,12)}catch(e){console.error(e.message);return say({error:'busy'},503)}
  const similar=[];for(let i=0;i<names.length;i+=4){const part=await Promise.all(names.slice(i,i+4).map(n=>albums(env,n).then(a=>({name:n,albums:a})).catch(()=>({name:n,albums:[]}))));similar.push(...part.filter(x=>x.albums.length))}
  const res=say({artist:name,similar},200,similar.length?86400*30:0);if(similar.length)try{waitUntil(box.put(key,res.clone()))}catch{}return res}
