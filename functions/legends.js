// /legends: the five must-own records for every genre. Its own link card.
import {pageCard} from '../lib/page-card.js';
export async function onRequestGet({request,env}){const u=new URL(request.url);let n=27,k=135;
  try{const g=await(await env.ASSETS.fetch(new URL('/data/must-haves.json',u))).json();n=g.length;k=g.reduce((s,x)=>s+(x.albums||[]).length,0)}catch{}
  return pageCard(env,u,{path:'/legends',title:'Own the Legends | Going Gold Vinyl',
    desc:`${k} records every collection needs, five for each of ${n} genres. Collect them and go gold.`,
    img:'/img/legends-card.png?v=1',alt:'A gold record with genre tags: Jazz, Hip-hop, Punk, Soul, Reggae'})}
