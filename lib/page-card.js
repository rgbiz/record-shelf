// A page's own link card: the words and picture Slack, iMessage and the rest show when someone pastes the address.
// The page itself is the site as usual (index.html); only its title and share tags change.
// A drawn picture lives in img/ at 1200x630 and shows big. An album cover (small:true) shows as a square beside the words, the way album links do.
// Used by /unbox, /legends, /grail, /friends, /discover, /crates/<name> and /search?q=<artist>.
import {SECURITY,secure} from './headers.js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`),HOME='https://goinggoldvinyl.com';
export async function pageCard(env,u,{path,title,desc,img,alt,small}){const r=await env.ASSETS.fetch(new URL('/',u));if(!r.ok)return secure(r);let h=await r.text();
  const at=HOME+path,pic=img?new URL(img,u.origin).href:'';
  const tag=(p,v)=>{h=h.replace(new RegExp(`(<meta (?:property|name)="${p}" content=")[^"]*`),(_,x)=>x+esc(v))};
  h=h.replace(/<title>[^<]*<\/title>/,()=>`<title>${esc(title)}</title>`).replace(/(<link rel="canonical" href=")[^"]*/,(_,x)=>x+esc(at));
  for(const[p,v]of[['description',desc],['og:title',title],['og:description',desc],['og:url',at]])tag(p,v);
  if(pic){tag('og:image',pic);tag('og:image:alt',alt||title);if(small){tag('twitter:card','summary');h=h.replace(/<meta property="og:image:(width|height)"[^>]*>/g,'')}}
  return new Response(h,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'public, max-age=300',...SECURITY}})}
// The site's own page with nothing changed, for addresses that have no card of their own.
export const plainPage=async(env,u)=>secure(await env.ASSETS.fetch(new URL('/',u)));
