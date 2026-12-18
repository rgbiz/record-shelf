// Album lookups shared by the pressings and sides endpoints: finding an album's Discogs master and reading its vinyl sides.
import {call} from './discogs.js';
export const txt=s=>String(s||'').trim().slice(0,200),num=s=>/^\d{1,12}$/.test(String(s||''))?String(s):'';
export const norm=s=>String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[([].*?[)\]]/g,' ').replace(/&/g,' and ').replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/^the /,'');
// Vinyl sides from a release's tracklist: positions like A1, B2, C1 grouped by their letters. A CD's 1, 2, 3 gives nothing.
export const sidesOf=r=>{const o=[];for(const t of r?.tracklist||[]){if(t.type_&&t.type_!=='track')continue;const m=/^([A-Z]{1,2})\d*[a-z]?$/i.exec(String(t.position||'').trim().replace(/^\d+-/,''));if(!m)return null;const s=m[1].toUpperCase(),l=o.at(-1),n=String(t.title||'').trim().slice(0,200);if(l?.s===s)l.t.push(n);else o.push({s,t:[n]})}return o.length>1?o.slice(0,12):null};
export const clean=n=>String(n||'').replace(/\s\(\d+\)$/,'').replace(/\*$/,'').slice(0,120);
// Cloudflare's addresses are shared, so a busy answer is often gone on the next try from another one. Two short retries, then give up.
export const get=async(env,p,n=0)=>{try{return(await call(env,p)).json()}catch(e){if(e.code!=='busy'||n>1)throw e;await new Promise(f=>setTimeout(f,400*(n+1)));return get(env,p,n+1)}};
// Finds the master the same way the page's pressing picker does: artist and title first, then a wider search.
export async function master(env,artist,title){const j=p=>get(env,p);const q=o=>'/database/search?'+new URLSearchParams({type:'master',per_page:'10',...o}),hit=d=>(d.results||[]).find(r=>{const[n,...t]=String(r.title).split(' - ');return norm(clean(n))===norm(artist)&&norm(t.join(' - '))===norm(title)});
  return hit(await j(q({artist,release_title:title})))||hit(await j(q({q:artist+' '+title})))}

// Sides are kept for good under each of an album's keys (its master, and its artist and title).
export const keep=async(db,keys,out)=>{for(const k of keys)try{await db?.prepare('INSERT INTO tubes(album,vids,at) VALUES(?,?,?) ON CONFLICT(album) DO UPDATE SET vids=excluded.vids,at=excluded.at').bind('sd|'+k,JSON.stringify(out),Date.now()).run()}catch{}};
