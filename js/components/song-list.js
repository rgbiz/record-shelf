// The songs under the player, above About this record. With Discogs connected they're split into the record's sides, from your own
// pressing when you have one, otherwise the album's main release on Discogs. Signed out, or with no sides listed there, it's one plain list.
const songName=n=>String(n).replace(/\s*[([](feat|ft)\.[^)\]]*[)\]]/i,'');
const SIDES=new Map();
// Discogs writes a track's place as A1, B2, C: the letters are the side. Anything else (a CD's 1, 2, 3) means there are no sides to show.
function sidesFrom(list){const out=[];for(const t of list||[]){if(t.type_==='heading')continue;const pos=t.position||t.sub_tracks?.[0]?.position||'',m=/^([A-Z])(\1?)-?\d{0,2}(\.?[a-z])?$/.exec(pos);if(!m){if(!pos&&t.type_!=='track')continue;return null}
    const n=m[1]+m[2];let side=out.find(x=>x.n===n);if(!side)out.push(side={n,songs:[]});side.songs.push({p:pos.replace(/\.?[a-z]$/,''),name:t.title,time:/^\d+(:\d\d)+$/.test(t.duration||'')?t.duration:''})}
  return out.length>1?out:null}
async function findSides(a){let l=null;if(a.rid)l=sidesFrom((await ds('release',{id:a.rid})).tracklist);if(l)return l;
  const id=a.master||a.umaster||await masterOf(a);if(!id)return null;const m=await ds('master',{id});
  return m.main_release?sidesFrom((await ds('release',{id:m.main_release})).tracklist):null}
// Asked once per record per visit. A failed look-up is forgotten, so the next visit to the record asks again.
function sidesFill(a){if(!me||SIDES.has(a.id))return;SIDES.set(a.id,null);findSides(a).then(l=>{SIDES.set(a.id,l);if(l)songsPaint(a)}).catch(()=>SIDES.delete(a.id))}
// Discogs often has no song lengths, so Spotify's fill the gaps, matched by name.
function sidesHTML(a,sides){const d=TRK.get(a.id),sp=d?.spotify?.tracks?.length?d.spotify.tracks:d?.songs||[],key=n=>vkey(songName(n)),timeOf=s=>{if(s.time)return s.time;const x=sp.find(x=>key(x.name)===key(s.name));return x?.ms?mmss(x.ms):''};
  const all=sides.flatMap(x=>x.songs),times=all.map(timeOf),secs=times.every(Boolean)?times.reduce((n,t)=>n+t.split(':').reduce((v,p)=>v*60+ +p,0),0):0;
  return`<p class="itot">${all.length} songs${secs?` · ${Math.round(secs/60)} min`:''}</p><div class="msplit">${sides.map(x=>`<div><h4>Side ${esc(x.n)}</h4><ol class="itl">${x.songs.map(s=>{const t=timeOf(s);return`<li data-p="${esc(s.p)}"><span>${esc(songName(s.name))}</span>${t?`<small>${esc(t)}</small>`:''}</li>`}).join('')}</ol></div>`).join('')}</div>`}
const songsHTML=a=>{const s=me&&SIDES.get(a.id);return`<h3>Songs</h3>${s?sidesHTML(a,s):trackHTML(a,1)}`};
function songsPaint(a){const c=$('#info .msongs');if(c&&c.dataset.a===a.id)c.innerHTML=songsHTML(a)}
function songsCard(el,a){const c=document.createElement('div');c.className='mcard msongs';c.dataset.a=a.id;c.innerHTML=songsHTML(a);el.prepend(c);trackFill(a);sidesFill(a)}
