// Past Discogs days worked out on the server, for the daily Discogs check (helper/daily.js reads Discogs, functions/api/daily saves).
// It turns someone's newest Discogs records and wish list into the same days their own browser posts when they open the site
// (js/core/start.js builds the albums, js/friends/friends.js groups them). tests/daily.mjs keeps pastDays here and there the same.
export const norm=s=>String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s*[([][^)\]]*(deluxe|edition|anniversary|remaster|reissue|expanded)[^)\]]*[)\]]/g,'').replace(/&/g,' and ').replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/^the /,'');
const slug=s=>norm(s).replace(/ /g,'-'),keys=a=>[a.artist,...a.alias?.artists||[]].flatMap(x=>[a.title,...a.alias?.titles||[]].map(t=>norm(x)+'|'+norm(t)));
const credited=a=>(a||[]).map(x=>String(x?.anv||x?.name||'').replace(/\s\(\d+\)$/,'').replace(/^(.*), The$/,'The $1')+(x?.join?(x.join===','?', ':` ${x.join} `):'')).join('').trim();
// A Grail pressing: the same test as isPlat in js/core/records.js.
const isPlat=(a,r)=>!!a.plat&&!!r&&(!!a.plat.discogs&&+r.id===+a.plat.discogs||!/unofficial/i.test(r.tags||'')&&(!a.plat.pressed||+r.year===a.plat.pressed)&&new RegExp(a.plat.match,'i').test([r.format,r.tags,r.label,r.cat,'.'].join(' ')));
// One Discogs collection or wish list item, the way js/discogs/discogs.js reads it.
export const rowOf=x=>{const b=x?.basic_information||{};return{id:b.id,artist:credited(b.artists),title:String(b.title||''),year:b.year||null,vinyl:(b.formats||[]).some(f=>f?.name==='Vinyl'),format:(b.formats||[]).map(f=>f?.text).filter(Boolean).join(', '),tags:(b.formats||[]).flatMap(f=>f?.descriptions||[]).join(', '),label:String(b.labels?.[0]?.name||'').replace(/\s\(\d+\)$/,''),cat:String(b.labels?.[0]?.catno||'').replace(/^none$/i,''),art:/^https:\/\/i\.discogs\.com\//.test(b.cover_image||'')?b.cover_image:'',added:typeof x?.date_added==='string'?x.date_added.slice(0,40):''}};

// The albums behind the rows, with the ids the site uses: a Legend, run or Grail album keeps its own id, anything else is named from artist and title.
// data is the site's own lists: must-haves, runs, platinum (the Grails) and extras.
export function albumsFrom({G=[],RN=[],PT=[],X={}},records=[],wants=[]){const idx=new Map(),all=new Map(),ex=new Map(Object.entries(X||{}).map(([k,v])=>[k.split('|').map(norm).join('|'),v]));
  const put=a=>{all.set(a.id,a);for(const k of keys(a))if(!idx.has(k))idx.set(k,a);return a};
  for(const g of G)for(const a of g.albums||[])put({...a,cover:a.cover||''});
  const meet=a=>{for(const k of keys(a))if(idx.has(k))return idx.get(k);const id=slug(a.artist+' '+a.title);if(all.has(id))return all.get(id);const e=ex.get(norm(a.artist)+'|'+norm(a.title))||{};return put({...a,id,cover:e.cover||a.cover||''})};
  for(const r of RN)for(const a of r.albums||[])meet(a);
  for(const{artist,title,year,cover,spotify,alias,...f}of PT){const a=meet({artist,title,year,cover:cover||'',alias});a.plat=f}
  const one=r=>{const k=norm(r.artist)+'|'+norm(r.title);let a=idx.get(k);if(!a){const x=ex.get(k)||{};a={id:slug(r.artist+' '+r.title),artist:r.artist,title:r.title,year:r.year,cover:x.cover||r.art||''};all.set(a.id,a);idx.set(k,a)}return a};
  const have=records.filter(r=>r.vinyl&&r.artist&&r.title).map(r=>{const a=one(r);a.platinum||=isPlat(a,r);return[a,r.added]});
  const want=wants.filter(r=>r.artist&&r.title).map(r=>[one(r),r.added]);
  return{have,want}}

// Same as pastDays in js/friends/friends.js (tests/daily.mjs checks it). The server works in UTC, so a day here is a UTC day.
export const CATDAY=25;export function pastDays(have,want,hs,now=Date.now()){const near=new Map(),out=[],day=t=>{const d=new Date(t);return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
  for(const h of hs||[])for(const p of h?.ps||[])if(p?.id)(near.get(p.id)||near.set(p.id,[]).get(p.id)).push(+h.at||0);
  for(const[k,l]of[['have',have],['want',want]]){const by=new Map();for(const[a,s]of l||[]){const t=Date.parse(s||'');if(!a?.id||!(t>0)||t>now+864e5||(near.get(a.id)||[]).some(x=>Math.abs(x-t)<1728e5))continue;const d=day(t);let e=by.get(d);if(!e)by.set(d,e={at:t,ids:new Set(),l:[]});e.at=Math.max(e.at,t);if(!e.ids.has(a.id)){e.ids.add(a.id);e.l.push(a)}}
    for(const[d,e]of by){const n=e.l.length,cat=n>=CATDAY;out.push({id:`dg-${k}-${d}`,at:e.at,src:'discogs',day:1,n,cat,ps:e.l.slice(0,cat?60:100).map(a=>({id:a.id,artist:a.artist||'',title:a.title||'',year:a.year||null,cover:/^https:/.test(a.cover||'')?a.cover:'',k,f:k==='have'?(a.platinum?'plat':a.category?'legend':''):''}))})}}
  return out.sort((a,b)=>b.at-a.at).slice(0,40)}

// Puts the days the daily check just worked out together with the days already saved for that person.
// since says, for have and want, how far back Discogs gave us their adds: 0 for everything, the time of the oldest add we read, or null
// when we didn't read it at all. Saved days from before that time stay; anything newer comes from what we just read, so a record they've
// since taken off Discogs goes too. The oldest day we read may be cut short; if a saved copy of that same day has more, the saved one stays.
export function mergeDays(fresh,old,since={have:null,want:null}){const out=[];
  for(const k of['have','want']){const f=fresh.filter(d=>d.id.startsWith('dg-'+k+'-')),o=(old||[]).filter(d=>typeof d?.id==='string'&&d.id.startsWith('dg-'+k+'-')),s=since[k];
    if(s===null||s===undefined){out.push(...o);continue}
    const was=new Map(o.map(d=>[d.id,d]));out.push(...f.map(d=>s&&was.get(d.id)?.n>d.n?was.get(d.id):d),...o.filter(d=>s&&(+d.at||0)<s&&!f.some(x=>x.id===d.id)))}
  return out.sort((a,b)=>b.at-a.at).slice(0,20).map(h=>({...h,ps:h.ps.slice(0,30)}))}
