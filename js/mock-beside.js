/* THROWAWAY MOCK, reverted right after screenshots. ?v=a: Spotify beside the player. ?v=b: big cover beside it, slim Spotify bar under. */
(function wait(){const deck=document.getElementById('deck'),nhd=document.getElementById('nhd');
  if(!document.getElementById('npgo')||!rack||!nhd.querySelector('.nside'))return setTimeout(wait,200);
  const v=new URLSearchParams(location.search).get('v')==='b'?'b':'a',room=document.querySelector('.room'),wide=matchMedia('(min-width:861px)').matches;
  const el=id=>{const d=document.createElement('div');d.id=id;return d},left=el('mleft'),top=el('mtop'),art=el('mart'),btn=el('mbtn'),bar=el('mbar');
  top.append(...nhd.querySelector('.nside').children);btn.append(...nhd.querySelector('.nhw').children);
  left.append(top,art,btn);room.prepend(left);if(v==='b')room.append(bar);
  document.body.classList.add('mbeside',v==='a'?'mA':'mB');
  if(v==='b')art.innerHTML=cover(rack,'wrap');
  const frame=h=>`<iframe title="Spotify player" width="100%" height="${h}" frameborder="0" src="https://open.spotify.com/embed/album/${rack.spotify}"></iframe>`;
  setTimeout(()=>facts(rack).then(()=>{
    if(v==='b'){bar.innerHTML=frame(80);return}
    const h=wide?Math.max(152,Math.round(deck.getBoundingClientRect().height-top.offsetHeight-btn.offsetHeight-24)):352;art.innerHTML=frame(h)}),900)})();
