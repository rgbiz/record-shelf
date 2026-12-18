// Bakes vinyl side maps (which songs are on side A, B, C...) for the Legends and Platinum albums into data/sides.json,
// so those records flip without asking Discogs while someone listens. Run by hand, rarely, from the "Sides" workflow:
//   node scripts/build-sides.mjs > sides.json
// No keys: MusicBrainz finds each album's Discogs master link, Discogs' public pages give the tracklist, and when Discogs
// has nothing usable the MusicBrainz vinyl release is read instead. Both are asked slowly, the way they ask to be asked.
import {readFileSync} from 'node:fs';
const UA='GoingGoldVinyl/1.0 ( https://goinggoldvinyl.com )',wait=ms=>new Promise(f=>setTimeout(f,ms)),log=(...a)=>console.error(...a);
const norm=s=>String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[([].*?[)\]]/g,' ').replace(/&/g,' and ').replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/^the /,'');
let lastMB=0,lastDC=0;
async function get(url,gap,which){for(let n=0;n<4;n++){const since=Date.now()-(which==='mb'?lastMB:lastDC);if(since<gap)await wait(gap-since);which==='mb'?lastMB=Date.now():lastDC=Date.now();
  const r=await fetch(url,{headers:{'User-Agent':UA,Accept:'application/json'}});if(r.status===429||r.status===503){log('  slow down',r.status);await wait(65e3);continue}if(r.status===404)return null;if(!r.ok)throw Error(r.status+' '+url);return r.json()}return null}
const mb=p=>get('https://musicbrainz.org/ws/2/'+p+(p.includes('?')?'&':'?')+'fmt=json',1100,'mb'),dc=p=>get('https://api.discogs.com'+p,2600,'dc');
// Same reading as the site's pressings lookup: positions like A1, B2 grouped by their letters. A CD's 1, 2, 3 gives nothing.
const sidesOf=list=>{const o=[];for(const t of list||[]){if(t.type_&&t.type_!=='track')continue;const m=/^([A-Z]{1,2})\d*[a-z]?$/i.exec(String(t.position||'').trim().replace(/^\d+-/,''));if(!m)return null;const s=m[1].toUpperCase(),l=o.at(-1),n=String(t.title||'').trim().slice(0,200);if(l?.s===s)l.t.push(n);else o.push({s,t:[n]})}return o.length>1?o.slice(0,12):null};
async function fromDiscogs(master){const m=await dc('/masters/'+master);if(!m)return null;let s=m.main_release?sidesOf((await dc('/releases/'+m.main_release))?.tracklist):null;
  if(!s){const v=await dc(`/masters/${master}/versions?format=Vinyl&per_page=25&sort=released&sort_order=asc`);for(const x of(v?.versions||[]).filter(x=>/\bLP\b/.test(x.format||'')&&!/promo|test/i.test(x.format||'')).slice(0,2)){s=sidesOf((await dc('/releases/'+x.id))?.tracklist);if(s)break}}return s}
async function groupOf(artist,title){const q=`releasegroup:"${title.replace(/"/g,'')}" AND artist:"${artist.replace(/"/g,'')}"`,d=await mb('release-group/?limit=10&query='+encodeURIComponent(q));
  return(d?.['release-groups']||[]).find(g=>norm(g.title)===norm(title)&&norm((g['artist-credit']||[]).map(c=>c.name+(c.joinphrase||'')).join(''))===norm(artist))||(d?.['release-groups']||[]).find(g=>norm(g.title)===norm(title))}
async function fromMB(group){const d=await mb(`release?release-group=${group}&inc=media&limit=50`);const vinyl=(d?.releases||[]).filter(r=>(r.media||[]).length&&r.media.every(m=>/vinyl/i.test(m.format||''))).sort((a,b)=>String(a.date||'9').localeCompare(String(b.date||'9')));
  for(const r of vinyl.slice(0,3)){const x=await mb(`release/${r.id}?inc=recordings`),list=(x?.media||[]).flatMap(m=>(m.tracks||[]).map(t=>({position:t.number,title:t.title})));const s=sidesOf(list);if(s)return s}return null}
const legends=JSON.parse(readFileSync('data/must-haves.json','utf8')),platinum=JSON.parse(readFileSync('data/platinum.json','utf8'));
const todo=[...(Array.isArray(legends)?legends:legends.genres).flatMap(g=>g.albums.map(a=>({artist:a.artist,title:a.title}))),...platinum.map(a=>({artist:a.artist,title:a.title,release:a.discogs}))];
const seen=new Set(),out={},miss=[];let i=0;
for(const a of todo){const k=a.artist+'|'+a.title;if(seen.has(k))continue;seen.add(k);i++;let s=null,master=null,src='';
  try{if(a.release){const r=await dc('/releases/'+a.release);master=r?.master_id||null;s=sidesOf(r?.tracklist);if(s)src='discogs'}
    let g=null;if(!s){g=await groupOf(a.artist,a.title);if(g&&!master){const x=await mb(`release-group/${g.id}?inc=url-rels`);master=+((x?.relations||[]).map(r=>/discogs\.com\/master\/(\d+)/.exec(r.url?.resource||'')).find(Boolean)?.[1])||null}}
    if(!s&&master){s=await fromDiscogs(master);if(s)src='discogs'}
    if(!s&&g){s=await fromMB(g.id);if(s)src='musicbrainz'}}catch(e){log('  error',e.message)}
  if(s)out[k]={...master&&{master},src,sides:s};else miss.push(k);log(`${i}. ${s?'ok '+s.map(x=>x.s).join(''):'none'} ${k}`)}
log(`\n${Object.keys(out).length} with sides, ${miss.length} without:\n`+miss.join('\n'));
process.stdout.write(JSON.stringify(out)+'\n');
