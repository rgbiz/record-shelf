// New and popular albums for Home's feed (Rob, Dec 19): what people play on Apple Music now, released in the last three years.
// Two of Apple's public charts, no key: the overall most-played albums, plus the top albums in a spread of genres (alternative, rock, punk, metal,
// indie, electronic, R&B, jazz, blues, reggae), so a punk fan sees new punk and not only the overall chart.
// No genre takes over: pop, country and hip-hop each get only a few places, one album per artist, and no holiday, kids' or sleep-sound albums.
// Kept at the edge for six hours, so each visit doesn't ask again.
const say=(d,s=200,age=0)=>new Response(JSON.stringify(d),{status:s,headers:{'content-type':'application/json','cache-control':age?`public, max-age=3600, s-maxage=${age}`:'no-store','x-content-type-options':'nosniff'}});
const TOP=['https://rss.marketingtools.apple.com','https://rss.applemarketingtools.com'].map(h=>h+'/api/v2/us/music/most-played/100/albums.json');
const GENRES=[20,21,1006,1153,1004,7,15,11,2,24],ONE=g=>`https://itunes.apple.com/us/rss/topalbums/limit=25/genre=${g}/json`;
const CAP={pop:5,country:3,'hip-hop/rap':6,'k-pop':2,latin:4,christian:1,soundtrack:2},NOPE=new Set(['holiday','christmas',"children's music",'fitness & workout','spoken word','comedy','karaoke','instrumental']);
const JUNK=/\b(sleep|rain sounds|white noise|lullab\w*|christmas|xmas|merry|holiday|karaoke|relaxing|meditation)\b/i,ART=/^https:\/\/[\w-]+\.mzstatic\.com\//,AM=/^https:\/\/music\.apple\.com\//;
const get=async u=>{const r=await fetch(u,{headers:{'user-agent':'GoingGoldVinyl/1.0 (+https://goinggoldvinyl.com)',accept:'application/json'},cf:{cacheEverything:true,cacheTtl:21600}});if(!r.ok)throw Error('Apple '+r.status+' '+u.slice(8,40));return r.json()};
// Both charts come back in their own shapes; this makes them one shape (the iTunes search shape, which the page turns into records with stock()).
const fromTop=x=>({id:x?.id,name:x?.name,artist:x?.artistName,date:x?.releaseDate,genre:x?.genres?.find(y=>y?.name&&y.name!=='Music')?.name||'',art:x?.artworkUrl100,url:x?.url});
const fromOld=x=>{const L=v=>v?.label,img=[].concat(x?.['im:image']||[]).pop(),ln=[].concat(x?.link||[])[0];
  return{id:x?.id?.attributes?.['im:id'],name:L(x?.['im:name']),artist:L(x?.['im:artist']),date:L(x?.['im:releaseDate']),genre:x?.category?.attributes?.label||'',art:String(L(img)||'').replace(/\/\d+x\d+bb\./,'/100x100bb.'),url:String(ln?.attributes?.href||'').replace(/\?.*$/,'')}};
export async function onRequestGet({request:q,waitUntil}){const from=q.headers.get('sec-fetch-site');if(from&&!['same-origin','none'].includes(from))return say({error:'origin'},403);
  const key=new Request('https://cache.local/fresh3'),box=caches.default;try{const hit=await box.match(key);if(hit)return hit}catch{}
  let top=[];for(const u of TOP){try{top=(await get(u))?.feed?.results||[];if(top.length)break}catch(e){console.error('fresh: '+e.message)}}
  const bad=[],old=await Promise.all(GENRES.map(g=>get(ONE(g)).then(d=>[].concat(d?.feed?.entry||[]).map(fromOld)).catch(e=>(bad.push(String(e.message).slice(0,80)),[]))));
  // Overall chart first, then the genre charts taken in turn, so each genre gets its best few in before any gets its tenth.
  const l=top.map(fromTop),most=Math.max(0,...old.map(x=>x.length));for(let i=0;i<most;i++)for(const x of old)if(x[i])l.push(x[i]);
  if(!l.length)return say({error:'busy',albums:[]},503);
  const cut=Date.now()-3*365*864e5,n={},seen=new Set(),who=new Set(),out=[];
  for(const x of l){if(!x.id||!/^\d{1,12}$/.test(String(x.id))||!x.name||!x.artist||seen.has(String(x.id)))continue;seen.add(String(x.id));const t=Date.parse(x.date||'');if(!(t>cut))continue;
    const g=String(x.genre).toLowerCase(),a=String(x.artist).toLowerCase().split(/ & |, | feat\. /)[0].trim();
    if(NOPE.has(g)||JUNK.test(x.name)||/^various artists$/.test(a)||who.has(a))continue;const cap=CAP[g];if(cap!=null&&(n[g]=(n[g]||0)+1)>cap)continue;who.add(a);
    out.push({collectionId:+x.id,collectionName:String(x.name).slice(0,200),artistName:String(x.artist).slice(0,200),releaseDate:x.date,primaryGenreName:String(x.genre).slice(0,60),artworkUrl100:ART.test(x.art||'')?x.art:'',collectionViewUrl:AM.test(x.url||'')?x.url:''})}
  const res=say({albums:out,from:{top:top.length,genres:old.map(x=>x.length),bad}},200,out.length?21600:0);if(out.length)try{waitUntil(box.put(key,res.clone()))}catch{}return res}
