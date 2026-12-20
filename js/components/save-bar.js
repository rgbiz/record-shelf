// Saving to Discogs. Submit in Unsaved makes a haul, and this sends it one record at a time, at the pace Discogs allows.
// Each record's Discogs pressing was already found while it waited in Unsaved (pile-find.js), so a record is one request: add it.
// The haul remembers how far each record got, so moving around the site or switching tabs doesn't stop it. Time away doesn't count as a
// failed try: it waits for you to come back and carries on. If the page closed, the next visit carries on by itself (your Submit tap covers
// the whole list), and a record that may already be on Discogs is checked first so it never lands twice.
// A record Discogs turns down goes back to Unsaved with the reason. Only one tab sends at a time.
// The saving icon in the top bar (save-dot.js) shows it everywhere: tap it for how far along, the record going now, roughly how long is left, and how it ended.
const SVEACH=2,SVBEAT=5000,SVSTALE=20000,SVQ={last:null,stop:'',other:false,hide:0,mine:''};
// Test mode only: ?savefail=1 makes the second record fail, so the "didn't save" path can be seen without Discogs.
const SVFAIL=TEST&&new URLSearchParams(location.search).get('savefail')==='1',SVLOGIN=TEST&&new URLSearchParams(location.search).get('savefail')==='login';
const SVWHY={none:"Discogs couldn't find this album",novinyl:"Discogs doesn't list this one on vinyl",busy:'Discogs stayed busy',net:"Couldn't reach Discogs",discogs:"Discogs wouldn't take it",private:'Discogs said no to the sign-in',refused:'Discogs turned this one down'};
const svHaul=id=>hauls().find(h=>h.id===id),svOpen=()=>hauls().find(h=>h?.st==='send');
// A save is someone else's when another tab touched it in the last few seconds.
const svOtherTab=h=>!!h&&SUB.run!==h.id&&SVQ.mine!==h.id&&Date.now()-(h.beat||0)<SVSTALE;
// Writes one record's progress into the stored haul without touching anything else on it (its "still in the box" list can change meanwhile).
function svMark(id,pid,ch){const L=hauls(),h=L.find(x=>x.id===id);if(!h)return;const p=h.ps.find(x=>x.id===pid);if(p)Object.assign(p,ch);h.beat=Date.now();SAFE.set(HAULK,L.slice(0,30))}
// Clear the beat when this tab stops saving (or the page goes away), so a reload doesn't think another tab still has it.
const svBeat0=id=>{const L=hauls(),h=L.find(x=>x.id===id);if(h?.beat){h.beat=0;SAFE.set(HAULK,L)}};addEventListener('pagehide',()=>{if(SUB.run)svBeat0(SUB.run)});
const svBeat=id=>{const L=hauls(),h=L.find(x=>x.id===id);if(h){h.beat=Date.now();SAFE.set(HAULK,L.slice(0,30))}};
// Redrawing the shelf after a save must never stop the save itself.
const svSettle=a=>{try{settle(a)}catch(e){console.warn(e)}},there0=(p,a)=>p.kind==='want'?!!a.want:!!a.owned;
const svClean=p=>{const q={...p};for(const k of['s','rel','why','err'])delete q[k];return q};
// How far along: records done (saved or turned down) out of all of them.
const svCount=h=>{const n=h.ps.length,d=h.ps.filter(p=>p.s==='ok'||p.s==='bad').length;return{n,d,left:n-d}};
const svEta=left=>left<=1?'almost done':left*SVEACH<25?'a few seconds left':left*SVEACH<90?'about a minute left':`about ${Math.round(left*SVEACH/60)} min left`;

// Start or finish a save. One tab at a time: a browser that can't share the job between tabs just runs it here.
async function saveRun(id){if(SUB.run)return;SVQ.stop='';SVQ.other=false;const go=()=>svLoop(id);
  if(navigator.locks?.request)return navigator.locks.request('going-gold.save',{ifAvailable:true},l=>{if(l)return go();SVQ.other=true;pileUI()});return go()}
