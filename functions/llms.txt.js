// /llms.txt: a plain one-page summary of Going Gold Vinyl for AI tools (the llms.txt convention), read from the site's own data
// so its counts and genres stay right without anyone updating it.
import {HOME} from '../lib/seo.js';
import {slug} from './a/[key].js';
const json=async(env,u,f)=>{try{return await(await env.ASSETS.fetch(new URL(`/data/${f}.json`,u))).json()}catch{return[]}};
export async function onRequestGet({request,env}){const u=new URL(request.url),[G,RN,PT]=await Promise.all(['must-haves','runs','platinum'].map(f=>json(env,u,f)));
  const legends=G.reduce((s,g)=>s+(g.albums||[]).length,0),kinds={label:'record labels',producer:'producers',list:'award lists'};
  const runs=Object.entries(kinds).map(([k,v])=>[v,RN.filter(r=>r.type===k).map(r=>r.name)]).filter(([,l])=>l.length);
  const t=`# Going Gold Vinyl

> Going Gold Vinyl (${HOME}) is a free website for sharing a vinyl record collection. People connect their Discogs account, show off their records, follow friends, see what friends are spinning, and find their next record. Albums play through Spotify's own player. Record data comes from Discogs; Going Gold Vinyl uses Discogs' API but is not affiliated with, sponsored or endorsed by Discogs.

Going Gold Vinyl is built on Discogs: a person's collection and wantlist stay on Discogs, and the site reads them. Following someone is one way, like a bookmark. A profile is public or private; only public profiles can be seen by others or found in search.

## Main pages

- [About](${HOME}/about): what Going Gold Vinyl is, how it works, and how to help build it (it's open source).
- [Home](${HOME}/): your record collection (your Library), shown as crates you can flip through and play on a turntable.
- [Own the Legends](${HOME}/legends): ${legends} records every collection needs, five for each of ${G.length} genres. Own all five in a genre and the crate goes gold.
- [Chase the grails](${HOME}/grail): ${PT.length} rare pressings worth hunting, with how many were made and who on the site owns one.
- [Find your next record](${HOME}/discover): swipe through records you don't own yet.
- [Follow your friends](${HOME}/friends): follow friends' collections, see what they're spinning, and find records you both own.
- [Unbox](${HOME}/unbox): photograph a record shelf, let an AI assistant name the records, and add them to your collection.

## Collections to complete

- Legends genres: ${G.map(g=>g.name).join(', ')}.
${runs.map(([v,l])=>`- Runs by ${v}: ${l.join(', ')}. Own five records from a run and it goes gold.`).join('\n')}

## Addresses

- An album: ${HOME}/album/<artist-title>, for example ${HOME}/album/${encodeURIComponent((G[0]?.albums||[])[0]?.id||'')}
- A crate: ${HOME}/crates/<name>, for example ${HOME}/crates/${encodeURIComponent(slug(RN[0]?.name||''))}
- A public profile: ${HOME}/u/<discogs-name>
- Every public page: ${HOME}/sitemap.xml
`;
  return new Response(t,{headers:{'content-type':'text/plain; charset=utf-8','cache-control':'public, max-age=3600','x-content-type-options':'nosniff'}})}
