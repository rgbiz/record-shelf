// One-off: style tags for every record in our own lists (Legends, runs and Grails), from MusicBrainz's open data (CC0), into data/styles.json.
// Home's For you reads them so The Distillers (punk, street punk) and From Autumn to Ashes (post-hardcore, screamo) count as different tastes.
// Run it again only when the lists change: node scripts/styles.mjs   (one ask a record, at the pace MusicBrainz asks for; it waits and retries when MusicBrainz says it's busy).
// It keeps what's already in the file and only looks up records that aren't there yet. Nothing on the live site ever calls MusicBrainz.
import fs from 'node:fs';
const ROOT=new URL('..',import.meta.url).pathname,OUT=ROOT+'data/styles.json',UA='GoingGoldVinyl/1.0 ( https://goinggoldvinyl.com )';
// The same norm and slug as js/core/records.js, so the ids match the site's.
const norm=s=>String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s*[([][^)\]]*(deluxe|edition|anniversary|remaster|reissue|expanded)[^)\]]*[)\]]/g,'').replace(/&/g,' and ').replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/^the /,''),slug=s=>norm(s).replace(/ /g,'-');
const read=f=>JSON.parse(fs.readFileSync(ROOT+f,'utf8')),wait=ms=>new Promise(r=>setTimeout(r,ms));
const list=new Map();for(const g of read('data/must-haves.json'))for(const a of g.albums)list.set(a.id,a);
for(const x of read('data/runs.json'))for(const a of x.albums||[])if(![...list.values()].some(b=>norm(b.artist)===norm(a.artist)&&norm(b.title)===norm(a.title)))list.set(slug(a.artist+' '+a.title),a);
for(const a of read('data/platinum.json'))if(![...list.values()].some(b=>norm(b.artist)===norm(a.artist)&&norm(b.title)===norm(a.title)))list.set(slug(a.artist+' '+a.title),a);
const got=fs.existsSync(OUT)?read('data/styles.json'):{};
async function mb(path,txt){for(let i=0;i<15;i++){await wait(1200+Math.min(i,4)*800);const r=await fetch('https://musicbrainz.org/ws/2/'+path,{headers:{'user-agent':UA,accept:'application/json'}});if(r.status===503||r.status===429)continue;if(!r.ok)throw Error(r.status+' '+path);if(txt)return r.text();const j=await r.json();if(j.error)continue;return j}throw Error('busy '+path)}
const q=s=>'"'+String(s).replace(/[\\"]/g,' ').replace(/\s*[([].*?[)\]]/g,'').trim()+'"';
// MusicBrainz's own list of genre names, so a record's community tags keep only real genres and styles (not "seen live" or "british").
const GENRES=new Set((await mb('genre/all?fmt=txt',1)).split('\n').map(x=>x.trim().toLowerCase()).filter(Boolean));
let n=0,miss=0;for(const[id,a]of list){if(got[id])continue;n++;
  try{const s=await mb(`release-group/?fmt=json&limit=5&query=${encodeURIComponent(`artist:${q(a.artist)} AND releasegroup:${q(a.title)}`)}`),hit=(s['release-groups']||[]).find(r=>r.score>=85&&norm(r.title)===norm(String(a.title).replace(/\s*[([].*?[)\]]/g,'')))||(s['release-groups']||[]).find(r=>r.score>=95);
    if(!hit){miss++;got[id]=[];continue}
    const l=(hit.tags||[]).sort((x,y)=>y.count-x.count).map(t=>t.name.toLowerCase().trim()).filter((x,i,l)=>GENRES.has(x)&&l.indexOf(x)===i).slice(0,8);
    got[id]=l;if(!l.length)miss++}catch(e){console.warn(id,e.message)}
  if(n%20===0){fs.writeFileSync(OUT,JSON.stringify(got,null,0)+'\n');console.log(`${n} looked up, ${miss} with no styles`)}}
const sorted=Object.fromEntries(Object.entries(got).sort(([x],[y])=>x.localeCompare(y)));fs.writeFileSync(OUT,JSON.stringify(sorted,null,0).replace(/\],"/g,'],\n"')+'\n');console.log(`Done: ${Object.keys(sorted).length} records, ${Object.values(sorted).filter(l=>!l.length).length} with no styles.`);
