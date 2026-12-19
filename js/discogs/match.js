// Finding an album on Discogs from the name Spotify or Apple gave it, and its vinyl pressings.
// Streaming names carry extras Discogs doesn't use, like "(Deluxe Edition)", "[Remastered]" or " - 2011 Remaster". Discogs search wants every word
// to be there, so a search with those words finds nothing. The search tries the name as it is, then without the extras, then the part before a
// colon or dash ("…: The Anthology"). A name like "(Taylor's Version)" is the album itself and stays.
// Every album that matches by artist and name gets a turn, and the first one with vinyl wins. With none, it looks for vinyl releases directly,
// so a record Discogs has on vinyl doesn't fail just because one album page came back without its vinyl.
const MX='deluxe|expanded|anniversary|remaster(?:ed)?|reissue|bonus|edition|explicit|clean',
  mxCut=t=>String(t).replace(new RegExp(`\\s*[([][^)\\]]*\\b(?:${MX})\\b[^)\\]]*[)\\]]`,'gi'),'').replace(new RegExp(`\\s+[-–]\\s+[^-–]*\\b(?:${MX})\\b[^-–]*$`,'i'),'').replace(/\s+/g,' ').trim(),
  mxCore=x=>bare(String(x).replace(/[([].*?[)\]]/g,' ')),
  mxNames=a=>{const t=String(a.title||'').trim(),c=mxCut(t)||t,p=c.replace(/\s*(:|\s[-–]\s).*$/,'').trim();return[...new Set([t,c,p].filter(Boolean))]},
  mxBy=(r,a)=>{const[n]=String(r.title).split(' - ');return same(n.replace(/\s\(\d+\)$/,'').replace(/\*$/,''),a.artist)},
  mxHits=(d,a,t0)=>(d.results||[]).filter(r=>mxBy(r,a)&&mxCore(String(r.title).split(' - ').slice(1).join(' - '))===mxCore(t0)),
  mxRel=r=>({id:r.id,year:String(r.year||''),country:r.country||'',label:r.label?.[0]||'',cat:r.catno||'',format:(r.format||[]).join(', ')});
async function pressings(a){const names=mxNames(a),q={artist:a.artist},tried=new Set();let novinyl=false;
  // Each search in turn, and each album it matches, until one has vinyl. At most four albums are opened, so a miss stays quick.
  const c=mxCut(a.title)||names[0],looks=[{...q,title:names[0]},...c!==names[0]?[{...q,title:c}]:[],{...q,title:c,wide:1},...names.filter(n=>n!==names[0]&&n!==c).map(title=>({...q,title}))];
  for(const s of looks){if(tried.size>=4)break;const d=await ds('find',s);for(const m of mxHits(d,a,s.title)){if(tried.has(m.id)||tried.size>=4)continue;tried.add(m.id);
      try{return await verOf(m.id)}catch(e){if(e.code!=='novinyl'&&e.code!=='none')throw e;novinyl=true}}}
  // No album with vinyl: look for vinyl releases by name. The earliest comes first, like the original pressing would.
  for(const title of names.slice(0,2)){const l=mxHits(await ds('find',{...q,title,release:1}),a,title).map(mxRel);
    if(l.length)return l.sort((x,y)=>(x.year||'9999').localeCompare(y.year||'9999')).filter((x,i,s)=>s.findIndex(y=>y.id===x.id)===i)}
  throw oops(novinyl?'novinyl':'none')}
// The vinyl pressings of one Discogs album. The main pressing comes first when it's on vinyl, otherwise the earliest one that is.
async function verOf(id,main){const v=await ds('versions',{id}),l=(v.versions||[]).map(x=>({id:x.id,year:String(x.released||'').slice(0,4),country:x.country||'',label:x.label||'',cat:x.catno||'',format:x.format||'',own:+x.stats?.community?.in_collection||0}));if(!l.length)throw oops('novinyl');
  main??=await ds('master',{id});const i=l.findIndex(x=>x.id===main.main_release);if(i>0)l.unshift(...l.splice(i,1));else if(i<0)l.sort((x,y)=>(x.year||'9999').localeCompare(y.year||'9999'));return l}
// When a name still can't be matched, the person picks it from what Discogs has: vinyl releases for the words they search, by this artist first.
async function discogsLook(a,words){const w=String(words||'').trim().slice(0,120)||mxCut(a.title)||a.title,seen=new Set(),out=[];
  const add=(l,mine)=>{for(const r of l||[]){if(seen.has(r.id))continue;if(mine&&!mxBy(r,a))continue;seen.add(r.id);const[n,...t]=String(r.title).split(' - ');out.push({...mxRel(r),name:t.join(' - ')||n,by:n.replace(/\s\(\d+\)$/,'').replace(/\*$/,'')})}};
  add((await ds('find',{artist:a.artist,title:w,release:1})).results,true);if(out.length<3)add((await ds('find',{artist:a.artist,title:w,release:1,wide:1})).results,false);return out.slice(0,20)}
