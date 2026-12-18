// Profiles: /u/name opens the site on someone's crates, and its tags make the card Slack, iMessage and the rest show.
// A public profile whose owner has been on the site since gets its own picture: their Discogs picture and name on the site's card,
// drawn by their own browser (see cards in the friends API). Until then, and for a private profile, it's the site's own card.
import {cardOf,fresh} from '../api/friends/[[path]].js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`),HOME='https://goinggoldvinyl.com',NAME=/^[\w.-]{1,40}$/;
const page=(env,u)=>env.ASSETS.fetch(new URL('/',u));
export async function onRequestGet({params,request,env}){const u=new URL(request.url),parts=[].concat(params.path||[]);let n='';try{n=decodeURIComponent(String(parts[0]||'')).trim().toLowerCase()}catch{}
  if(!NAME.test(n))return page(env,u);
  let c=null;try{if(env.DB)c=await cardOf(env.DB,n)}catch(e){console.log('card '+n+': '+e.message)}
  // The card itself.
  if(parts.length===2&&parts[1]==='card.jpg'){if(!fresh(c))return new Response(null,{status:302,headers:{location:new URL('/img/share.png?v=3',u).href,'cache-control':'no-store'}});
    return new Response(Uint8Array.from(atob(c.img),x=>x.charCodeAt(0)),{headers:{'content-type':'image/jpeg','cache-control':'public, max-age=86400','x-content-type-options':'nosniff'}})}
  const r=await page(env,u);if(!r.ok)return r;let h=await r.text();
  // Someone who hasn't joined: the page is only a lookup of their public Discogs shelf, so search engines are told not to list it.
  let priv=!!c?.private,joined=!!c||!env.DB;if(!c&&env.DB)try{const p=await env.DB.prepare('SELECT private FROM profiles WHERE name=?').bind(n).first();joined=!!p;priv=!!p?.private}catch{joined=true}
  const at=`${HOME}/u/${encodeURIComponent(n)}`,t=joined?`${n} on Going Gold Vinyl`:`${n}'s Discogs shelf`,d=priv?`${n}'s profile is private.`:joined?`See ${n}'s records, what they're spinning, and their latest hauls.`:`See ${n}'s records on Going Gold Vinyl, read live from Discogs.`;
  const tag=(p,v)=>{h=h.replace(new RegExp(`(<meta (?:property|name)="${p}" content=")[^"]*`),(_,x)=>x+esc(v))};
  h=h.replace(/<title>[^<]*<\/title>/,()=>`<title>${esc(t)}</title>`).replace(/(<link rel="canonical" href=")[^"]*/,(_,x)=>x+esc(at));
  for(const[p,v]of[['description',d],['og:type','profile'],['og:title',t],['og:description',d],['og:url',at]])tag(p,v);
  if(!joined)h=h.replace(/<head>/,'<head><meta name="robots" content="noindex">');
  if(fresh(c)){tag('og:image',`${u.origin}/u/${encodeURIComponent(n)}/card.jpg?v=${c.at}`);tag('og:image:alt',`${n}'s records on Going Gold Vinyl`)}
  return new Response(h,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'public, max-age=300','x-content-type-options':'nosniff',...!joined&&{'x-robots-tag':'noindex'}}})}
