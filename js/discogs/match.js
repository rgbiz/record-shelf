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
  mxRel=r=>({id:r.id,year:String(r.year||''),country:r.country||'',label:r.label?.[0]||'',cat:r.catno||'',format:(r.format||[]).join(', '),
    // Discogs' answer already says how each pressing looks: its color note ("Clear w/ Black Splatter"), how many records, and how many members own one.
    note:(r.formats||[]).map(f=>f.text).filter(Boolean).join(', '),qty:(r.formats||[]).filter(f=>f.name==='Vinyl').reduce((s,f)=>s+(+f.qty||1),0),own:+r.community?.have||0,master:+r.master_id||0});
// How a pressing looks, for the picker: its record color, and the marks that set it apart (numbered, limited, two records, promo or unofficial).
// Plain means a standard black copy with nothing special: the one most people mean, and the one picked when nobody chooses (Rob, Dec 20).
const pLook=v=>{const f=String(v?.format||''),t=[v?.note,f].filter(Boolean).join(', '),p=pressing(t);
  return{p,num:/\bnumbered\b/i.test(f),ltd:/\blimited\b/i.test(f),two:(v?.qty||0)>=2||/\b[2-9]\s*x\s*(lp|vinyl)\b/i.test(f)||(f.match(/\bLP\b/g)||[]).length>=2,
    odd:/\b(promo|test pressing|unofficial|white label|mispress|misprint)\b/i.test(f),get plain(){return this.p===BLACK&&!this.num&&!this.ltd&&!this.odd&&!this.two},
    get key(){return[this.p.name.toLowerCase(),this.num,this.ltd,this.two,this.odd].join('|')}}};
// The standard pressing goes first, since a save with no pick takes the first: the main pressing if it's plain, otherwise the plain one most members own.
const stdFirst=l=>{if(!l.length||pLook(l[0]).plain)return l;let b=-1;l.forEach((v,i)=>{if(pLook(v).plain&&(b<0||(v.own||0)>(l[b].own||0)))b=i});if(b<0)b=l.findIndex(v=>!pLook(v).odd);if(b>0)l.unshift(...l.splice(b,1));return l};
// A loose match, only when nothing matched exactly: Discogs' name is the start of ours and what's left over is edition words or a year,
// like "… Child 2022 Remaster". The different-album words still have to agree, so "X (Live)" never becomes "X".
const mxLoose=(r,a)=>{if(!mxBy(r,a))return false;const h=mxCore(String(r.title).split(' - ').slice(1).join(' - '));if(!h||mxDiff(r.title)!==mxDiff(a.title))return false;
  const fill=x=>x.split(' ').length<=4&&(mxEd(x)||/^(\d{4}|\d+(st|nd|rd|th))( |$)/.test(x)),near=(x,y)=>x===y||x.startsWith(y+' ')&&fill(x.slice(y.length).trim());
  // Either name can carry the extra words: ours ("… Child 2022 Remaster") or Discogs' ("… Child Remastered").
  return[mxCore(a.title),mxCore(mxCut(a.title)||a.title)].some(t=>t&&(near(t,h)||near(h,t)))};
// The searches to try, in order: the name as it is, without the extras, the same wider, the part before a colon, then the first of two artists.
const mxLooks=a=>{const names=mxNames(a),q={artist:a.artist},c=mxCut(a.title)||names[0],f=mxFirst(a);
  return[{...q,title:names[0]},...c!==names[0]?[{...q,title:c}]:[],{...q,title:c,wide:1},...names.filter(n=>n!==names[0]&&n!==c).map(title=>({...q,title})),...f&&norm(f)!==norm(a.artist)?[{artist:f,title:c}]:[]]};
