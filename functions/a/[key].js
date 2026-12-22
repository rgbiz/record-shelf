// Shared records: /a/artist-title opens the site on that record, and its tags make the card Slack, iMessage and the rest show.
// Records outside the site's own lists carry a number: -a123 is Apple's, -d123 is the Discogs release, -s plus 22 letters is Spotify's album.
import {call} from '../../lib/discogs.js';
import {SECURITY} from '../../lib/headers.js';
import {ask,album,plain} from '../../lib/spotify.js';
import {framed,playing} from '../og/cover.js';
import {withLd,albumLd} from '../../lib/seo.js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`),LISTS=['must-haves','platinum','runs'],HOME='https://goinggoldvinyl.com';
// The same names for records as the page uses (norm and slug in js/core/records.js).
export const norm=s=>String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s*[([][^)\]]*(deluxe|edition|anniversary|remaster|reissue|expanded)[^)\]]*[)\]]/g,'').replace(/&/g,' and ').replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/^the /,'');export const slug=s=>norm(s).replace(/ /g,'-');
const soon=p=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(Error('slow')),3000))]),clean=n=>String(n||'').replace(/\s\(\d+\)$/,'').slice(0,200);
export async function find(env,url,key){let hit=null;for(const f of LISTS){const l=await(await env.ASSETS.fetch(new URL(`/data/${f}.json`,url))).json();for(const a of l.flatMap(g=>g.albums||[g]))if(a.id===key||slug(a.artist+' '+a.title)===key){hit={id:key,artist:a.artist,title:a.title,year:a.year||null,why:'',rare:'',cover:'',...hit};hit.cover||=a.cover||'';hit.why||=f==='must-haves'?a.why||'':'';hit.rare||=a.rare||''}}if(hit)return hit;
  const sp=/-s([A-Za-z0-9]{22})$/.exec(key);if(sp){try{const d=await soon(ask(env,'/albums/'+sp[1]));if(d?.name)return{id:'s'+sp[1],spotify:sp[1],artist:(d.artists||[]).map(x=>x.name).join(', ').slice(0,200),title:String(d.name).slice(0,200),year:+String(d.release_date||'').slice(0,4)||null,cover:/^https:\/\/i\.scdn\.co\//.test(d.images?.[0]?.url||'')?d.images[0].url:''}}catch(e){console.log('share '+key+': '+e.message)}
    return{id:'s'+sp[1],spotify:sp[1],name:key.slice(0,sp.index).split('-').map(w=>w&&w[0].toUpperCase()+w.slice(1)).join(' ').slice(0,120)}}
  const m=/-([ad])(\d{1,12})$/.exec(key);if(!m)return null;
  try{if(m[1]==='a'){const r=(await(await soon(fetch(`${env.APPLE_API||'https://itunes.apple.com'}/lookup?country=US&id=${m[2]}`,{cf:{cacheEverything:true,cacheTtlByStatus:{'200-299':604800,'300-599':0}}}))).json()).results?.[0];if(r?.collectionName)return{id:'apple-'+m[2],artist:r.artistName,title:r.collectionName.replace(/ - (Single|EP)$/,''),year:+String(r.releaseDate||'').slice(0,4)||null,cover:/^https:\/\/[\w-]+\.mzstatic\.com\//.test(r.artworkUrl100||'')?r.artworkUrl100.replace('100x100','600x600'):''}}
    else{const r=await(await soon(call(env,'/releases/'+m[2]))).json();if(r?.title)return{id:'d'+m[2],artist:(r.artists||[]).map(a=>clean(a.anv||a.name)).join(', '),title:r.title,year:r.year||null,cover:''}}}catch(e){console.log('share '+key+': '+e.message)}
  return{id:(m[1]==='a'?'apple-':'d')+m[2],name:key.slice(0,m.index).split('-').map(w=>w&&w[0].toUpperCase()+w.slice(1)).join(' ').slice(0,120)}}
// A record with no cover of its own (some listed ones, and anything known only by its Discogs number) still gets one on its card:
// the same album on Spotify, or else on Apple, but only when the artist and title match exactly. Never more than a few seconds.
const AOK=/^https:\/\/[\w-]+\.mzstatic\.com\//;
export async function coverFor(env,a){const q=a.title?a.artist+' '+a.title:a.name||'',want=plain(q);if(!want)return'';
  if(env.SPOTIFY_SECRET&&a.title)try{const x=await soon(album(env,a.artist,a.title));if(/^https:\/\/i\.scdn\.co\//.test(x?.cover||''))return x.cover}catch(e){console.log('cover '+q+': '+e.message)}
  try{const l=(await(await soon(fetch(`${env.APPLE_API||'https://itunes.apple.com'}/search?country=US&entity=album&limit=10&term=${encodeURIComponent(q.slice(0,200))}`,{cf:{cacheEverything:true,cacheTtlByStatus:{'200-299':604800,'300-599':0}}}))).json()).results||[];
    const m=l.find(r=>r&&plain(r.artistName+' '+String(r.collectionName||'').replace(/ - (Single|EP)$/,''))===want&&AOK.test(r.artworkUrl100||''));if(m)return m.artworkUrl100.replace('100x100','600x600')}catch(e){console.log('cover '+q+': '+e.message)}
  return''}
// A record for a link card, with a cover wherever one can be found. Also used by the profile share links (lib/share-cards.js).
export async function cardAlbum(env,u,key){const a=await find(env,u,key).catch(()=>null);if(!a)return null;
  // The link can carry Apple's cover, and only Apple's, for when the lookup didn't work.
  const c=u.searchParams.get('c')||'';if(!a.cover&&/^apple-/.test(a.id)&&c.length<300&&/^[\w-]+(\/[\w-]+)+\/[\w-]+(\.[\w-]+)+$/.test(c))a.cover=`https://is1-ssl.mzstatic.com/image/thumb/${c}/600x600bb.jpg`;
  if(!a.cover)a.cover=await Promise.race([coverFor(env,a),new Promise(ok=>setTimeout(()=>ok(''),4500))]);return a}
export const onRequestGet=c=>albumPage(c,'album');
// via 'discover': the same record as a /discover/<album> link from Home's feed. Its card says where it was found; search engines still get the one /album/ page.
// via 'now': a /now-playing/<album> link from the turntable's Share. Its card shows a turntable, and the page opens on the player.
export async function albumPage({params,request,env},via){const u=new URL(request.url);let key='';try{key=decodeURIComponent(String(params.key)).slice(0,300)}catch{}
  const a=await cardAlbum(env,u,key);if(!a)return new Response(null,{status:302,headers:{location:new URL('/',u).href,'cache-control':'no-store'}});
  const page=await(await env.ASSETS.fetch(new URL('/',u))).text(),now=via==='now',t=now?`Now playing: ${a.title?`${a.title} · ${a.artist}`:a.name}`:a.title?`${a.title} by ${a.artist}`:a.name,d=now?`${a.title?`${a.title} by ${a.artist}`:a.name} is on the turntable at Going Gold Vinyl. Tap to play.`:[a.rare&&`Grail: ${a.rare.replace(/\.$/,'')}.`,a.why,via==='discover'?`Found digging on Going Gold Vinyl${a.year?`. Released ${a.year}`:''}.`:`Put it on the turntable${a.year?`. Released ${a.year}`:''}.`].filter(Boolean).join(' '),at=`${HOME}/album/${encodeURIComponent(key)}`;// Older /a/ links point search engines at the /album/ address, so one record is one page to them.
  const tag=(h,p,v)=>h.replace(new RegExp(`(<meta (?:property|name)="${p}" content=")[^"]*`),(_,x)=>x+esc(v));let h=page.replace(/<title>[^<]*<\/title>/,()=>`<title>${esc(t)} | Going Gold Vinyl</title>`).replace(/(<link rel="canonical" href=")[^"]*/,(_,x)=>x+esc(at));
  const og=now?`${HOME}/now-playing/${encodeURIComponent(key)}`:via==='discover'?`${HOME}/discover/${encodeURIComponent(key)}`:at;for(const[p,v]of[['description',d],['og:type','music.album'],['og:title',t],['og:description',d],['og:url',og]])h=tag(h,p,v);
  if(now){for(const[p,v]of[['og:image',a.cover?playing(u,a.cover):u.origin+'/img/now-playing.png?v=1'],['og:image:alt',a.cover?`${a.title||a.name} on a turntable`:'A turntable with a record on']])h=tag(h,p,v)}
  else if(a.cover){for(const[p,v]of[['og:image',framed(u,a.cover)],['og:image:alt',`Cover of ${t}`],['twitter:card','summary_large_image']])h=tag(h,p,v);h=h.replace(/<meta property="og:image:(width|height)"[^>]*>/g,'')}
  h=withLd(h,albumLd(a,at,a.why||''));
  h=h.replace('</head>',()=>`<script type="application/json" id="shared">${JSON.stringify(a).replace(/</g,'\\u003c')}</script></head>`);
  return new Response(h,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'public, max-age=300',...SECURITY}})}
