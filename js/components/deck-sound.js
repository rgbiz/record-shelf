// DESIGN PREVIEW ONLY (never merged): four ways to put the sound effects switch on the turntable itself, each with an ⓘ.
// Pick one with the bar just above the turntable, or ?deck=1 to 4 in the address. The chosen one gets built for real elsewhere.
// Drawn in the deck's own coordinates (1000 x 720) so each one looks like part of the turntable.
const DKS_LINE="The turntable's own sounds: the needle drop, crackle and lift. Your music isn't touched. With them off, the music starts right away.";
const DKS=[
  {n:'Knob',title:'Deck sounds',
   art:`<defs><radialGradient id="dkgold" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="#fff1b8"/><stop offset=".45" stop-color="#ffcf3f"/><stop offset="1" stop-color="#c9930f"/></radialGradient></defs>
     <circle cx="66" cy="62" r="13" fill="#f1ede4"/><circle cx="84" cy="88" r="43" fill="#d9d3c6"/><circle cx="84" cy="90" r="36" fill="#0002"/>
     <g fill="#b8860b">${Array.from({length:24},(_,i)=>`<rect x="82.5" y="51" width="3" height="6" rx="1" transform="rotate(${i*15} 84 88)"/>`).join('')}</g>
     <circle cx="84" cy="88" r="33" fill="url(#dkgold)" stroke="#a87708" stroke-width="2"/><circle cx="84" cy="88" r="22" fill="none" stroke="#fff4" stroke-width="2"/>
     <g class="dkp" style="transform-origin:84px 88px"><path d="M84 86V61" stroke="#241600" stroke-width="7" stroke-linecap="round"/></g><circle class="dkled" cx="128" cy="44" r="6"/>
     <g class="dkt"><text x="40" y="38" text-anchor="middle">OFF</text><text x="128" y="28" text-anchor="middle">ON</text><text class="dkt1" x="84" y="160" text-anchor="middle">DECK SOUNDS</text></g>`,
   hit:[44,46,80,84],info:[84,190],quiet:true},
  {n:'Switch',title:'Vinyl sounds',
   art:`<rect x="760" y="584" width="104" height="48" rx="24" fill="#d9d3c6"/><rect x="772" y="597" width="80" height="22" rx="11" fill="#1b1b1e"/><g class="dkp"><rect x="768" y="589" width="44" height="38" rx="10" fill="#c9ccd1"/><path d="M780 596v24M790 596v24M800 596v24" stroke="#9fa3a9" stroke-width="3" stroke-linecap="round"/></g>
     <g class="dkt"><text x="812" y="566" text-anchor="middle">VINYL SOUNDS</text><text x="790" y="654" text-anchor="middle">OFF</text><text x="836" y="654" text-anchor="middle">ON</text></g>`,
   hit:[752,570,120,76],info:[884,652]},
  {n:'Button',title:'Needle sounds',
   art:`<circle cx="900" cy="330" r="40" fill="#d9d3c6"/><circle class="dkring" cx="900" cy="330" r="35" fill="none" stroke-width="5"/><circle cx="900" cy="330" r="30" fill="#1b1b1e"/><circle class="dkp" cx="900" cy="330" r="23" fill="#f1ede4"/>
     <g stroke="#1b1b1e" stroke-width="4" stroke-linecap="round" fill="none"><circle cx="910" cy="318" r="4"/><path d="M907 321L892 340"/><path d="M887 338l6 7"/></g>
     <g class="dkt"><text x="900" y="276" text-anchor="middle">NEEDLE</text><text x="900" y="396" text-anchor="middle">SOUNDS</text></g>`,
   hit:[856,286,88,88],info:[962,330]},
  {n:'Front edge',title:'Vinyl sounds',html:true}
];
let dksPick=Math.min(4,Math.max(1,+(new URLSearchParams(location.search).get('deck'))||1));
const dksI='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M12 11v6M12 7.4v.2"/></svg>';
const dksPos=(x,y,w,h)=>`left:${x/10}%;top:${y/7.2}%`+(w?`;width:${w/10}%;height:${h/7.2}%`:'');
function dksDraw(){const d=$('#deck');if(!d)return;d.querySelectorAll('.dks').forEach(x=>x.remove());const o=DKS[dksPick-1],lbl=`${o.title} ${sndOn?'on':'off'}`;
  const w=document.createElement('div');w.className='dks dks'+dksPick;w.classList.toggle('dkon',sndOn);
  w.innerHTML=o.html?`<div class="dk4"><button type="button" data-dks aria-pressed="${sndOn}" aria-label="${lbl}"><span class="dkled4"></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12h3l2-5 3 10 2-7 2 4 2-2h6"/></svg><span>${o.title}</span><b>${sndOn?'On':'Off'}</b></button><button type="button" class="dki" data-dki aria-label="What ${o.title.toLowerCase()} does">${dksI}</button></div>`
    :`<svg class="dkx" viewBox="0 0 1000 720" aria-hidden="true">${o.art}</svg><button type="button" class="dkh" data-dks aria-pressed="${sndOn}" aria-label="${lbl}" title="${lbl}" style="${dksPos(...o.hit)}"></button><button type="button" class="dki${o.quiet?' dkiq':''}" data-dki aria-label="What ${o.title.toLowerCase()} does" style="${dksPos(...o.info)}">${dksI}</button>`;
  d.append(w);dksBar(d)}
function dksBar(d){let b=$('#dksbar');if(!b){b=document.createElement('div');b.id='dksbar'}if(b.nextElementSibling!==d)d.before(b);
  b.innerHTML=`<span>Deck sounds options</span>${DKS.map((o,i)=>`<button type="button" data-dkpick="${i+1}" aria-pressed="${dksPick===i+1}">${i+1} ${o.n}</button>`).join('')}`}
addEventListener('click',e=>{const t=e.target.closest?.('[data-dks],[data-dki],[data-dkpick]');if(!t)return;e.preventDefault();e.stopPropagation();
  if(t.dataset.dkpick){dksPick=+t.dataset.dkpick;const u=new URL(location.href);u.searchParams.set('deck',dksPick);history.replaceState(history.state,'',u);mkShut();return dksDraw()}
  if('dks' in t.dataset)return sndFlip();
  const m=$('#mkp');if(m?.classList.contains('on')&&m._b===t)return dksHover||mkShut();infoPop(t,DKS[dksPick-1].title,DKS_LINE)},true);
// Hover shows it on a computer; a tap opens and closes it on a phone.
const dksHover=matchMedia('(hover:hover)').matches;if(dksHover){addEventListener('pointerover',e=>{const t=e.target.closest?.('[data-dki]');if(t&&$('#mkp')?._b!==t)infoPop(t,DKS[dksPick-1].title,DKS_LINE)});addEventListener('pointerout',e=>{const t=e.target.closest?.('[data-dki]');if(t&&!t.contains(e.relatedTarget))mkShut()})}
document.addEventListener('snd',dksDraw);dksDraw();
