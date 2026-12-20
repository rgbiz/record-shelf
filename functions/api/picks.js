// Critics' new-album picks for Home (Rob, Dec 19): Pitchfork's latest album reviews and Bandcamp Daily's Album of the Day, from the feeds they publish for that.
// Only new music: reissues, anniversary editions, soundtracks, live and archive records are left out, and so is anything older than about two months.
// We send artist and title; the page finds each one on Apple Music (cover, year, preview), and a pick it can't find never shows.
// Kept at the edge for a day, so the feeds are read about once a day.
const say=(d,s=200,age=0)=>new Response(JSON.stringify(d),{status:s,headers:{'content-type':'application/json','cache-control':age?`public, max-age=3600, s-maxage=${age}`:'no-store','x-content-type-options':'nosniff'}});
const UA={'user-agent':'GoingGoldVinyl/1.0 (+https://goinggoldvinyl.com)',accept:'application/rss+xml, application/xml, text/xml'};
const PF='https://pitchfork.com/feed/feed-album-reviews/rss',BC='https://daily.bandcamp.com/feed';
const OLD=/\b(anniversary|reissue|remaster(ed)?|deluxe|soundtrack|score|live\b|greatest|best of|archives?|recordings,|box set|collected|volume \d|vol\. ?\d)/i,OLDDESC=/\b(reissue|archival|compilation|anthology|box set|previously unreleased|rarities)\b/i;
const tag=(x,t)=>{const m=new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`).exec(x);return m?m[1].replace(/^<!\[CDATA\[|\]\]>$/g,'').trim():''};
const ent=s=>String(s).replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&#8217;|&rsquo;/g,'’').replace(/&#8220;|&ldquo;/g,'“').replace(/&#8221;|&rdquo;/g,'”').replace(/&quot;/g,'"').replace(/&#0?39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/\s+/g,' ').trim();
const bare=s=>String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'');
const items=t=>t.split('<item').slice(1).map(x=>x.slice(0,x.indexOf('</item>')+1||undefined));
const get=async u=>{const r=await fetch(u,{headers:UA,cf:{cacheEverything:true,cacheTtl:43200}});if(!r.ok)throw Error(r.status+' '+u.slice(8,30));return r.text()};
// Pitchfork's feed gives the album title alone; the artist is in the cover picture's file name ("Artist - Album album art.jpg").
function pitchfork(x){const title=ent(tag(x,'title')),img=/<media:thumbnail[^>]*url="([^"]+)"/.exec(x)?.[1]||'';let f='';try{f=decodeURIComponent(img.split('/').pop()||'')}catch{}
  f=f.replace(/\.(jpe?g|png|webp)$/i,'').replace(/[\s_-]*(album[\s_-]*)?(art(work)?|cover)$/i,'').trim();const i=f.indexOf(' - ');if(i<1)return null;const artist=f.slice(0,i).trim(),rest=f.slice(i+3);
  if(!bare(rest).startsWith(bare(title).slice(0,12)))return null;if(OLD.test(title)||OLDDESC.test(tag(x,'description')))return null;return{artist,title,date:tag(x,'pubDate'),src:'pitchfork'}}
// Bandcamp's Album of the Day posts are titled Artist, “Album”. Lists and features have other titles and are left out.
function bandcamp(x){const m=/^(.+?), “(.+)”$/.exec(ent(tag(x,'title')));if(!m||/^various artists$/i.test(m[1])||OLD.test(m[2]))return null;return{artist:m[1].trim(),title:m[2].trim(),date:tag(x,'pubDate'),src:'bandcamp'}}
export async function onRequestGet({request:q,waitUntil}){const from=q.headers.get('sec-fetch-site');if(from&&!['same-origin','none'].includes(from))return say({error:'origin'},403);
  const key=new Request('https://cache.local/picks1'),box=caches.default;try{const hit=await box.match(key);if(hit)return hit}catch{}
  const cut=Date.now()-62*864e5,out=[],seen=new Set();
  for(const [u,f] of [[PF,pitchfork],[BC,bandcamp]]){try{for(const x of items(await get(u))){const p=f(x);if(!p||!(Date.parse(p.date)>cut))continue;const k=bare(p.artist)+'|'+bare(p.title);if(seen.has(k))continue;seen.add(k);
    out.push({artist:p.artist.slice(0,120),title:p.title.slice(0,160),date:new Date(Date.parse(p.date)).toISOString().slice(0,10),src:p.src})}}catch(e){console.error('picks: '+e.message)}}
  if(!out.length)return say({error:'busy',albums:[]},503);const res=say({albums:out},200,86400);try{waitUntil(box.put(key,res.clone()))}catch{}return res}
