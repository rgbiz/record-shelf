// An album's pressings, for its page: how many vinyl versions Discogs lists, the earliest, the colored and limited ones,
// the lowest price on the Discogs marketplace and how many are for sale, and the labels and producers of the main release.
// Read with the site's own Discogs key, so nobody has to sign in. Kept in D1 for a week, because Discogs limits how often we can ask.
// Buy links stay out: only the numbers come back.
import {call,say} from '../../lib/discogs.js';
const DAY=864e5,txt=s=>String(s||'').trim().slice(0,200),num=s=>/^\d{1,12}$/.test(String(s||''))?String(s):'';
const norm=s=>String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[([].*?[)\]]/g,' ').replace(/&/g,' and ').replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/^the /,'');
// Vinyl sides from a release's tracklist: positions like A1, B2, C1 grouped by their letters. A CD's 1, 2, 3 gives nothing.
const sidesOf=r=>{const o=[];for(const t of r?.tracklist||[]){if(t.type_&&t.type_!=='track')continue;const m=/^([A-Z]{1,2})\d*[a-z]?$/i.exec(String(t.position||'').trim().replace(/^\d+-/,''));if(!m)return null;const s=m[1].toUpperCase(),l=o.at(-1),n=String(t.title||'').trim().slice(0,200);if(l?.s===s)l.t.push(n);else o.push({s,t:[n]})}return o.length>1?o.slice(0,12):null};
const clean=n=>String(n||'').replace(/\s\(\d+\)$/,'').replace(/\*$/,'').slice(0,120);
// Cloudflare's addresses are shared, so a busy answer is often gone on the next try from another one. Two short retries, then give up.
const get=async(env,p,n=0)=>{try{return(await call(env,p)).json()}catch(e){if(e.code!=='busy'||n>1)throw e;await new Promise(f=>setTimeout(f,400*(n+1)));return get(env,p,n+1)}};
// Finds the master the same way the page's pressing picker does: artist and title first, then a wider search.
async function master(env,artist,title){const j=p=>get(env,p);const q=o=>'/database/search?'+new URLSearchParams({type:'master',per_page:'10',...o}),hit=d=>(d.results||[]).find(r=>{const[n,...t]=String(r.title).split(' - ');return norm(clean(n))===norm(artist)&&norm(t.join(' - '))===norm(title)});
  return hit(await j(q({artist,release_title:title})))||hit(await j(q({q:artist+' '+title})))}
export async function onRequestGet({request:r,env}){const u=new URL(r.url),from=r.headers.get('sec-fetch-site');if(from&&!['same-origin','none'].includes(from))return say({error:'origin'},403);
  if(!env.DISCOGS_KEY||!env.DISCOGS_SECRET)return say({error:'nokey'},503);const j=p=>get(env,p);
  const artist=txt(u.searchParams.get('artist')),title=txt(u.searchParams.get('title'));let id=num(u.searchParams.get('master'));if(!id&&!(artist&&title))return say({error:'what'},400);
  const key='pr3|'+(id||norm(artist)+'|'+norm(title)),db=env.DB,now=Date.now();let had=null;try{had=await db?.prepare('SELECT vids,at FROM tubes WHERE album=?').bind(key).first()}catch{}
  if(had&&now-had.at<7*DAY)return say(JSON.parse(had.vids),200,{'cache-control':'public, max-age=3600'});
  let out;try{if(!id){const m=await master(env,artist,title);if(!m)out={none:true};else id=String(m.id)}
    if(id){const m=await j('/masters/'+id),v=await j(`/masters/${id}/versions?`+new URLSearchParams({format:'Vinyl',per_page:'100',sort:'released',sort_order:'asc'}));
      let main=null;try{main=m.main_release?await j('/releases/'+m.main_release):null}catch{}
      const ppl=[...(main?.extraartists||[]),...(main?.tracklist||[]).flatMap(t=>t.extraartists||[])].filter(x=>/\bproduc/i.test(x.role||'')&&!/executive|co-produc|assistant/i.test(x.role||'')).map(x=>clean(x.name));
      let sides=sidesOf(main);if(!sides){const f=(v.versions||[]).find(x=>/\bLP\b/.test(x.format||'')&&!/promo|test/i.test(x.format||''));if(f)try{sides=sidesOf(await j('/releases/'+f.id))}catch{}}
      out={master:+id,sides,year:m.year||null,count:v.pagination?.items??(v.versions||[]).length,more:(v.pagination?.pages||1)>1,
        versions:(v.versions||[]).map(x=>({id:x.id,year:String(x.released||'').slice(0,4),country:txt(x.country),label:clean(x.label),format:txt(x.format)})),
        low:typeof m.lowest_price==='number'?m.lowest_price:null,sale:m.num_for_sale??null,
        labels:[...new Set((main?.labels||[]).map(l=>clean(l.name)).filter(Boolean))].slice(0,4),producers:[...new Set(ppl)].slice(0,4)}}}
  catch(e){if(had)return say(JSON.parse(had.vids));return say({error:e.code||'discogs'},e.code==='none'?404:502)}
  try{await db?.prepare('INSERT INTO tubes(album,vids,at) VALUES(?,?,?) ON CONFLICT(album) DO UPDATE SET vids=excluded.vids,at=excluded.at').bind(key,JSON.stringify(out),now).run()}catch{}
  return say(out,200,{'cache-control':'public, max-age=3600'})}
