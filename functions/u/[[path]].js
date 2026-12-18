// Profiles: /u/name opens the site on someone's crates, and its tags make the card Slack, iMessage and the rest show.
// A public profile whose owner has been on the site since gets its own picture: their Discogs picture and name on the site's card,
// drawn by their own browser (see cards in the friends API). Until then, and for a private profile, it's the site's own card.
// Links to something on a public profile (a spin, a haul, the wall, the hunt) get their own words and an album cover (lib/share-cards.js).
import {cardOf,fresh} from '../api/friends/[[path]].js';
import {shareCard} from '../../lib/share-cards.js';
import {framed} from '../og/cover.js';
import {SECURITY,secure} from '../../lib/headers.js';
import {withLd,profileLd} from '../../lib/seo.js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`),HOME='https://goinggoldvinyl.com',NAME=/^[\w.-]{1,40}$/;
const page=async(env,u)=>secure(await env.ASSETS.fetch(new URL('/',u)));
export async function onRequestGet({params,request,env}){const u=new URL(request.url),parts=[].concat(params.path||[]);let n='';try{n=decodeURIComponent(String(parts[0]||'')).trim().toLowerCase()}catch{}
  if(!NAME.test(n))return page(env,u);
  let c=null;try{if(env.DB)c=await cardOf(env.DB,n)}catch(e){console.log('card '+n+': '+e.message)}
  // The card itself.
  if(parts.length===2&&parts[1]==='card.jpg'){if(!fresh(c))return new Response(null,{status:302,headers:{location:new URL('/img/logo-banner.png?v=1',u).href,'cache-control':'no-store'}});
    return new Response(Uint8Array.from(atob(c.img),x=>x.charCodeAt(0)),{headers:{'content-type':'image/jpeg','cache-control':'public, max-age=86400','x-content-type-options':'nosniff'}})}
  const r=await page(env,u);if(!r.ok)return r;let h=await r.text();
  // Someone who hasn't joined: the page is only a lookup of their public Discogs shelf, so search engines are told not to list it.
  let priv=!!c?.private,joined=!!c||!env.DB;if(!c&&env.DB)try{const p=await env.DB.prepare('SELECT private FROM profiles WHERE name=?').bind(n).first();joined=!!p;priv=!!p?.private}catch{joined=true}
  let at=`${HOME}/u/${encodeURIComponent(n)}`,t=joined?`${n} on Going Gold Vinyl`:`${n}'s Discogs shelf`,d=priv?`${n}'s profile is private.`:joined?`See ${n}'s records, what they're spinning, and their latest hauls.`:`See ${n}'s records on Going Gold Vinyl, read live from Discogs.`;
  let s=null;if(joined&&!priv&&parts.length>=2&&parts.length<=3)try{s=await Promise.race([shareCard(env,u,n,String(parts[1]),parts[2]),new Promise(ok=>setTimeout(()=>ok(null),8000))])}catch(e){console.log('share card '+n+': '+e.message)}
  if(s){const q=new URLSearchParams();for(const k of['r','c','m'])if(u.searchParams.get(k))q.set(k,u.searchParams.get(k).slice(0,600));at+=u.pathname.slice(u.pathname.indexOf('/',3)).slice(0,400)+(q.size?'?'+q:'');t=s.t;d=s.d}
  const tag=(p,v)=>{h=h.replace(new RegExp(`(<meta (?:property|name)="${p}" content=")[^"]*`),(_,x)=>x+esc(v))};
  h=h.replace(/<title>[^<]*<\/title>/,()=>`<title>${esc(t)}</title>`).replace(/(<link rel="canonical" href=")[^"]*/,(_,x)=>x+esc(at));
  for(const[p,v]of[['description',d],['og:type',s?.type||'profile'],['og:title',t],['og:description',d],['og:url',at]])tag(p,v);
  // Search engines list public profiles only: someone who hasn't joined (only a lookup of their Discogs shelf) or a private profile is noindex.
  const hide=!joined||priv;if(hide)h=h.replace(/<head>/,'<head><meta name="robots" content="noindex">');
  // A public profile's own page says whose it is, for search and AI tools. Their Discogs picture only if they've been on the site.
  else if(parts.length===1){let av='';try{if(env.DB)av=(await env.DB.prepare('SELECT avatar FROM profiles WHERE name=?').bind(n).first())?.avatar||''}catch{}h=withLd(h,profileLd(n,at,av))}
  if(s?.img){const alb=s.type==='music.album';tag('og:image',alb?framed(u,s.img):s.img);tag('og:image:alt',s.alt);tag('twitter:card',alb?'summary_large_image':'summary');h=h.replace(/<meta property="og:image:(width|height)"[^>]*>/g,'')}
  else if(fresh(c)){tag('og:image',`${u.origin}/u/${encodeURIComponent(n)}/card.jpg?v=${c.at}`);tag('og:image:alt',`${n}'s records on Going Gold Vinyl`)}
  // A spin link opens that record, the same way an album link does.
  if(s?.shared)h=h.replace('</head>',()=>`<script type="application/json" id="shared">${JSON.stringify(s.shared).replace(/</g,'\\u003c')}</script></head>`);
  return new Response(h,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'public, max-age=300',...SECURITY,...hide&&{'x-robots-tag':'noindex'}}})}
