// Feature switches, saved settings and the sound effects switch.
// Needle sounds, made here: a thump, then surface crackle that fades before the music starts.
// Built, but not launched. Needle Drop opens only for a test visit, with ?try=party on the address.
const SOON={digital:false,friends:false,party:/[?&]try=party\b/.test(location.search)||/\.pages\.dev$/.test(location.hostname)};
const SAFE={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{v?localStorage.setItem(k,JSON.stringify(v)):localStorage.removeItem(k)}catch{}}};
// Record sounds (needle drop, crackle, lift, crate thump) are made in the browser, separate from the music. Off until you turn them on, then remembered.
const SNDK='going-gold.sound';let sndOn=SAFE.get(SNDK)==='on';
// One switch for the turntable's own sounds. Whatever shows it (the knob on the turntable) listens for the 'snd' event to redraw.
function sndFlip(){sndOn=!sndOn;SAFE.set(SNDK,sndOn?'on':null);if(!sndOn&&ac)try{ac.suspend()}catch{}document.dispatchEvent(new Event('snd'))}