async function pressings(a){const names=mxNames(a),tried=new Set();let novinyl=false;
  // Each search in turn, and each album it matches, until one has vinyl. At most four albums are opened, so a miss stays quick.
  for(const s of mxLooks(a)){if(tried.size>=4)break;const d=await ds('find',{...s,artist:mxQ(s.artist),title:mxQ(s.title)});for(const m of mxHits(d,a,s.title)){if(tried.has(m.id)||tried.size>=4)continue;tried.add(m.id);
      try{return await verOf(m.id)}catch(e){if(e.code!=='novinyl'&&e.code!=='none')throw e;novinyl=true}}}
  // No album with vinyl: look for vinyl releases by name. The earliest comes first, like the original pressing would.
  for(const title of names.slice(0,2)){const l=mxHits(await ds('find',{artist:mxQ(a.artist),title:mxQ(title),release:1}),a,title).map(mxRel);
    if(l.length)return stdFirst(l.sort((x,y)=>(x.year||'9999').localeCompare(y.year||'9999')).filter((x,i,s)=>s.findIndex(y=>y.id===x.id)===i))}
  // Still nothing: when every vinyl release Discogs finds for this artist is one album whose name starts ours, that's the album. It's found,
  // and the standard pressing is picked like any other, with no question (Rob, Dec 20: the Norma Jean search found it but still asked).
  const d=await ds('find',{artist:mxQ(a.artist),title:mxQ(mxCut(a.title)||a.title),release:1}),mine=(d.results||[]).filter(r=>mxBy(r,a)),ok=mine.filter(r=>mxLoose(r,a));
  if(ok.length&&ok.length===mine.length&&new Set(ok.map(r=>mxCore(String(r.title).split(' - ').slice(1).join(' - ')))).size===1)
    return stdFirst(ok.map(mxRel).sort((x,y)=>(x.year||'9999').localeCompare(y.year||'9999')));
  throw oops(novinyl?'novinyl':'none')}
// The album page's Pressings and Credits find their Discogs album the same way saving does. The first match with vinyl wins; with none, the first match.
async function masterOf(a){const tried=new Set();let first=null;
  for(const s of mxLooks(a)){if(tried.size>=4)break;const d=await ds('find',{...s,artist:mxQ(s.artist),title:mxQ(s.title)});for(const m of mxHits(d,a,s.title)){if(tried.has(m.id)||tried.size>=4)continue;tried.add(m.id);first??=m.id;
      if(((await ds('versions',{id:m.id})).versions||[]).length)return m.id}}
  return first}
// The vinyl pressings of one Discogs album. The main pressing comes first when it's on vinyl, otherwise the earliest one that is.
async function verOf(id,main){const v=await ds('versions',{id}),l=(v.versions||[]).map(x=>({id:x.id,year:String(x.released||'').slice(0,4),country:x.country||'',label:x.label||'',cat:x.catno||'',format:x.format||'',own:+x.stats?.community?.in_collection||0,note:''}));if(!l.length)throw oops('novinyl');
  main??=await ds('master',{id});const i=l.findIndex(x=>x.id===main.main_release);if(i>0)l.unshift(...l.splice(i,1));else if(i<0)l.sort((x,y)=>(x.year||'9999').localeCompare(y.year||'9999'));return stdFirst(l)}
// When a name still can't be matched, the person picks it from what Discogs has: vinyl releases for the words they search, by this artist first.
async function discogsLook(a,words){const w=String(words||'').trim().slice(0,120)||mxCut(a.title)||a.title,seen=new Set(),out=[];
  const add=(l,mine)=>{for(const r of l||[]){if(seen.has(r.id))continue;if(mine&&!mxBy(r,a))continue;seen.add(r.id);const[n,...t]=String(r.title).split(' - ');out.push({...mxRel(r),name:t.join(' - ')||n,by:n.replace(/\s\(\d+\)$/,'').replace(/\*$/,'')})}};
  const q={artist:mxQ(a.artist)||mxQ(w),title:mxQ(w)||mxQ(a.title),release:1};add((await ds('find',q)).results,true);if(out.length<3)add((await ds('find',{...q,wide:1})).results,false);return out.slice(0,20)}
