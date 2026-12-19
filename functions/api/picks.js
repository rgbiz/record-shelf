// Critics' new-album picks for Home (Rob, Dec 19): Pitchfork's Best New Albums and Bandcamp Daily's Album of the Day, from the feeds they publish.
// Each pick is matched to its Apple Music album (cover, year, preview) and kept at the edge for a day, so the page does no lookups.
const say=(d,s=200,age=0)=>new Response(JSON.stringify(d),{status:s,headers:{'content-type':'application/json','cache-control':age?`public, max-age=3600, s-maxage=${age}`:'no-store','x-content-type-options':'nosniff'}});
const UA={'user-agent':'GoingGoldVinyl/1.0 (+https://goinggoldvinyl.com)'};
const FEEDS=[['pitchfork','https://pitchfork.com/feed/feed-best-new-albums/rss'],['pitchfork','https://pitchfork.com/rss/reviews/best/albums/'],['bandcamp','https://daily.bandcamp.com/feed']];
const tag=(x,t)=>{const m=new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`).exec(x);return m?m[1].replace(/^<!\[CDATA\[|\]\]>$/g,'').trim():''},ent=s=>s.replace(/&amp;/g,'&').replace(/&#8217;|&rsquo;/g,'’').replace(/&#8220;|&#8221;|&ldquo;|&rdquo;|&quot;/g,'"').replace(/&#039;|&#39;/g,"'").replace(/<[^>]+>/g,'').trim();
export async function onRequestGet({request:q}){const from=q.headers.get('sec-fetch-site');if(from&&!['same-origin','none'].includes(from))return say({error:'origin'},403);
  const out=[],dbg=[];
  for(const [src,u] of FEEDS){try{const r=await fetch(u,{headers:UA,cf:{cacheEverything:true,cacheTtl:86400}});const t=await r.text();const items=t.split('<item').slice(1);dbg.push({src,u,status:r.status,n:items.length,titles:items.slice(0,6).map(x=>ent(tag(x,'title')))})}catch(e){dbg.push({src,u,err:String(e.message).slice(0,80)})}}
  try{const r=await fetch('https://itunes.apple.com/search?entity=album&limit=1&term='+encodeURIComponent('fiddlehead between the richness'),{headers:UA});dbg.push({itunes:r.status})}catch(e){dbg.push({itunes:String(e.message)})}
  return say({albums:out,dbg})}
