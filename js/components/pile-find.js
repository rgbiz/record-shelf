// Finding each Unsaved record on Discogs ahead of time, quietly, one at a time.
// Every Own it or Want it lands in Unsaved straight away. This then looks the album up on Discogs, keeps its vinyl pressings with the
// record (fv) and marks it ready (fs:'ok'), or marks it not matched (fs:'none' or 'novinyl') so you can pick it yourself.
// Submit then sends one request a record, and Pick a pressing opens at once with no new search, even after a reload.
// It only ever reads Discogs. Nothing is added there until you tap Submit. It waits while a save is running, while the page is hidden,
// and when you aren't signed in.
const PF={on:false,go:0,miss:TEST&&new URLSearchParams(location.search).get('findmiss')==='1',slow:TEST&&new URLSearchParams(location.search).get('findslow')==='1'};
// A pressing list keeps only what the picker and saving need, up to 40 of them (the picker shows the Grail ones and 40 others).
const pfKeep=v=>(Array.isArray(v)?v:[]).slice(0,40).map(x=>({id:+x.id,year:String(x.year||''),country:x.country||'',label:x.label||'',cat:x.cat||'',format:x.format||'',...x.own?{own:+x.own}:{},...x.note?{note:String(x.note).slice(0,80)}:{},...x.qty>1?{qty:+x.qty}:{},...x.g?{g:1}:{}})).filter(x=>x.id);
// The same lookup saving has always used: a scanned barcode, the pressing you picked, its album, its catalog number, or its name.
async function pfLookup(a){
  if(!a.urel&&a.ubc&&!a.vers){const l=(await ds('barcode',{code:a.ubc})).results||[],r=typeof bcPick==='function'?bcPick(l):l[0];if(r?.id){a.urel=r.id;a.upick=true;if(r.master_id)a.umaster??=r.master_id}a.ubc=undefined}
  return a.urel&&(a.upick||!a.umaster)?[{id:a.urel,year:'',country:'',label:'',cat:a.ucat||'',format:'Vinyl'}]:a.umaster?await byMaster(a):a.ucat?await byCat(a):await pressings(a)}
// Test mode makes the answers up: each record found after a moment (?findslow=1: nine seconds), ?findmiss=1 makes every third one a miss.
async function pfTest(p,i){await wait(PF.slow?9000:1400);if(PF.miss&&i%3===2)throw oops('none');return(typeof SAMPLEV!=='undefined'&&SAMPLEV.length?SAMPLEV:[]).map((x,j)=>Array.isArray(x)?{id:5000+j,year:x[0],country:x[1],cat:x[2],format:x[3],label:'Sample Records'}:x)}
const pfNext=()=>flipMem().pile.find(p=>!p.fs&&!(p.upick&&p.urel)&&!SUB.ids.has(p.id)&&!(p.err==='none'||p.err==='novinyl'));
async function pfRun(){if(PF.on||!me&&!TEST||PARTY||!live&&!TEST)return;PF.on=true;let n=0;
  try{for(;;){if(SUB.run||document.hidden)break;const p=pfNext();if(!p)break;const a=piled(p);let ch;
      try{const v=TEST?await pfTest(p,n):await pfLookup(a);ch={fs:'ok',fv:pfKeep(v)};a.pv=ch.fv;a.vers=null}
      catch(e){const c=e.code;if(c==='none'||c==='novinyl'){ch={fs:c};if(!Array.isArray(a.pv))a.pv={err:c}}else if(c==='login'||c==='private'||c==='refused')break;else{await wait(c==='busy'?3e4:5e3);continue}}
      // The record may have been switched, picked or taken off meanwhile: only the finding is written, onto the record as it is now.
      const m=flipMem(),q=m.pile.find(x=>x.id===p.id);if(q&&!q.fs){Object.assign(q,ch);flipKeep(m);if(room==='flip'&&fl?.view==='pile')try{flipDraw()}catch(e){console.warn(e)}}
      n++;await wait(TEST?100:1200)}}
  finally{PF.on=false}}
// Start whenever something new lands in Unsaved, the page comes back into view, or a save finishes. A short pause lets quick taps settle first.
const pfKick=(ms=1500)=>{clearTimeout(PF.go);PF.go=setTimeout(()=>pfRun().catch(e=>console.warn(e)),ms)};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)pfKick(800)});setTimeout(()=>pfKick(2500),0);setInterval(()=>{if(!PF.on&&!SUB.run&&pfNext())pfKick(0)},15000);