async function svLoop(id){let h=svHaul(id);if(!h||h.st!=='send')return;if(!me||h.who&&h.who!==me){SVQ.stop='login';return pileUI()}
  SUB.run=id;SVQ.mine=id;SUB.say='';SVQ.last=null;svStop(id,'');svMark(id,'',{});{const L=hauls(),x=L.find(y=>y.id===id);if(x&&!x.who){x.who=me;SAFE.set(HAULK,L)}}
  const t=setInterval(()=>svBeat(id),SVBEAT);let stop='';
  try{for(const p0 of h.ps){h=svHaul(id)||h;const p=h.ps.find(x=>x.id===p0.id);if(!p||p.s==='ok'||p.s==='bad')continue;const a=piled(p);SUB.say=`Saving ${a.title}`;svDraw(id);
      let r;try{r=await svOne(id,p,a)}catch(e){console.error('save',e);r=there0(p,a)?{s:'ok'}:{s:'bad',why:'discogs'}}if(r.stop){stop=r.stop;break}svMark(id,p.id,r.s==='ok'?{s:'ok'}:{s:'bad',why:r.why})}}
  finally{clearInterval(t);svBeat0(id)}
  SUB.run=false;SUB.say='';if(stop){SVQ.stop=stop;svStop(id,stop);svDraw(id);return}svEnd(id)}
// Keep why a save stopped with the haul, so a reload still tells the truth (not "the page closed").
function svStop(id,v){const L=hauls(),x=L.find(y=>y.id===id);if(!x||(x.stop||'')===v)return;if(v)x.stop=v;else delete x.stop;SAFE.set(HAULK,L)}
// After a reload, check once whether Discogs takes the sign-in again (say after signing back in). If it does, the save just needs finishing.
setTimeout(async()=>{const h=svOpen();if(!me||h?.stop!=='login'||SUB.run||SVQ.stop)return;const ok=TEST?!SVLOGIN:await svWho();if(ok){svStop(h.id,'ready');svDraw(h.id)}},1200);
// Discogs turned a request down as if nobody were signed in. That can mean Discogs stopped accepting this sign-in (it does after you sign in
// again somewhere else), or that it refused just this one record. Asking Discogs who the sign-in belongs to tells them apart: only a sign-in
// Discogs no longer accepts stops the save. One refused record goes back to Unsaved with the reason, and the rest keep going.
async function svWho(){try{const d=await ds('identity');return String(d.username||'').toLowerCase()===me}catch(e){return e.code==='login'||e.code==='private'?false:null}}
async function svRefused(){SVQ.diag=dsLast;const ok=await svWho();return ok===false?{stop:'login'}:ok===null?{stop:'net'}:{s:'bad',why:'refused'}}
// One record. Returns {s:'ok'}, {s:'bad',why} or {stop} when the sign-in ran out (the rest wait for the next sign-in).
async function svOne(id,p,a){const kind=p.kind==='want'?'want':'have',there=()=>kind==='have'?a.owned:a.want;
  if(TEST){await wait(2500);if(SVLOGIN&&hauls().find(h=>h.id===id)?.ps[2]?.id===p.id)return{stop:'login'};if(SVFAIL&&hauls().find(h=>h.id===id)?.ps[1]?.id===p.id)return{s:'bad',why:'novinyl'};kind==='have'?platIn(Object.assign(a,{owned:true}),p.grail):a.want=true;svSettle(a);return{s:'ok'}}
  // Already on Discogs (the shelf you loaded shows it): nothing to send.
  if(!p.s&&there())return{s:'ok'};
  let busy=0,net=0,t0=Date.now();for(;;){
    // It was sent before the page closed or the connection dropped, so Discogs may already have it. Check before sending it again.
    if(p.s==='go'&&p.rel&&kind==='have'){try{const d=await ds('copies',{id:p.rel});if(d.releases?.length){a.owned=true;a.dg={kind,rel:{id:p.rel},instance:d.releases[0].instance_id};a.rids=[...new Set([...(a.rids||[]),p.rel])];platIn(a,p.grail);svSettle(a);return{s:'ok'}}}catch(e){const c=e.code;if(c==='login'||c==='private')return svRefused();if(c==='busy'&&busy++<4){await svPause(id,60);continue}if(c==='net'){if(SVQ.away>=t0){await svBack();t0=Date.now();continue}if(net++<3){await wait(4000*net);continue}}if(c!=='none')return{s:'bad',why:c}}}
    // Scanned while signed out: the free lookup only knew the album, so the barcode finds the exact Discogs pressing now.
    if(!a.urel&&a.ubc&&!a.vers){try{const l=(await ds('barcode',{code:a.ubc})).results||[],r=typeof bcPick==='function'?bcPick(l):l[0];if(r?.id){a.urel=r.id;a.upick=true;if(r.master_id)a.umaster??=r.master_id}}catch(e){if(e.code==='login'||e.code==='private')return svRefused()}a.ubc=undefined}
    if(!a.vers&&Array.isArray(p.fv)&&p.fv.length&&!(a.urel&&a.upick))a.vers=p.fv;
    let rel;try{a.vers??=a.urel&&(a.upick||!a.umaster)?[{id:a.urel,year:'',country:'',label:'',cat:a.ucat||'',format:'Vinyl'}]:a.umaster?await byMaster(a):a.ucat?await byCat(a):await pressings(a);rel=a.vers.find(v=>/vinyl|\blp\b/i.test(v.format))||a.vers[0]}catch(e){a.dg={err:e.code}}
    if(rel){p.s='go';p.rel=rel.id;svMark(id,p.id,{s:'go',rel:rel.id});a.dg=null;await add(a,kind,rel,true);if(there()){if(kind==='have')platIn(a,p.grail);return{s:'ok'}}}
    const c=a.dg?.err||'discogs';if(c==='login'||c==='private')return svRefused();
    if(c==='busy'&&busy++<4){await svPause(id,60);continue}
    // Leaving the tab or locking the phone stops requests mid-way. That isn't Discogs saying no, so it isn't counted: wait until you're back.
    if(c==='net'){if(SVQ.away>=t0){await svBack();t0=Date.now();continue}if(net++<3){await wait(4000*net);continue}}
    return{s:'bad',why:c}}}
