// Finding an album on Discogs from the name Spotify or Apple gave it, and its vinyl pressings.
// Streaming names carry extras Discogs doesn't use, like "(Deluxe Edition)", "[Remastered]" or " - 2011 Remaster". Discogs search wants every word
// to be there, so a search with those words finds nothing. The search tries the name as it is, then without the extras, then the part before a
// colon or dash ("…: The Anthology"). A name like "(Taylor's Version)" is the album itself and stays.
// Every album that matches by artist and name gets a turn, and the first one with vinyl wins. With none, it looks for vinyl releases directly,
// so a record Discogs has on vinyl doesn't fail just because one album page came back without its vinyl.
const MX='deluxe|expanded|anniversary|remaster(?:ed)?|reissue|bonus|edition|explicit|clean|mono|stereo|special|collector[\'’]?s|legacy|japan(?:ese)?',
  // Words that make a different album, not another edition of it. A match has to have the same ones: "Red" is not "Red (Taylor's Version)", and "X (Live)" is not "X".
  MXD=/\b(live|taylor[\'’]?s version|remix(?:es|ed)?|acoustic|demos?|instrumentals?|unplugged|karaoke|re-?recorded|reimagined)\b/gi,
  mxEd=b=>new RegExp(`\\b(?:${MX})\\b`,'i').test(b)||/\bversion\b/i.test(b)&&!/['’]s version/i.test(b),
  mxCut=t=>String(t).replace(/\s*[([]([^)\]]*)[)\]]/g,(m,b)=>mxEd(b)&&!new RegExp(MXD.source,'i').test(b)?'':m).replace(/\s+[-–]\s+([^-–]*)$/,(m,b)=>mxEd(b)&&!new RegExp(MXD.source,'i').test(b)?'':m).replace(/\s+/g,' ').trim(),
  mxCore=x=>bare(String(x).replace(/[([].*?[)\]]/g,' ')),
  mxDiff=t=>[...new Set((String(t).toLowerCase().replace(/’/g,"'").match(MXD)||[]).map(w=>w.replace(/[\s'-]/g,'').replace(/^remix.*/,'remix').replace(/^demos$/,'demo').replace(/^instrumentals$/,'instrumental')))].sort().join(),
  // Brackets and other search symbols are taken out of what is sent to Discogs: its search reads them as commands, not words.
  mxQ=s=>String(s).replace(/[()[\]{}"“”:!?^~*\\/]+/g,' ').replace(/\s+/g,' ').trim(),
  mxNames=a=>{const t=String(a.title||'').trim(),c=mxCut(t)||t,p=c.replace(/\s*(:|\s[-–]\s).*$/,'').trim();return[...new Set([t,c,p].filter(Boolean))]},
  mxFirst=a=>String(a.artist||'').split(/\s+(?:&|and|feat\.?|ft\.?|with|x)\s+|,\s*/i)[0].trim(),
  mxBy=(r,a)=>{const[n]=String(r.title).split(' - ');return same(n.replace(/\s\(\d+\)$/,'').replace(/\*$/,''),a.artist)},
  mxIn=(r,t0,a)=>{const h=String(r.title).split(' - ').slice(1).join(' - '),c=mxCore(t0);return(mxCore(h)===c||mxCore(h.replace(/\s*:\s.*$/,''))===c)&&mxDiff(h)===mxDiff(a.title)},
  // The ones that match by artist and name, best first: the more of the name's own bracket words a title shares, the earlier it comes.
  mxHits=(d,a,t0)=>{const w=(String(a.title).match(/[([]([^)\]]*)[)\]]/g)||[]).join(' ').toLowerCase().match(/[a-z0-9]{3,}/g)||[],sc=r=>w.filter(x=>String(r.title).toLowerCase().includes(x)).length;
    return(d.results||[]).filter(r=>mxBy(r,a)&&mxIn(r,t0,a)).map((r,i)=>[r,sc(r),i]).sort((x,y)=>y[1]-x[1]||x[2]-y[2]).map(x=>x[0])},
  mxRel=r=>({id:r.id,year:String(r.year||''),country:r.country||'',label:r.label?.[0]||'',cat:r.catno||'',format:(r.format||[]).join(', ')});
// The searches to try, in order: the name as it is, without the extras, the same wider, the part before a colon, then the first of two artists.
const mxLooks=a=>{const names=mxNames(a),q={artist:a.artist},c=mxCut(a.title)||names[0],f=mxFirst(a);
  return[{...q,title:names[0]},...c!==names[0]?[{...q,title:c}]:[],{...q,title:c,wide:1},...names.filter(n=>n!==names[0]&&n!==c).map(title=>({...q,title})),...f&&norm(f)!==norm(a.artist)?[{artist:f,title:c}]:[]]};
async function pressings(a){const names=mxNames(a),tried=new Set();let novinyl=false;
  // Each search in turn, and each album it matches, until one has vinyl. At most four albums are opened, so a miss stays quick.
  for(const s of mxLooks(a)){if(tried.size>=4)break;const d=await ds('find',{...s,artist:mxQ(s.artist),title:mxQ(s.title)});for(const m of mxHits(d,a,s.title)){if(tried.has(m.id)||tried.size>=4)continue;tried.add(m.id);
      try{return await verOf(m.id)}catch(e){if(e.code!=='novinyl'&&e.code!=='none')throw e;novinyl=true}}}
  // No album with vinyl: look for vinyl releases by name. The earliest comes first, like the original pressing would.
  for(const title of names.slice(0,2)){const l=mxHits(await ds('find',{artist:mxQ(a.artist),title:mxQ(title),release:1}),a,title).map(mxRel);
    if(l.length)return l.sort((x,y)=>(x.year||'9999').localeCompare(y.year||'9999')).filter((x,i,s)=>s.findIndex(y=>y.id===x.id)===i)}
  throw oops(novinyl?'novinyl':'none')}
// The album page's Pressings and Credits find their Discogs album the same way saving does. The first match with vinyl wins; with none, the first match.
async function masterOf(a){const tried=new Set();let first=null;
  for(const s of mxLooks(a)){if(tried.size>=4)break;const d=await ds('find',{...s,artist:mxQ(s.artist),title:mxQ(s.title)});for(const m of mxHits(d,a,s.title)){if(tried.has(m.id)||tried.size>=4)continue;tried.add(m.id);first??=m.id;
      if(((await ds('versions',{id:m.id})).versions||[]).length)return m.id}}
  return first}
// The vinyl pressings of one Discogs album. The main pressing comes first when it's on vinyl, otherwise the earliest one that is.
async function verOf(id,main){const v=await ds('versions',{id}),l=(v.versions||[]).map(x=>({id:x.id,year:String(x.released||'').slice(0,4),country:x.country||'',label:x.label||'',cat:x.catno||'',format:x.format||'',own:+x.stats?.community?.in_collection||0}));if(!l.length)throw oops('novinyl');
  main??=await ds('master',{id});const i=l.findIndex(x=>x.id===main.main_release);if(i>0)l.unshift(...l.splice(i,1));else if(i<0)l.sort((x,y)=>(x.year||'9999').localeCompare(y.year||'9999'));return l}
// When a name still can't be matched, the person picks it from what Discogs has: vinyl releases for the words they search, by this artist first.
async function discogsLook(a,words){const w=String(words||'').trim().slice(0,120)||mxCut(a.title)||a.title,seen=new Set(),out=[];
  const add=(l,mine)=>{for(const r of l||[]){if(seen.has(r.id))continue;if(mine&&!mxBy(r,a))continue;seen.add(r.id);const[n,...t]=String(r.title).split(' - ');out.push({...mxRel(r),name:t.join(' - ')||n,by:n.replace(/\s\(\d+\)$/,'').replace(/\*$/,'')})}};
  const q={artist:mxQ(a.artist)||mxQ(w),title:mxQ(w)||mxQ(a.title),release:1};add((await ds('find',q)).results,true);if(out.length<3)add((await ds('find',{...q,wide:1})).results,false);return out.slice(0,20)}
