// Your hauls on your account (Hauls follows you to any browser you sign in on).
// Activity already reads your newest 30 finished hauls from your profile; this takes them back into this browser's Hauls list,
// and only sends this browser's list after it has taken in the account's, so signing in somewhere new can never wipe it.
// Hauls still saving stay in the browser that started them (Finish saving lives there). Nothing already here is replaced.
const haulIn=x=>{const k=p=>p.k==='want'?'want':'have';return{id:x.id,at:x.at||0,src:x.src==='unbox'?'unbox':'pile',ps:x.ps.map(p=>({id:p.id,kind:k(p),artist:p.artist,title:p.title,year:p.year||null,cover:p.cover||''})),kind:Object.fromEntries(x.ps.map(p=>[p.id,k(p)])),cert:Array.isArray(x.cert)?x.cert:[],fail:0,st:'in',seen:true,who:me}};
function haulsPull(l){if(!Array.isArray(l))return false;if(!TEST){FR.hpull=Date.now();FR.sent=JSON.stringify(l)}const L=hauls(),have=new Set(L.map(h=>h?.id)),add=l.filter(x=>x?.id&&!have.has(x.id)&&Array.isArray(x.ps)&&x.ps.length).map(haulIn);if(!add.length)return false;SAFE.set(HAULK,haulsCap([...L,...add].sort((a,b)=>(b.at||0)-(a.at||0))));return true}
// Opening Hauls checks the account again (at most once a minute), so a haul made on your phone shows up on an open laptop.
function haulsFresh(){if(!me||PARTY||!API&&!TEST||Date.now()-(FR.hpull||0)<6e4)return;FR.hpull=Date.now();fapi('GET','me').then(p=>{const a=haulsPull(p.hauls);FR.hpull=Date.now();profSync();if(a){pileUI();if(drawer.open&&(room==='hauls'||room==='haul'))rooms[room]()}}).catch(()=>{FR.hpull=0})}
// What the account holds is compared with this browser's list each time, so a list another browser cut short gets put back.
let profLate=0;function profSync(){if(!me||TEST||PARTY||!API||!FR.hpull)return;clearTimeout(profLate);profLate=setTimeout(()=>{const h=haulsOut(),k=JSON.stringify(h);if(k===FR.sent)return;fapi('PUT','me',{hauls:h,hv:2}).then(()=>{FR.sent=k}).catch(()=>{})},1500)}
