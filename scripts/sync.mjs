// Reads the public Discogs collection named in config.json and writes data/library.json.
// Also looks up any missing Spotify cover. No keys or logins needed. Private notes are never saved.
import {readFile,writeFile} from 'node:fs/promises';
const API=process.env.DISCOGS_API||'https://api.discogs.com', APPLE=process.env.APPLE_API||'https://itunes.apple.com', OEMBED=process.env.OEMBED_API||'https://open.spotify.com/oembed';
// Discogs wants a token even for public collections. It is read from the DISCOGS_TOKEN repo secret.
const TOKEN=(process.env.DISCOGS_TOKEN||'').trim();
const UA={'User-Agent':'GoingGold/1.0 +https://github.com/rgbiz/record-shelf'};
const load=async f=>JSON.parse(await readFile(new URL('../'+f,import.meta.url),'utf8'));
const save=(f,d)=>writeFile(new URL('../'+f,import.meta.url),JSON.stringify(d,null,1)+'\n');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function get(url,tries=4){
  for(let i=1;;i++){
    const r=await fetch(url,{headers:TOKEN&&url.startsWith(API+'/')?{...UA,Authorization:'Discogs token='+TOKEN}:UA});
    if(r.ok) return r.json();
    if((r.status===429||r.status>=500)&&i<tries){await wait(process.env.FAST?5:i*15000);continue}
    const why=(await r.text()).replace(/\s+/g,' ').slice(0,300);
    throw Object.assign(new Error(`${r.status} from ${new URL(url).host}: ${why}`),{status:r.status});
  }
}
export const cleanArtist=a=>a.map(x=>(x.anv||x.name).replace(/\s\(\d+\)$/,'').replace(/^(.*), The$/,'The $1')+(x.join?(x.join===','?', ':` ${x.join} `):'')).join('').trim();
// Discogs' own photo of the sleeve, the backup when Spotify and Apple have no cover.
const art=b=>/^https:\/\/i\.discogs\.com\//.test(b.cover_image||'')?{art:b.cover_image}:{};
async function library(){
  const user=(await load('config.json')).discogsUsername.trim();
  if(!user){console.log('No Discogs username yet, so the library stays as it is.');return}
  if(!TOKEN){console.log('::notice::No DISCOGS_TOKEN secret yet, so the library stays as it was last saved.');return}
  const seen=new Map(); let page=1,pages=1,skipped=0;
  do{
    const d=await get(`${API}/users/${encodeURIComponent(user)}/collection/folders/0/releases?per_page=100&page=${page}&sort=added&sort_order=desc`);
    pages=d.pagination.pages;
    for(const r of d.releases){
      const b=r.basic_information;
      if(!b.formats?.some(f=>f.name==='Vinyl')){skipped++;continue}
      const key=b.master_id||'r'+b.id;
      if(!seen.has(key)) seen.set(key,{artist:cleanArtist(b.artists),title:b.title,year:b.year||null,format:b.formats.map(f=>f.text).filter(Boolean).join(', '),styles:[...(b.styles||[]),...(b.genres||[])],label:(b.labels?.[0]?.name||'').replace(/\s\(\d+\)$/,''),cat:(b.labels?.[0]?.catno||'').replace(/^none$/i,''),...art(b)});
    }
    if(++page<=pages) await wait(process.env.FAST?0:2600);
  }while(page<=pages);
  const records=[...seen.values()];
  if(!records.length) throw new Error('Discogs returned no vinyl, so the last good library was kept.');
  const old=await load('data/library.json');
  if(JSON.stringify(old.records)!==JSON.stringify(records)) await save('data/library.json',{updated:new Date().toISOString(),records});
  console.log(`${records.length} records on the shelf, ${skipped} non-vinyl skipped.`);
}
async function wants(){
  const user=(await load('config.json')).discogsUsername.trim(); if(!user||!TOKEN) return;
  const out=[]; let page=1,pages=1;
  do{
    const d=await get(`${API}/users/${encodeURIComponent(user)}/wants?per_page=100&page=${page}`);
    pages=d.pagination.pages;
    for(const r of d.wants){const b=r.basic_information; out.push({artist:cleanArtist(b.artists),title:b.title,year:b.year||null,styles:[...(b.styles||[]),...(b.genres||[])],...art(b)})}
    if(++page<=pages) await wait(process.env.FAST?0:1200);
  }while(page<=pages);
  await save('data/wants.json',out); console.log(`${out.length} on the wish list.`);
}
async function covers(){
  const have=await load('data/covers.json'), extras=await load('data/extras.json');
  const want=[...(await load('data/must-haves.json')).flatMap(g=>g.albums),...Object.values(extras)].filter(a=>a.spotify&&!a.cover&&!have[a.spotify]);
  let n=0;
  for(const a of want) try{have[a.spotify]=(await get(`${OEMBED}?url=https://open.spotify.com/${a.spotify.includes(':')?a.spotify.replace(':','/'):'album/'+a.spotify}`,2)).thumbnail_url;n++}catch(e){console.warn('No cover for',a.title||a.spotify,e.message)}
  if(n) await save('data/covers.json',have);
  console.log(`${n} covers added.`);
}
// Covers for records Spotify doesn't have, such as new wants, come from Apple's free catalog.
const plain=s=>s.normalize('NFKD').toLowerCase().replace(/ - (single|ep)$/,'').replace(/[([].*?[)\]]/g,' ').replace(/&/g,' and ').replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/^the /,'');
async function apple(){
  const extras=await load('data/extras.json'),known=new Set([...Object.keys(extras).filter(k=>extras[k].spotify),...(await load('data/must-haves.json')).flatMap(g=>g.albums.map(a=>a.artist+'|'+a.title))].map(k=>k.split('|').map(plain).join('|')));
  const have=await load('data/apple.json').catch(()=>({})),rows=[...(await load('data/library.json')).records,...await load('data/wants.json')];let n=0;
  for(const r of rows){const k=r.artist+'|'+r.title;if(have[k]||known.has(plain(r.artist)+'|'+plain(r.title)))continue;
    try{const d=await get(`${APPLE}/search?country=US&entity=album&limit=15&term=${encodeURIComponent(r.artist+' '+r.title)}`,2),m=d.results.find(x=>plain(x.artistName)===plain(r.artist)&&plain(x.collectionName)===plain(r.title));
      if(m){have[k]={id:m.collectionId,cover:m.artworkUrl100.replace('100x100','600x600')};n++}}catch(e){console.warn('No Apple match for',r.title,e.message)}
    await wait(process.env.FAST?0:3200)}
  if(n)await save('data/apple.json',have);console.log(`${n} records matched on Apple Music.`);
}
await covers();
try{await library();await wants()}catch(e){
  console.error(e.status===404?'No Discogs user with that name.':'Discogs sync failed: '+e.message);
  process.exitCode=1; // data/library.json keeps its last good copy
}
try{await apple()}catch(e){console.warn('Apple lookup skipped:',e.message)}
