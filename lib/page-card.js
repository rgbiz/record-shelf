// A page's own link card: the words and picture Slack, iMessage and the rest show when someone pastes the address.
// The page itself is the site as usual (index.html); only its title and share tags change. Pictures live in img/ at 1200x630.
// Used by functions/unbox.js. Any other page that wants its own card can call it the same way.
import {SECURITY,secure} from './headers.js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`),HOME='https://goinggoldvinyl.com';
export async function pageCard(env,u,{path,title,desc,img,alt}){const r=await env.ASSETS.fetch(new URL('/',u));if(!r.ok)return secure(r);let h=await r.text();
  const at=HOME+path,pic=img?new URL(img,u.origin).href:'';
  const tag=(p,v)=>{h=h.replace(new RegExp(`(<meta (?:property|name)="${p}" content=")[^"]*`),(_,x)=>x+esc(v))};
  h=h.replace(/<title>[^<]*<\/title>/,()=>`<title>${esc(title)}</title>`).replace(/(<link rel="canonical" href=")[^"]*/,(_,x)=>x+esc(at));
  for(const[p,v]of[['description',desc],['og:title',title],['og:description',desc],['og:url',at]])tag(p,v);
  if(pic){tag('og:image',pic);tag('og:image:alt',alt||title)}
  return new Response(h,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'public, max-age=300',...SECURITY}})}
