// Deck sounds: a gold knob drawn on the turntable that turns the deck's own sounds (needle drop, crackle, lift) on or off.
// It never touches the music. The ⓘ under its label opens the shared popover: hover on a computer, tap on a phone.
// Drawn in the deck's own coordinates (1000 x 720), so it scales with the turntable and looks like part of it.
const DKS_T='Deck sounds',DKS_LINE="The turntable's own sounds: the needle drop, crackle and lift. Your music isn't touched. With them off, the music starts right away.";
const DKS_ART=`<defs><radialGradient id="dkgold" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="#fff1b8"/><stop offset=".45" stop-color="#ffcf3f"/><stop offset="1" stop-color="#c9930f"/></radialGradient></defs>
  <circle cx="66" cy="62" r="13" fill="#f1ede4"/><circle cx="84" cy="88" r="43" fill="#d9d3c6"/><circle cx="84" cy="90" r="36" fill="#0002"/>
  <g fill="#b8860b">${Array.from({length:24},(_,i)=>`<rect x="82.5" y="51" width="3" height="6" rx="1" transform="rotate(${i*15} 84 88)"/>`).join('')}</g>
  <circle cx="84" cy="88" r="33" fill="url(#dkgold)" stroke="#a87708" stroke-width="2"/><circle cx="84" cy="88" r="22" fill="none" stroke="#fff4" stroke-width="2"/>
  <g class="dkp" style="transform-origin:84px 88px"><path d="M84 86V61" stroke="#241600" stroke-width="7" stroke-linecap="round"/></g><circle class="dkled" cx="128" cy="44" r="6"/>
  <g class="dkt"><text x="40" y="38" text-anchor="middle">OFF</text><text x="128" y="28" text-anchor="middle">ON</text><text class="dkt1" x="84" y="160" text-anchor="middle">DECK SOUNDS</text></g>`;
const dksPos=(x,y,w,h)=>`left:${x/10}%;top:${y/7.2}%`+(w?`;width:${w/10}%;height:${h/7.2}%`:'');
function dksDraw(){const d=$('#deck');if(!d)return;let w=d.querySelector('.dks');const lbl=`${DKS_T} ${sndOn?'on':'off'}`;
  if(!w){w=document.createElement('div');w.className='dks';w.innerHTML=`<svg class="dkx" viewBox="0 0 1000 720" aria-hidden="true">${DKS_ART}</svg><button type="button" class="dkh" data-dks style="${dksPos(44,46,80,84)}"></button><button type="button" class="dki" data-dki aria-label="What deck sounds does" style="${dksPos(84,186)}">${ICO.info}</button>`;d.append(w)}
  w.classList.toggle('dkon',sndOn);const k=w.querySelector('[data-dks]');k.setAttribute('aria-pressed',sndOn);k.setAttribute('aria-label',lbl);k.title=lbl}
addEventListener('click',e=>{const t=e.target.closest?.('[data-dks],[data-dki]');if(!t)return;e.preventDefault();e.stopPropagation();
  // Turning the knob says what changed, since nothing else on the page moves when a record is already playing.
  if('dks' in t.dataset){sndFlip();if(sndOn)needle(.9);return shToast(sndOn?'Deck sounds on: needle drop and crackle. Your music is unchanged.':'Deck sounds off. Your music keeps playing.')}
  const m=$('#mkp');if(m?.classList.contains('on')&&m._b===t)return dksHover||mkShut();infoPop(t,DKS_T,DKS_LINE)},true);
const dksHover=matchMedia('(hover:hover)').matches;if(dksHover){addEventListener('pointerover',e=>{const t=e.target.closest?.('[data-dki]');if(t&&$('#mkp')?._b!==t)infoPop(t,DKS_T,DKS_LINE)});addEventListener('pointerout',e=>{const t=e.target.closest?.('[data-dki]');if(t&&!t.contains(e.relatedTarget))mkShut()})}
document.addEventListener('snd',dksDraw);dksDraw();
