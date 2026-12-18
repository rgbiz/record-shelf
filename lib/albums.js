// Album lookups for the pressings endpoint: finding an album's Discogs master.
import {call} from './discogs.js';
export const txt=s=>String(s||'').trim().slice(0,200),num=s=>/^\d{1,12}$/.test(String(s||''))?String(s):'';
export const norm=s=>String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[([].*?[)\]]/g,' ').replace(/&/g,' and ').replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/^the /,'');
export const clean=n=>String(n||'').replace(/\s\(\d+\)$/,'').replace(/\*$/,'').slice(0,120);
// Cloudflare's addresses are shared, so a busy answer is often gone on the next try from another one. Two short retries, then give up.
export const get=async(env,p,n=0)=>{try{return(await call(env,p)).json()}catch(e){if(e.code!=='busy'||n>1)throw e;await new Promise(f=>setTimeout(f,400*(n+1)));return get(env,p,n+1)}};
// Finds the master the same way the page's pressing picker does: artist and title first, then a wider search.
export async function master(env,artist,title){const j=p=>get(env,p);const q=o=>'/database/search?'+new URLSearchParams({type:'master',per_page:'10',...o}),hit=d=>(d.results||[]).find(r=>{const[n,...t]=String(r.title).split(' - ');return norm(clean(n))===norm(artist)&&norm(t.join(' - '))===norm(title)});
  return hit(await j(q({artist,release_title:title})))||hit(await j(q({q:artist+' '+title})))}