// Waits until the page is on screen again.
const svBack=()=>document.hidden?new Promise(f=>{const h=()=>{if(!document.hidden){document.removeEventListener('visibilitychange',h);f()}};document.addEventListener('visibilitychange',h)}):Promise.resolve();
// A save that stopped (the page closed, or it paused while you were away) carries on by itself when you're back, signed in as the same person.
// A sign-in Discogs stopped accepting still waits for you to sign in again.
function svAuto(){const h=svOpen();if(!h||SUB.run||!me||h.who&&h.who!==me||h.stop==='login'||svOtherTab(h))return;saveRun(h.id)}
document.addEventListener('visibilitychange',()=>{if(document.hidden)SVQ.away=Date.now();else setTimeout(svAuto,600)});setTimeout(svAuto,2000);
// Discogs asked for a breather: count down where you can see it, then carry on.
async function svPause(id,secs){for(let s=secs;s>0;s--){SUB.say=`Discogs asked us to slow down. Back at it in ${s}s`;svPaint(id);await wait(1000)}}
// Done: saved records stay in the haul, turned-down ones go back to Unsaved with the reason, and the bar says how it went.
function svEnd(id){const h=svHaul(id);if(!h)return pileUI();const ok=h.ps.filter(p=>p.s==='ok'),bad=h.ps.filter(p=>p.s!=='ok');
  if(bad.length){const m=flipMem(),back=bad.map(p=>({...svClean(p),err:p.why||'discogs'}));m.pile=[...back,...m.pile.filter(x=>!back.some(b=>b.id===x.id))];flipKeep(m)}
  const here=room==='haul'&&HV===id;SVQ.last={id:ok.length?id:'',ok:ok.length,bad:bad.map(p=>p.title),at:Date.now()};
  if(!ok.length){haulsKeep(hauls().filter(x=>x.id!==id));if(here){openPile();fl.note=`None of these made it onto Discogs, so they're back in Unsaved. Each one says why.`;flipDraw()}return pileUI()}
  const clean=ok.map(p=>{const q=svClean(p);delete q.fv;delete q.fs;return q});Object.assign(h,{ps:clean,kind:Object.fromEntries(clean.map(p=>[p.id,p.kind])),fail:bad.length,st:'in',seen:here});delete h.beat;h.cert=haulCols(clean.map(piled),new Set(clean.filter(p=>p.kind!=='want').map(p=>p.id))).cols.filter(c=>c.cert).map(c=>c.x.name);haulSave(h);
  // All saved: the icon turns gold and stays until you tap it (it opens the haul). Already looking at this haul? Nothing more to show.
  if(here)haulRedraw();if(!bad.length&&here)SVQ.last=null;
  // All saved: the icon goes gold with a check and a Saved note drops in under the top bar; about 5 seconds later both go away (Rob, Dec 20 mocks).
  if(!bad.length&&!here){clearTimeout(SVQ.hide);if(typeof undoToast==='function')undoToast(`Saved ${ok.length} to Discogs`,()=>{clearTimeout(SVQ.hide);SVQ.last=null;pileUI();openHaul(id)},'View haul','',{ok:true,ms:5000});SVQ.hide=setTimeout(()=>{if(SVQ.last&&!SVQ.last.bad.length){SVQ.last=null;pileUI()}},5000)}
  // Still on Unsaved after tapping Submit? Its "Saving…" line is done now.
  if(/^Saving /.test(fl?.note||''))fl.note='';svPile();pileUI();if(typeof pfKick==='function')pfKick()}
