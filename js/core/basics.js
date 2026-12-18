// Small helpers used everywhere: $, esc, wait, colors.
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`),wait=ms=>new Promise(r=>setTimeout(r,ms));
const CAT={crown:'👑 The Crown',blueprint:'🧱 Blueprint',gateway:'🚪 Gateway',cult:'🕳️ Cult classic',modern:'🔥 Modern essential'};
const SAY={crown:'If you own only one',blueprint:'What everyone built on',gateway:'What to hand a newcomer',cult:'What the diehards swear by',modern:"Proof it's still alive"};
const SHORT={crown:['THE','CROWN'],blueprint:['THE','BLUEPRINT'],gateway:['THE','GATEWAY'],cult:['CULT','CLASSIC'],modern:['MODERN','ESSENTIAL']};
const BLACK={name:'Standard black',type:'solid',colors:['#141414']},PAL=[['#e8391f','#ffffff'],['#ffd400','#111111'],['#19b5e6','#0b0b0b'],['#6a2bd9','#ffffff'],['#ff6fae','#111111'],['#0d3b3e','#ffffff'],['#ff8a00','#111111'],['#1f4fd1','#ffffff'],['#a7e01a','#0b0b0b'],['#5b1a2b','#ffffff']];
let uid=0;
const rng=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return()=>{h=Math.imul(h^h>>>15,2246822507);h=Math.imul(h^h>>>13,3266489909);return((h^=h>>>16)>>>0)/4294967296}};
const pol=(r,a)=>[100+r*Math.cos(a),100+r*Math.sin(a)].map(n=>n.toFixed(1)).join(' ');
