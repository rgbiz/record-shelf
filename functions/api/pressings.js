// An album's pressings, for its page: how many vinyl versions Discogs lists, the earliest, the colored and limited ones,
// the lowest price on the Discogs marketplace and how many are for sale, and the labels and producers of the main release.
// Read with the site's own Discogs key, so nobody has to sign in. Kept in D1 for a week, because Discogs limits how often we can ask.
// Discogs counts by internet address and Cloudflare's are shared, so it's usually out of requests here: one busy answer and the
// page asks Discogs from the visitor's own browser instead, with a request this site signs.
// Buy links stay out: only the numbers come back.
import {say,call} from '../../lib/discogs.js';
import {txt,num,norm,sidesOf,clean,get,master,keep} from '../../lib/albums.js';
const DAY=864e5;
export async function onRequestGet({request:r,env}){const u=new URL(r.url),from=r.headers.get('sec-fetch-site');if(from&&!['same-origin','none'].includes(from))return say({error:'origin'},403);
  if(!env.DISCOGS_KEY||!env.DISCOGS_SECRET)return say({error:'nokey'},503);const j=p=>call(env,p).then(x=>x.json());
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
  catch(e){if(had)return say(JSON.parse(had.vids));return say({error:e.code||'discogs',why:e.why||String(e.message||'').slice(0,120)},e.code==='none'?404:502)}
  if(out?.sides)await keep(db,[out.master,artist&&title&&norm(artist)+'|'+norm(title)].filter(Boolean),{master:out.master,sides:out.sides});
  try{await db?.prepare('INSERT INTO tubes(album,vids,at) VALUES(?,?,?) ON CONFLICT(album) DO UPDATE SET vids=excluded.vids,at=excluded.at').bind(key,JSON.stringify(out),now).run()}catch{}
  return say(out,200,{'cache-control':'public, max-age=3600'})}
