// New and popular albums for Home's feed (Rob, Dec 19): what people play on Apple Music now, released in the last three years.
// Apple's public most-played chart, no key. The genre charts (punk, metal and more) are read by the page itself (fyFreshGet in for-you.js),
// because Apple turns away server requests for those.
// No genre takes over: pop, country and hip-hop each get only a few places, one album per artist, and no holiday, kids' or sleep-sound albums.
// Kept at the edge for six hours, so each visit doesn't ask again.
const say=(d,s=200,age=0)=>new Response(JSON.stringify(d),{status:s,headers:{'content-type':'application/json','cache-control':age?`public, max-age=3600, s-maxage=${age}`:'no-store','x-content-type-options':'nosniff'}});
const TOP=['https://rss.marketingtools.apple.com','https://rss.applemarketingtools.com'].map(h=>h+'/api/v2/us/music/most-played/100/albums.json');
const CAP={pop:5,country:3,'hip-hop/rap':6,'k-pop':2,latin:4,christian:1,soundtrack:2},NOPE=new Set(['holiday','christmas',"children's music",'fitness & workout','spoken word','comedy','karaoke','instrumental']);
const JUNK=/\b(sleep|rain sounds|white noise|lullab\w*|christmas|xmas|merry|holiday|karaoke|relaxing|meditation|tour|in concert|unplugged|live (at|from|in|on))\b/i,ART=/^https:\/\/[\w-]+\.mzstatic\.com\//,AM=/^https:\/\/music\.apple\.com\//;
const get=async u=>{const r=await fetch(u,{headers:{'user-agent':'GoingGoldVinyl/1.0 (+https://goinggoldvinyl.com)',accept:'application/json'},cf:{cacheEverything:true,cacheTtl:21600}});if(!r.ok)throw Error('Apple '+r.status+' '+u.slice(8,40));return r.json()};
// The chart's shape, made into the iTunes search shape, which the page turns into records with stock().
const fromTop=x=>({id:x?.id,name:x?.name,artist:x?.artistName,date:x?.releaseDate,genre:x?.genres?.find(y=>y?.name&&y.name!=='Music')?.name||'',art:x?.artworkUrl100,url:x?.url});
export async function onRequestGet({request:q,waitUntil}){const from=q.headers.get('sec-fetch-site');if(from&&!['same-origin','none'].includes(from))return say({error:'origin'},403);
  const key=new Request('https://cache.local/fresh5'),box=caches.default;try{const hit=await box.match(key);if(hit)return hit}catch{}
  let top=[];for(const u of TOP){try{top=(await get(u))?.feed?.results||[];if(top.length)break}catch(e){console.error('fresh: '+e.message)}}
    const l=top.map(fromTop);
  if(!l.length)return say({error:'busy',albums:[]},503);
  const cut=Date.now()-3*365*864e5,n={},seen=new Set(),who=new Set(),out=[];
  for(const x of l){if(!x.id||!/^\d{1,12}$/.test(String(x.id))||!x.name||!x.artist||seen.has(String(x.id)))continue;seen.add(String(x.id));const t=Date.parse(x.date||'');if(!(t>cut))continue;
    const g=String(x.genre).toLowerCase(),a=String(x.artist).toLowerCase().split(/ & |, | feat\. /)[0].trim();
    if(NOPE.has(g)||JUNK.test(x.name)||/^various artists$/.test(a)||who.has(a))continue;const cap=CAP[g];if(cap!=null&&(n[g]=(n[g]||0)+1)>cap)continue;who.add(a);
    out.push({collectionId:+x.id,collectionName:String(x.name).slice(0,200),artistName:String(x.artist).slice(0,200),releaseDate:x.date,primaryGenreName:String(x.genre).slice(0,60),artworkUrl100:ART.test(x.art||'')?x.art:'',collectionViewUrl:AM.test(x.url||'')?x.url:''})}
  const res=say({albums:out},200,out.length?21600:0);if(out.length)try{waitUntil(box.put(key,res.clone()))}catch{}return res}
