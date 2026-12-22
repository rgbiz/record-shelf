/* THROWAWAY MOCK, reverted right after screenshots. Big cover beside the player; ?v=empty shows Home with nothing on. */
(function wait(){const nhd=document.getElementById('nhd'),info=document.getElementById('info');
  if(!document.getElementById('npgo')||!rack||!nhd.querySelector('.nside')||!info.querySelector('p'))return setTimeout(wait,200);
  const empty=new URLSearchParams(location.search).get('v')==='empty',room=document.querySelector('.room'),el=id=>{const d=document.createElement('div');d.id=id;return d},top=el('mtop'),art=el('mart'),btn=el('mbtn'),bar=document.getElementById('dock');
  const left=el('mleft');left.append(art);room.prepend(top,left,btn);document.body.classList.add('mpk');
  if(empty){document.body.classList.add('mempty');document.getElementById('npgo').remove();document.getElementById('rec').classList.remove('in');paint('#e8391f','#ffffff');
    top.innerHTML='<h2>Nothing on yet. Start with a classic.</h2>';
    const pick=['Rock','Pop','Jazz','Hip-Hop'].map(n=>crates.find(x=>x.name===n)?.five?.[0]).filter(Boolean),l=pick.length>2?pick:crates.filter(x=>x.five).slice(0,4).map(x=>x.five[0]);art.innerHTML='<div class="crates">'+crateTile({id:'m',name:'Start here',bg:'#ffcf3f',ink:'#241600'},l,'')+'</div>';rack=null;setTimeout(oneMini,300);
    btn.innerHTML='<button class="btn" type="button">Flip through it</button><button class="btn o" type="button">Surprise me</button>';
    document.getElementById('deck').insertAdjacentHTML('beforeend','<span class="mpick">Pick a record</span>');
    const nav=document.getElementById('onav'),home=nav.querySelector('.og');home.insertAdjacentHTML('afterend','<div class="og"><button data-t="disc"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M15.5 8.500l-2 5-5 2 2-5z"/></svg><span>Discover</span></button></div>');
    nav.querySelectorAll('.og>button').forEach(b=>b.setAttribute('aria-current',String(b.dataset.t==='browse')));return}
  document.getElementById('npgo').remove();top.append(...nhd.querySelector('.nside').children);btn.append(...nhd.querySelector('.nhw').children);art.innerHTML=cover(rack,'wrap');left.append(btn,bar);
  const card=document.createElement('div');card.className='mcard';card.innerHTML='<h3>About this record</h3>';
  while(info.firstElementChild&&(info.firstElementChild.tagName==='P'||/src/.test(info.firstElementChild.className)))card.append(info.firstElementChild);info.prepend(card);
  setTimeout(()=>facts(rack).then(()=>{bar.innerHTML=`<iframe title="Spotify player" width="100%" height="80" frameborder="0" src="https://open.spotify.com/embed/album/${rack.spotify}"></iframe>`;oneMini()}),900)})();