// Put back in Unsaved: what didn't go returns to Unsaved untouched. What already went stays as a haul.
function saveBack(id){const h=svHaul(id);if(!h||SUB.run===id)return;const ok=h.ps.filter(p=>p.s==='ok'),un=h.ps.filter(p=>p.s!=='ok').map(svClean),m=flipMem();m.pile=[...un,...m.pile.filter(x=>!un.some(u=>u.id===x.id))];flipKeep(m);SVQ.stop='';
  if(ok.length){const c=ok.map(p=>{const q=svClean(p);delete q.fv;delete q.fs;return q});Object.assign(h,{ps:c,kind:Object.fromEntries(c.map(p=>[p.id,p.kind])),fail:0,st:'in',seen:true});delete h.beat;haulSave(h)}else haulsKeep(hauls().filter(x=>x.id!==id));
  if(room==='haul'&&HV===id)openPile();else{pileUI();svPile()}}
// The light redraw: the bar and the haul page's bar move in place; a record finishing redraws the haul page.
function svPaint(id){const h=svHaul(id);if(!h)return;const{n,d,left}=svCount(h),pct=n?d/n*100:0;SUB.pct=pct;
  for(const b of document.querySelectorAll('[data-svbar]'))b.style.width=pct+'%';for(const b of document.querySelectorAll('[data-svpb]'))b.setAttribute('aria-valuenow',Math.round(pct));for(const r of document.querySelectorAll('[data-svring]'))r.style.strokeDasharray=`${pct} 100`;
  for(const s of document.querySelectorAll('[data-svsay]'))s.textContent=SUB.say||'Asking Discogs';for(const s of document.querySelectorAll('[data-svn]'))s.textContent=`${d} of ${n}`;for(const s of document.querySelectorAll('[data-sveta]'))s.textContent=svEta(left)}
function svDraw(id){svPaint(id);pileUI();if(room==='haul'&&HV===id)haulRedraw();svPile()}
// Unsaved shows the save card too, so it moves along with the save.
const svPile=()=>{if(room==='flip'&&fl?.view==='pile')try{flipDraw()}catch(e){console.warn(e)}};
// What the bar should say right now, or null to leave it to the Unsaved count.
function saveState(){const h=SUB.run?svHaul(SUB.run):svOpen();
  if(h&&SUB.run===h.id)return{k:'run',h,...svCount(h)};
  if(h&&(SVQ.other||svOtherTab(h)))return{k:'other',h};
  if(h){const st=SVQ.stop||h.stop||'';return{k:!me||st==='login'||h.who&&h.who!==me?'login':st==='net'?'paused':'stalled',h,...svCount(h)}}
  if(SVQ.last)return{k:'done',...SVQ.last};return null}
