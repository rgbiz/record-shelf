// New and popular albums for Home's feed (Rob, Dec 19): what's most played on Apple Music right now, released in the last three years.
// No single genre takes over: pop, country and hip-hop each get only a few places, so new artists from everywhere get a look.
// Apple's own public chart, no key. Kept at the edge for six hours, so each visit doesn't ask again.
const say=(d,s=200,age=0)=>new Response(JSON.stringify(d),{status:s,headers:{'content-type':'application/json','cache-control':age?`public, max-age=3600, s-maxage=${age}`:'no-store','x-content-type-options':'nosniff'}});
const FEEDS=['https://rss.marketingtools.apple.com','https://rss.applemarketingtools.com'].map(h=>h+'/api/v2/us/music/most-played/100/albums.json'),CAP={pop:5,country:3,'hip-hop/rap':6,'k-pop':2,christian:1},ART=/^https:\/\/[\w-]+\.mzstatic\.com\//;
export async function onRequestGet({request:q,waitUntil}){const from=q.headers.get('sec-fetch-site');if(from&&!['same-origin','none'].includes(from))return say({error:'origin'},403);
  const key=new Request('https://cache.local/fresh1'),box=caches.default;try{const hit=await box.match(key);if(hit)return hit}catch{}
  let l=[];for(const u of FEEDS){try{const r=await fetch(u,{cf:{cacheEverything:true,cacheTtl:21600}});if(!r.ok)throw Error('Apple '+r.status);l=(await r.json())?.feed?.results||[];if(l.length)break}catch(e){console.error('fresh: '+e.message)}}if(!l.length)return say({error:'busy',albums:[]},503);
  const cut=Date.now()-3*365*864e5,n={},out=[];
  for(const x of l){if(!x?.id||!/^\d{1,12}$/.test(String(x.id))||!x.name||!x.artistName)continue;const t=Date.parse(x.releaseDate||'');if(!(t>cut))continue;
    const g=String(x.genres?.find(y=>y?.name&&y.name!=='Music')?.name||'').toLowerCase(),cap=CAP[g];if(cap!=null&&(n[g]=(n[g]||0)+1)>cap)continue;
    out.push({collectionId:+x.id,collectionName:String(x.name).slice(0,200),artistName:String(x.artistName).slice(0,200),releaseDate:x.releaseDate,primaryGenreName:x.genres?.find(y=>y?.name&&y.name!=='Music')?.name||'',artworkUrl100:ART.test(x.artworkUrl100||'')?x.artworkUrl100:'',collectionViewUrl:/^https:\/\/music\.apple\.com\//.test(x.url||'')?x.url:''})}
  const res=say({albums:out},200,out.length?21600:0);if(out.length)try{waitUntil(box.put(key,res.clone()))}catch{}return res}
