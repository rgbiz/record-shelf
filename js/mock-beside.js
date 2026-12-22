/* THROWAWAY MOCK, reverted right after screenshots. ?v=a: Spotify beside the player. ?v=b: big cover beside it, slim Spotify bar under. */
(function wait(){const deck=document.getElementById('deck'),nhd=document.getElementById('nhd');
  if(!document.getElementById('npgo')||!rack||!nhd.querySelector('.nside'))return setTimeout(wait,200);
  const v=new URLSearchParams(location.search).get('v')==='b'?'b':'a',room=document.querySelector('.room'),rig=document.getElementById('rig'),wide=matchMedia('(min-width:861px)').matches;
  const el=id=>{const d=document.createElement('div');d.id=id;return d},art=el('mart'),right=el('mright'),row=el('mrow'),top=el('mtop'),btn=el('mbtn'),bar=el('mbar');
  top.append(...nhd.querySelector('.nside').children);btn.append(...nhd.querySelector('.nhw').children);
  row.append(top,btn);right.append(rig,row);room.prepend(art,right);if(v==='b')room.append(bar);
  document.body.classList.add('mbeside');
  const frame=h=>`<iframe title="Spotify player" width="100%" height="${h}" frameborder="0" src="https://open.spotify.com/embed/album/${rack.spotify}"></iframe>`;
  if(v==='b'){art.innerHTML=cover(rack,'wrap');if(wide)for(let i=0;i<8;i++){const c=Math.round(right.scrollHeight&&[...right.children].reduce((n,x)=>n+x.offsetHeight,12));room.style.setProperty('grid-template-columns',c+'px minmax(0,1fr)','important')}}
  setTimeout(()=>facts(rack).then(()=>{
    if(v==='b'){bar.innerHTML=frame(80);return}
    const h=wide?Math.max(352,[...right.children].reduce((n,x)=>n+x.offsetHeight,12)):352;art.innerHTML=frame(h)}),900)})();
