// Feature switches, saved settings and the sound effects switch.
// Needle sounds, made here: a thump, then surface crackle that fades before the music starts.
// Built, but not launched. Spin Party opens only for a test visit, with ?try=party on the address.
const SOON={digital:false,friends:false,party:/[?&]try=party\b/.test(location.search)};
const SAFE={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{v?localStorage.setItem(k,JSON.stringify(v)):localStorage.removeItem(k)}catch{}}};
// Record sounds (needle drop, crackle, lift, crate thump) are made in the browser, separate from the music. Off until you turn them on, then remembered.
const SNDK='going-gold.sound';let sndOn=SAFE.get(SNDK)==='on';
const SNDI={on:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/></svg>',off:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9l6 6M22 9l-6 6"/></svg>'};
function sndBtn(lbl){return `<button class="snd${lbl?' cab':''}" data-snd${lbl?` data-l="${lbl}"`:''} aria-pressed="${sndOn}" aria-label="Sound effects ${sndOn?'on':'off'}" title="Sound effects: needle drop and crackle, not the music">${sndOn?SNDI.on:SNDI.off}${lbl?`<span>${lbl==2?'Effects':'Sound effects'} ${sndOn?'on':'off'}</span>`:''}</button>`}
// One switch for every place it shows. Anything drawn its own way (the button on the turntable) listens for the 'snd' event.
function sndFlip(){sndOn=!sndOn;SAFE.set(SNDK,sndOn?'on':null);if(!sndOn&&ac)try{ac.suspend()}catch{}document.querySelectorAll('[data-snd]').forEach(x=>{x.outerHTML=sndBtn(+x.dataset.l||0)});document.dispatchEvent(new Event('snd'))}
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-snd]');if(!b)return;e.preventDefault();e.stopPropagation();sndFlip()},true);
