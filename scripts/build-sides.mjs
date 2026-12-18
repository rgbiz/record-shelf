// Bakes vinyl side maps (which songs are on side A, B, C...) for the Legends and Platinum albums into data/sides.json,
// so those records flip without asking anyone while someone listens. Run by hand, rarely, from the "Sides" workflow:
//   node scripts/build-sides.mjs > sides.json      (PARTS=4 PART=0..3 splits the list across machines; ONLY_MISSING=1 for just the misses)
// No keys. MusicBrainz is the main source: its vinyl releases number tracks by side (A1, A2, B1...). The earliest official
// 12-inch pressing is read, so a later 45 rpm or deluxe reissue doesn't move the sides. Discogs is tried first only for the
// Platinum records that name an exact Discogs pressing, and only while Discogs answers without a key (it stopped doing so in 2026).
// Both are asked slowly, the way they ask to be asked.
import {readFileSync} from 'node:fs';
const UA='GoingGoldVinyl/1.0 ( https://goinggoldvinyl.com )',wait=ms=>new Promise(f=>setTimeout(f,ms)),log=(...a)=>console.error(...a);
const norm=s=>String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[([].*?[)\]]/g,' ').replace(/&/g,' and ').replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/^the /,'');
let lastMB=0,lastDC=0,discogsOpen=true,slow=0;
async function get(url,gap,which){for(let n=0;n<10;n++){const since=Date.now()-(which==='mb'?lastMB:lastDC);if(since<gap)await wait(gap-since);which==='mb'?lastMB=Date.now():lastDC=Date.now();
  let r;try{r=await fetch(url,{headers:{'User-Agent':UA,Accept:'application/json'}})}catch(e){log('  network',e.message);await wait(5e3);continue}
  if(r.status===429||r.status===503){slow++;await wait(2500+Math.random()*2500);continue}if(r.status===404)return null;
  if(which==='dc'&&(r.status===401||r.status===403)){discogsOpen=false;log('  Discogs wants a key now; reading MusicBrainz only');return null}
  if(!r.ok){log('  ',r.status,url);return null}return r.json()}return null}
const mb=p=>get('https://musicbrainz.org/ws/2/'+p+(p.includes('?')?'&':'?')+'fmt=json',1100,'mb'),dc=p=>discogsOpen?get('https://api.discogs.com'+p,2600,'dc'):null;
// Positions like A1, B2 grouped by their letters. A CD's 1, 2, 3 gives nothing. A box that starts each disc again at A
// (A B, A B, A B) is lettered on: A to F.
const sidesOf=list=>{const o=[];for(const t of list||[]){if(t.type_&&t.type_!=='track')continue;const m=/^([A-Z])\d*[a-z]?$/i.exec(String(t.position||'').trim().replace(/^\d+-/,''));if(!m)return null;const s=m[1].toUpperCase(),l=o.at(-1),n=String(t.title||'').trim().slice(0,200);if(l?.s===s)l.t.push(n);else o.push({s,t:[n]})}
  if(new Set(o.map(x=>x.s)).size<o.length)o.forEach((x,k)=>x.s='ABCDEFGHIJKL'[k]);return o.length>1&&o.length<=12?o:null};
