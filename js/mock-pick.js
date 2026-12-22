/* THROWAWAY MOCK, reverted right after screenshots. Big cover beside the player; ?v=empty shows Home with nothing on. */
(function wait(){const nhd=document.getElementById('nhd'),info=document.getElementById('info');
  if(!document.getElementById('npgo')||!rack||!nhd.querySelector('.nside')||!info.querySelector('p'))return setTimeout(wait,200);
  const empty=new URLSearchParams(location.search).get('v')==='empty',room=document.querySelector('.room'),el=id=>{const d=document.createElement('div');d.id=id;return d},top=el('mtop'),art=el('mart'),btn=el('mbtn'),bar=el('mslim');
  room.prepend(top,art,btn);document.body.classList.add('mpk');
  if(empty){document.body.classList.add('mempty');document.getElementById('npgo').remove();document.getElementById('rec').classList.remove('in');paint('#e8391f','#ffffff');
    top.innerHTML='<h2>Nothing on yet. Pull one from a crate.</h2>';
    const c=crates.find(x=>x.name==='Jazz')||crates.find(x=>x.five);art.innerHTML='<div class="crates">'+crateTile({id:'m',name:c.name,bg:c.bg,ink:c.ink,five:c.five},c.five,'Today’s crate')+'</div>';
    btn.innerHTML='<button class="btn" type="button">Flip through it</button><button class="btn o" type="button">Surprise me</button>';
    document.getElementById('deck').insertAdjacentHTML('beforeend','<span class="mpick">Pick a record</span>');
    const nav=document.getElementById('onav'),home=nav.querySelector('.og');home.insertAdjacentHTML('afterend','<div class="og"><button data-t="disc"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M15.5 8.500l-2 5-5 2 2-5z"/></svg><span>Discover</span></button></div>');
    nav.querySelectorAll('.og>button').forEach(b=>b.setAttribute('aria-current',String(b.dataset.t==='browse')));return}
  top.append(...nhd.querySelector('.nside').children);btn.append(...nhd.querySelector('.nhw').children);art.innerHTML=cover(rack,'wrap');room.append(bar);
  const card=document.createElement('div');card.className='mcard';card.innerHTML='<h3>About this record</h3>';
  while(info.firstElementChild&&(info.firstElementChild.tagName==='P'||/src/.test(info.firstElementChild.className)))card.append(info.firstElementChild);info.prepend(card);
  setTimeout(()=>facts(rack).then(()=>{bar.innerHTML=`<iframe title="Spotify player" width="100%" height="80" frameborder="0" src="https://open.spotify.com/embed/album/${rack.spotify}"></iframe>`}),900)})();
