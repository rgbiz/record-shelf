// Which songs sit on which side of an album's vinyl, for the turntable. Sides never change, so an answer is kept in D1 for good,
// under the album's Discogs master and under its artist and title, and Discogs is asked once per album at most.
// It asks for less than the pressings lookup (no versions list) and gives up at the first busy answer, so the browser can try another way.
import {say,call} from '../../lib/discogs.js';
import {txt,num,norm,sidesOf,keep} from '../../lib/albums.js';
const DAY=864e5,j=async(env,p)=>(await call(env,p)).json();
export async function onRequestGet({request:r,env}){const u=new URL(r.url),from=r.headers.get('sec-fetch-site');if(from&&!['same-origin','none'].includes(from))return say({error:'origin'},403);
  const artist=txt(u.searchParams.get('artist')),title=txt(u.searchParams.get('title'));let id=num(u.searchParams.get('master'));if(!id&&!(artist&&title))return say({error:'what'},400);
  const keys=[id,artist&&title&&norm(artist)+'|'+norm(title)].filter(Boolean),db=env.DB;
  // Already known: kept here, or inside a pressings answer from the last week.
  for(const k of keys)try{const h=await db?.prepare('SELECT vids,at FROM tubes WHERE album=?').bind('sd|'+k).first();if(h){const d=JSON.parse(h.vids);if(d.sides||Date.now()-h.at<30*DAY)return say(d,200,{'cache-control':'public, max-age=86400'})}}catch{}
  for(const k of keys)try{const h=await db?.prepare('SELECT vids FROM tubes WHERE album=?').bind('pr3|'+k).first();const d=h&&JSON.parse(h.vids);if(d?.sides){const out={master:d.master,sides:d.sides};await keep(db,keys,out);return say(out)}}catch{}
  if(!env.DISCOGS_KEY||!env.DISCOGS_SECRET)return say({error:'nokey'},503);
  try{if(!id){const q=o=>'/database/search?'+new URLSearchParams({type:'master',per_page:'10',...o}),hit=d=>(d.results||[]).find(x=>{const[n,...t]=String(x.title).split(' - ');return norm(String(n).replace(/\s\(\d+\)$/,'').replace(/\*$/,''))===norm(artist)&&norm(t.join(' - '))===norm(title)});
      const m=hit(await j(env,q({artist,release_title:title})))||hit(await j(env,q({q:artist+' '+title})));if(!m){const out={sides:null};await keep(db,keys,out);return say(out)}id=String(m.id);keys.push(id)}
    const m=await j(env,'/masters/'+id),out={master:+id,sides:m.main_release?sidesOf(await j(env,'/releases/'+m.main_release)):null};await keep(db,keys,out);return say(out)}
  catch(e){return say({error:e.code||'discogs'},e.code==='none'?404:e.code==='busy'?429:502)}}
