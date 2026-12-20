// Unsaved on your account: every record you haven't sent to Discogs yet is kept with your Going Gold account, so your phone, your laptop
// and the home-screen app all show the same list, and clearing a browser never loses your picks. A record leaves only when it's sent or you take it off.
// One rule joins two lists: for each record the newest change wins, and a record that left after its last change stays gone (see pileStamp
// in crate-flip.js). The server applies the same rule (functions/api/unsaved.js), so two devices saving at once never wipe each other.
const US={late:0,pull:0,busy:false,again:false};
function usMerge(a,b){const gone={...(a?.gone||{})},now=Date.now();for(const[id,t]of Object.entries(b?.gone||{}))if(+t>(+gone[id]||0))gone[id]=+t;
  for(const[id,t]of Object.entries(gone))if(now-t>30*864e5)delete gone[id];const by=new Map();
  for(const p of[...(a?.pile||[]),...(b?.pile||[])]){if(!p?.id)continue;const o=by.get(p.id);if(!o||(+p.t||0)>(+o.t||0)||(+p.t||0)===(+o.t||0)&&!o.fs&&p.fs)by.set(p.id,p)}
  const pile=[...by.values()].filter(p=>!(+gone[p.id]>=(+p.t||0))).sort((x,y)=>(+x.t0||0)-(+y.t0||0));return{pile,gone}}
const usOn=()=>me&&!TEST&&!PARTY&&API;
// What goes up: the records and the leave-notes, nothing else from this browser.
const usOut=m=>({pile:(m.pile||[]).filter(p=>!SUB.ids.has(p.id)),gone:m.gone||{}});
// Takes the account's list in: merged with this browser's, written without restamping (the times are the records' own).
function usTake(d){if(!d||!Array.isArray(d.pile))return;const m=flipMem(),sending=m.pile.filter(p=>SUB.ids.has(p.id)),x=usMerge(usOut(m),d),ids=new Set(x.pile.map(p=>p.id));
  const next=[...x.pile,...sending.filter(p=>!ids.has(p.id))],was=JSON.stringify([m.pile,m.gone]);m.pile=next;m.gone=x.gone;if(JSON.stringify([m.pile,m.gone])===was)return false;
  flipKeep(m,true);if(room==='flip'&&fl?.view==='pile')try{flipDraw()}catch(e){console.warn(e)}return true}
async function usCall(m,b){const r=await fetch('/api/unsaved',{method:m,...b&&{headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}});const d=await r.json().catch(()=>({}));if(!r.ok)throw oops(d.error||'unsaved');return d}
// Sends this browser's list a moment after a change; the answer is the account's merged list, taken straight back in.
function usPush(){if(!usOn())return;clearTimeout(US.late);US.late=setTimeout(async()=>{if(US.busy){US.again=true;return}US.busy=true;try{const d=await usCall('PUT',usOut(flipMem()));usTake(d);US.pull=Date.now()}catch(e){if(e.code!=='login')US.late=setTimeout(usPush,15000)}finally{US.busy=false;if(US.again){US.again=false;usPush()}}},1200)}
// Reads the account's list when the site opens, when you come back to it, and when you open Unsaved (at most every 20 seconds).
async function usPull(force){if(!usOn()||US.busy||!force&&Date.now()-US.pull<2e4)return;US.pull=Date.now();try{const d=await usCall('GET');const m=flipMem();usTake(d);
  // This browser had records the account didn't: send them up.
  const acc=new Set((d.pile||[]).map(p=>p.id));if(flipMem().pile.some(p=>!acc.has(p.id)&&!SUB.ids.has(p.id))||Object.keys(m.gone||{}).some(id=>!(d.gone||{})[id]))usPush()}catch{US.pull=0}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)usPull()});setTimeout(()=>usPull(true),1500);setTimeout(()=>usPull(),6000);
