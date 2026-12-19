// /sitemap.xml: every public page worth finding, built from what the site already has, so it never needs updating by hand.
// The main pages, each Legends genre, run and Grail crate, every album in those lists, and public profiles of people who joined.
// It always lists goinggoldvinyl.com addresses, even on a preview (where robots.txt keeps crawlers out anyway).
// Private profiles, people who haven't joined, and anyone's own pages are never in it.
import {HOME} from '../lib/seo.js';
import {norm,slug} from './a/[key].js';
const json=async(env,u,f)=>{try{return await(await env.ASSETS.fetch(new URL(`/data/${f}.json`,u))).json()}catch{return[]}};
const xml=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'})[c]);
export async function paths(env,u){const[G,RN,PT]=await Promise.all(['must-haves','runs','platinum'].map(f=>json(env,u,f)));
  const out=['/','/about','/legends','/grail','/discover','/friends','/unbox'],seen=new Set(),add=p=>{if(!seen.has(p)){seen.add(p);out.push(p)}};out.forEach(p=>seen.add(p));
  for(const g of G)add('/crates/'+encodeURIComponent(slug(g.name+' Legends')));
  for(const r of RN)add('/crates/'+encodeURIComponent(slug(r.name)));
  add('/crates/scarce-pressings');add('/crates/novelty-pressings');
  // Albums: the same address the site's own Share button gives (a Legend keeps its own id; anything else is artist-title).
  const legend=new Map(G.flatMap(g=>g.albums||[]).map(a=>[norm(a.artist)+'|'+norm(a.title),a.id]));
  for(const a of[...G.flatMap(g=>g.albums||[]),...RN.flatMap(r=>r.albums||[]),...PT])if(a?.artist&&a?.title)add('/album/'+encodeURIComponent(legend.get(norm(a.artist)+'|'+norm(a.title))||slug(a.artist+' '+a.title).slice(0,120)));
  try{if(env.DB){const{results}=await env.DB.prepare('SELECT name FROM profiles WHERE private=0 ORDER BY name LIMIT 20000').all();for(const p of results||[])if(/^[\w.-]{1,40}$/.test(p.name))add('/u/'+encodeURIComponent(p.name))}}catch(e){console.log('sitemap profiles: '+e.message)}
  return out}
export async function onRequestGet({request,env}){const u=new URL(request.url);
  const l=await paths(env,u);
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${l.map(p=>`<url><loc>${xml(HOME+p)}</loc></url>`).join('\n')}\n</urlset>\n`,{headers:{'content-type':'application/xml; charset=utf-8','cache-control':'public, max-age=3600','x-content-type-options':'nosniff'}})}
