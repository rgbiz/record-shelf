// /crates/<name>: a crate's own link card. The site's own crates only: a genre's Legends, a run (label, producer or award list),
// or a Grail crate. Their words come from the data files; the picture is the site's logo, as on every link that isn't an album.
// Anyone's own genre crates and Digital crates are personal, so they keep the site's card.
import {pageCard,plainPage} from '../../lib/page-card.js';
import {slug} from '../a/[key].js';
const json=async(env,u,f)=>{try{return await(await env.ASSETS.fetch(new URL(`/data/${f}.json`,u))).json()}catch{return[]}};
const list=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' and '+l[l.length-1];
export async function crateCard(env,u,k){
  for(const g of await json(env,u,'must-haves'))if(slug(g.name+' Legends')===k){const l=g.albums||[];
    return{title:`${g.name} Legends`,desc:`The ${l.length} ${g.name.toLowerCase()} records every collection needs: ${l.length>3?l.slice(0,3).map(a=>a.title).join(', ')+' and more':list(l.map(a=>a.title))}. Own all ${l.length} and the crate goes gold.`}}
  for(const r of await json(env,u,'runs')){const s=slug(r.name);if(k===s||k.startsWith(s+'-')){const l=r.albums||[];
    return{title:`${r.name}${r.type==='label'?' run':''}`,desc:`${r.rule||''} Own five and the run goes gold. Like ${list(l.slice(0,3).map(a=>a.title))}.`.trim()}}}
  if(k==='scarce-pressings')return{title:'Scarce pressings',desc:'Small-run pressings worth hunting, with how many were made and who owns one.'};
  if(k==='novelty-pressings')return{title:'Novelty pressings',desc:'Odd, one-off pressings worth a hunt: picture discs, shaped records and more.'};
  return null}
export async function onRequestGet({params,request,env}){const u=new URL(request.url);let k='';try{k=decodeURIComponent(String(params.slug)).toLowerCase().slice(0,120)}catch{}
  const c=/^[\p{L}\p{N}-]{1,120}$/u.test(k)?await crateCard(env,u,k):null;if(!c)return plainPage(env,u);
  const path='/crates/'+encodeURIComponent(k);
  return pageCard(env,u,{path,title:`${c.title} | Going Gold Vinyl`,desc:c.desc})}