function svBarHTML(s){const n=s.n,left=s.left,rec=x=>plural(x,'record'),x='<button class="svx" data-sv="x" aria-label="Close">✕</button>';
  if(s.k==='run')return`<span class="svt"><b>Saving to Discogs · <span data-svn>${s.d} of ${n}</span></b><small><span data-svsay>${esc(SUB.say||'Asking Discogs')}</span> · <span data-sveta>${svEta(left)}</span>. Keep browsing, it keeps going.</small><i class="svb" role="progressbar" data-svpb aria-label="Saved so far" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(SUB.pct)}"><b data-svbar style="width:${SUB.pct}%"></b></i></span><button class="btn" data-sv="see">See it</button>`;
  if(s.k==='other')return`<span class="svt"><b>Saving to Discogs in another tab.</b><small>Leave that tab open until it's done, or close it and finish here.</small></span>`;
  if(s.k==='login')return`<span class="svt"><b>${rec(left)} waiting to save to Discogs.</b><small>${!me?'Sign in with Discogs to finish. Nothing was lost.':s.h.who&&s.h.who!==me?`These were saved as ${esc(s.h.who)}. Sign in as ${esc(s.h.who)} to finish. Nothing was lost.`:'Discogs stopped accepting your sign-in on this device. That can happen after you sign in somewhere else. Sign in again and finish. Nothing was lost.'}</small></span><span class="svbt"><a class="btn" href="${esc(signin('/?flip=pile'))}">Sign in with Discogs</a><button class="lk" data-sv="back">Put back in Unsaved</button></span>`;
  if(s.k==='paused')return`<span class="svt"><b>Saving paused at ${s.d} of ${rec(n)}.</b><small>Discogs didn't answer, so it stopped to keep your records safe. Nothing was lost.</small></span><span class="svbt"><button class="btn" data-sv="go">Finish saving</button><button class="lk" data-sv="back">Put back in Unsaved</button></span>`;
  if(s.k==='stalled')return`<span class="svt"><b>${me&&s.h.who===me?`Picking your save back up · ${s.d} of ${n}`:left===n?`Your save of ${rec(n)} didn't finish.`:`${left} of ${rec(n)} didn't finish saving.`}</b><small>${s.h.stop==='ready'?'You\'re signed in to Discogs again. Finish saving to send the rest.':`The page closed before Discogs got ${left===1?'it':'them'}.`} Nothing was lost.</small></span><span class="svbt"><button class="btn" data-sv="go">Finish saving</button><button class="lk" data-sv="back">Put back in Unsaved</button></span>`;
  if(s.k==='done'&&!s.bad.length)return`<span class="svt"><b>✓ ${rec(s.ok)} saved to Discogs.</b></span><span class="svbt">${s.id?'<button class="btn" data-sv="see">See your haul</button>':''}${x}</span>`;
  const b=s.bad,names=b.length<=2?b.join(' and '):`${b.slice(0,2).join(', ')} and ${b.length-2} more`;
  return`<span class="svt"><b>${s.ok?`${rec(s.ok)} saved. `:''}${b.length===1?`${esc(names)} didn't save.`:`${esc(names)} didn't save.`}</b><small>${b.length===1?"It's":"They're"} back in Unsaved with the reason.</small></span><span class="svbt"><button class="btn" data-sv="why">See why</button>${s.id?'<button class="lk" data-sv="see">See your haul</button>':''}${x}</span>`}
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-sv]');if(!b)return;const k=b.dataset.sv,s=saveState(),id=s?.h?.id||s?.id||'';
  if(k==='go'&&id){if(room==='flip'&&fl?.view==='pile')openHaul(id);return saveRun(id)}if(k==='back'&&id)return saveBack(id);if(k==='see'&&id)return openHaul(id);if(k==='why'){SVQ.last=null;return openPile()}if(k==='x'){clearTimeout(SVQ.hide);SVQ.last=null;pileUI()}});
// Another tab saving (or finishing) shows up here too.
addEventListener('storage',e=>{if(e.key===HAULK){SVQ.other=false;pileUI()}});setInterval(()=>{const h=svOpen();if(h&&!SUB.run&&saveState()?.k==='other'&&!svOtherTab(h)){SVQ.other=false;pileUI()}},10000);
