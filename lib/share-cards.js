// Link cards for what people share from their profile, the picture and words Slack, iMessage and the rest show:
//   /u/name/spin/<album>   a record they're spinning (?m=vinyl when it's on the turntable)
//   /u/name/haul/<id>      one of their hauls, read from their profile (its last 30 hauls are kept there already)
//   /u/name/certified      their wall (?r= the plaques on it, ?c= an album of theirs for the picture)
//   /u/name/hunting        what they're hunting (?r= runs with how many they own, as id.count, ?c= an album for the picture)
// Every picture is one still album cover, the same way album links get theirs. Nothing new is kept.
// A private profile gets none of this: its links show the site's own card, as before.
import {cardAlbum} from '../functions/a/[key].js';
const COV=/^https:\/\/(i\.scdn\.co|[\w-]+\.mzstatic\.com|i\.discogs\.com)\/[^\s"'<>]{1,500}$/,ID=/^[a-z0-9-]{1,60}$/,FIVE=5;
const plural=(n,w)=>`${n} ${w}${n===1?'':'s'}`,and=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' and '+l[l.length-1];
const json=async(env,u,f)=>{try{return await(await env.ASSETS.fetch(new URL(`/data/${f}.json`,u))).json()}catch{return[]}};
const named=a=>a?.title?`${a.title} by ${a.artist}`:a?.name||'';
const pic=a=>a&&COV.test(a.cover||'')?{img:a.cover,alt:`Cover of ${named(a)}`}:{};
// The album named in ?c=, for a card's picture. Only real records come back, the same ones album links know.
const lead=async(env,u)=>{const k=(u.searchParams.get('c')||'').slice(0,300);if(!k)return null;const v=new URL(u);v.searchParams.delete('c');return cardAlbum(env,v,k)};
// Plaques by id: a genre's Legends (genre-<id>) or a run.
async function plaques(env,u){const[mh,rn]=await Promise.all([json(env,u,'must-haves'),json(env,u,'runs')]),m=new Map();
  for(const g of mh)m.set('genre-'+g.id,`${g.name} Legends`);for(const r of rn)m.set(r.id,r.name);return m}

export async function shareCard(env,u,n,kind,arg){
  if(kind==='spin'){let key='';try{key=decodeURIComponent(arg||'').slice(0,300)}catch{}const a=key&&await cardAlbum(env,u,key);if(!a)return null;const v=u.searchParams.get('m')==='vinyl';
    return{t:`${n} is spinning ${named(a)}`,d:`${v?'On the turntable':'On Spotify'}${a.year?`. Released ${a.year}`:''}. See what ${n} spins on Going Gold Vinyl.`,type:'music.album',...pic(a),shared:a}}
  if(kind==='haul'){if(!ID.test(arg||'')||!env.DB)return null;let l=[];try{l=JSON.parse((await env.DB.prepare('SELECT hauls FROM profiles WHERE name=? AND private=0').bind(n).first())?.hauls||'[]')}catch{}
    const h=(Array.isArray(l)?l:[]).find(x=>x?.id===arg);if(!h||!Array.isArray(h.ps)||!h.ps.length)return null;const own=h.ps.filter(p=>p.k!=='want'),wish=h.ps.filter(p=>p.k==='want'),l2=own.length?own:wish;
    const t=own.length?`${n} ${h.src==='unbox'?'unboxed':'brought home'} ${plural(own.length,'record')}`:`${n} added ${plural(wish.length,'record')} to their wish list`;
    const first=l2.slice(0,3).map(named).filter(Boolean),more=l2.length-first.length,cert=(h.cert||[]).filter(x=>typeof x==='string').slice(0,3);
    return{t,d:`${and([...first,...more?[`${more} more`]:[]])}.${cert.length?` Certified gold: ${and(cert)}.`:''}`,...pic(l2.find(p=>COV.test(p.cover||''))||null)}}
  if(kind==='certified'||kind==='hunting'){const m=await plaques(env,u),r=(u.searchParams.get('r')||'').split(',').slice(0,12).map(x=>x.split('.')).filter(([id])=>m.has(id)),a=await lead(env,u);
    if(kind==='certified'){const l=r.map(([id])=>m.get(id));
      return{t:l.length?`${n}'s wall: ${plural(l.length,'collection')} certified gold`:`${n}'s wall on Going Gold Vinyl`,d:l.length?`Certified gold: ${and(l.slice(0,4))}${l.length>4?` and ${l.length-4} more`:''}. See ${n}'s plaques and Grail pressings on Going Gold Vinyl.`:`See ${n}'s plaques, Grail pressings and Legends on Going Gold Vinyl.`,...pic(a)}}
    const l=r.map(([id,c])=>`${m.get(id)}, ${Math.min(Math.max(+c||0,0),FIVE-1)} of ${FIVE}`);
    return{t:l.length?`${n} is hunting for ${plural(l.length,'collection')}`:`What ${n} is hunting`,d:l.length?`Closest to gold: ${l.slice(0,3).join('; ')}. See what ${n} is hunting on Going Gold Vinyl.`:`The collections ${n} is closest to finishing, on Going Gold Vinyl.`,...pic(a)}}
  return null}