const q=s=>String(s).replace(/["\\]/g,' ');
async function groupOf(artist,title){const d=await mb('release-group/?limit=15&query='+encodeURIComponent(`releasegroup:"${q(title)}" AND artist:"${q(artist)}"`)),l=(d?.['release-groups']||[]).filter(g=>norm(g.title)===norm(title)).sort((a,b)=>(b.title===title)-(a.title===title)||(b.count||0)-(a.count||0));
  const who=g=>norm((g['artist-credit']||[]).map(c=>c.name+(c.joinphrase||'')).join('')),album=g=>g['primary-type']==='Album'&&!(g['secondary-types']||[]).some(t=>/compilation|live|remix|soundtrack/i.test(t));
  // Exact title first (so 1989 isn't Taylor's Version), then the group with the most releases: a stray bootleg group can share the title.
  return l.find(g=>who(g)===norm(artist)&&album(g))||l.find(g=>who(g)===norm(artist))||l.find(album)||null}
// The fewest discs first (so a deluxe box doesn't beat the plain double LP), then the earliest official vinyl pressing that numbers its
// tracks by side. One browse brings the first 50 pressings with their track lists. A big album can have 50 CDs before any vinyl,
// so when that finds nothing, a search asks for the vinyl pressings alone and those are read one by one.
const date=r=>String(r.date||'9999'),isLP=r=>r.status!=='Promotion'&&r.status!=='Bootleg'&&(r.media||[]).length&&r.media.length<=4&&r.media.every(m=>/vinyl/i.test(m.format||'')&&!/7"/.test(m.format||''));
const order=(a,b)=>a.media.length-b.media.length||(a.status==='Official'?0:1)-(b.status==='Official'?0:1)||date(a).localeCompare(date(b));
const tracks=x=>(x?.media||[]).flatMap(m=>(m.tracks||[]).map(t=>({position:t.number,title:t.title})));
async function fromMB(group){const full=await mb(`release?release-group=${group}&inc=media+recordings&limit=50`);
  for(const r of (full?.releases||[]).filter(isLP).sort(order)){if(!r.media.every(m=>m.tracks))continue;const s=sidesOf(tracks(r));if(s)return{sides:s,mbid:r.id,year:date(r).slice(0,4)}}
  const d=await mb('release/?limit=50&query='+encodeURIComponent(`rgid:${group} AND format:Vinyl`)),seen=new Set((full?.releases||[]).map(r=>r.id));
  const lp=(d?.releases||[]).filter(r=>!seen.has(r.id)&&isLP(r)).sort(order);
  for(const r of lp.slice(0,6)){const s=sidesOf(tracks(await mb(`release/${r.id}?inc=recordings`)));if(s)return{sides:s,mbid:r.id,year:date(r).slice(0,4)}}return null}
async function fromDiscogs(release){const r=await dc('/releases/'+release),s=sidesOf(r?.tracklist);return s?{sides:s,release:+release,master:r.master_id||undefined}:null}
const legends=JSON.parse(readFileSync('data/must-haves.json','utf8')),platinum=JSON.parse(readFileSync('data/platinum.json','utf8'));
const todo=[...(Array.isArray(legends)?legends:legends.genres).flatMap(g=>g.albums.map(a=>({artist:a.artist,title:a.title,also:a.hear}))),...platinum.map(a=>({artist:a.artist,title:a.title,release:a.discogs}))];
const PARTS=+process.env.PARTS||1,PART=+process.env.PART||0;
// ONLY_MISSING=1 skips the records data/sides.json already has, to try the misses again.
const have=process.env.ONLY_MISSING==='1'?JSON.parse(readFileSync('data/sides.json','utf8')):{};
const seen=new Set(Object.keys(have)),out={},miss=[];let i=0,j=-1;
for(const a of todo){const k=a.artist+'|'+a.title;if(seen.has(k))continue;seen.add(k);if(++j%PARTS!==PART)continue;i++;let got=null,src='';
  try{if(a.release){got=await fromDiscogs(a.release);if(got)src='discogs'}
    if(!got)for(const[ar,ti]of[[a.artist,a.title],a.also&&[a.also.artist,a.also.title]].filter(Boolean)){const g=await groupOf(ar,ti);if(!g)continue;got=await fromMB(g.id);if(got){src='musicbrainz';break}}}
  catch(e){log('  error',e.message)}
  if(got)out[k]={src,...got};else miss.push(k);log(`${i}. ${got?'ok '+got.sides.map(x=>x.s+x.t.length).join(' '):'none'}  ${k}`)
  // Every 25 albums the run so far goes into the log too, so a run that stops early still leaves what it found.
  if(i%25===0)log('SIDESPART '+Buffer.from(JSON.stringify(out)).toString('base64'))}
log(`\n${Object.keys(out).length} with sides, ${miss.length} without, ${slow} slow-downs:\n`+miss.join('\n'));
process.stdout.write(JSON.stringify(out)+'\n');
