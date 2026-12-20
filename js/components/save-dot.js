// The saving icon in the top bar. Before a save, while records wait in Unsaved, it sits still with the count on it and a tap opens Unsaved.
// The saving part: While records go to Discogs a small record spins there, with a ring that fills as they land.
// Tap it to see how the save is going (the same words the old bottom bar had), tap again or anywhere else to fold it back.
// A save that stopped shows the record still, with a yellow "!": the panel has Finish saving and Put back in Unsaved.
// When it's done the record turns gold; one tap opens the finished haul. If some didn't save, the panel says which and why.
// On a phone's crate view the top bar is hidden, so the same icon sits at the end of the Back row instead.
// What it says comes from saveState() and svBarHTML() in save-bar.js, so the words live in one place.
const SVD={open:false,k:'',seen:''};
const svdIcon='<svg viewBox="0 0 40 40" aria-hidden="true"><circle class="svr0" cx="20" cy="20" r="18"/><circle class="svr1" data-svring cx="20" cy="20" r="18" pathLength="100"/><g class="svrec"><circle class="svdisc" cx="20" cy="20" r="13"/><circle class="svgr" cx="20" cy="20" r="10.5"/><circle class="svgr" cx="20" cy="20" r="8"/><path class="svshine" d="M11 13a11 11 0 0 1 7-5"/><circle class="svlab" cx="20" cy="20" r="4.6"/><circle class="svhole" cx="20" cy="20" r="1.2"/></g></svg><b class="svbdg" aria-hidden="true"></b>';
// The two places the icon can sit: the top bar (left of the other buttons, so it grows into empty space and nothing moves when it comes and goes) and, for a phone's crate view, the Back row.
function svdHosts(){const top=$('.top'),sp=$('#space');
  if(top&&!top.querySelector('.svdot'))(top.querySelector('.rooms')||top.querySelector('#who2'))?.insertAdjacentHTML('beforebegin',`<button type="button" class="svdot" data-svdot hidden>${svdIcon}</button>`);
  if(sp&&!sp.querySelector('.svdot'))(sp.querySelector('#cwhere')||sp.lastElementChild)?.insertAdjacentHTML('afterend',`<button type="button" class="svdot sp" data-svdot hidden>${svdIcon}</button>`);
  // The scan page covers the top bar, so it gets the icon too, left of its info button (Rob, Dec 19).
  const sh=$('#shop .shtop');if(sh&&!sh.querySelector('.svdot'))sh.querySelector('.shqq')?.insertAdjacentHTML('beforebegin',`<button type="button" class="svdot sh" data-svdot hidden>${svdIcon}</button>`);
  return[...document.querySelectorAll('[data-svdot]')]}
const svdLabel=s=>s.k==='run'?`Saving to Discogs, ${s.d} of ${s.n}. Tap to see progress`:s.k==='other'?'Saving to Discogs in another tab':s.k==='login'?`${plural(s.left,'record')} still to save. Tap to finish`:s.k==='stalled'?`Your save didn't finish. Tap to finish it`:s.bad?.length?`${s.bad.length} didn't save. Tap to see why`:`${plural(s.ok,'record')} saved to Discogs. Tap to open your haul`;
// Called from pbarUI every time the save moves on. The panel only redraws when something changes, so a button never moves under your finger.
function svDotUI(){const s=typeof saveState==='function'&&ONE&&!PARTY?saveState():null,L=svdHosts(),ok=s?.k==='done'&&!s.bad.length;
  // A removal Discogs turned down: the record goes red and waits until you open it (take-off.js keeps the list in DQ.bad).
  const dq=typeof DQ==='object'&&DQ.bad?.length&&!PARTY&&ONE?DQ.bad.length:0;
  if(!s&&dq){for(const b of L){b.hidden=false;b.dataset.k='dqbad';b.classList.remove('pop');b.classList.add('bad');b.querySelector('.svbdg').textContent='!';b.setAttribute('aria-label',`${plural(dq,'record')} didn't come off Discogs. Tap to see why`);b.setAttribute('aria-expanded',String(SVD.open&&SVD.mode==='dq'))}return svdRing(0)}
  if(!s){if(SVD.mode!=='dq')svdShut();SVD.k='';
    // Nothing saving, but records wait in Unsaved: the same record sits still with the count on it, and a tap opens Unsaved.
    const n=typeof pileN==='function'?pileN():0,here=room==='flip'&&fl?.view==='pile'||room==='unbox'||room==='haul';
    // A new record waiting makes the icon pop, so it shows the moment a scan or pick lands in Unsaved.
    const up=n>(SVD.n||0);SVD.n=n;for(const b of L){b.hidden=!n||here;if(b.hidden)continue;b.dataset.k='wait';b.classList.remove('pop','bad');if(up){void b.offsetWidth;b.classList.add('pop')}b.querySelector('.svbdg').textContent=n>99?'99+':String(n);b.setAttribute('aria-label',`${plural(n,'record')} unsaved, not on Discogs yet. Tap to review and submit`);b.removeAttribute('aria-expanded')}
    return svdRing(0)}
  const bdg=s.k==='stalled'||s.k==='login'?'!':s.k==='done'?(s.bad.length?String(s.bad.length):'✓'):'';
  const k=s.k+':'+(s.n||0)+':'+(s.left??'')+':'+(s.bad?.length||0)+':'+(s.ok||0);
  for(const b of L){b.hidden=false;if(b.dataset.k!==s.k){b.dataset.k=s.k;b.classList.remove('pop');if(s.k==='done'||s.k==='run'){void b.offsetWidth;b.classList.add('pop')}}
    b.classList.toggle('bad',s.k==='done'&&!!s.bad.length);b.querySelector('.svbdg').textContent=bdg;b.setAttribute('aria-label',svdLabel(s));b.setAttribute('aria-expanded',String(SVD.open&&!ok))}
  svdRing(s.k==='run'?SUB.pct:s.k==='done'?100:s.n?s.d/s.n*100:0);
  if(ok&&SVD.open)return svdShut();
  if(SVD.open&&SVD.k!==k){const p=$('#svpanel');if(p){p.innerHTML=svdPanel(s);svdPlace()}}SVD.k=k}
function svdRing(pct){for(const r of document.querySelectorAll('[data-svring]'))r.style.strokeDasharray=`${Math.max(0,Math.min(100,pct))} 100`}
function svdPanel(s){return`<button type="button" class="svfold" data-svfold aria-label="Fold it back">✕</button><div class="svpb">${svBarHTML(s).replace(/<button class="svx"[^>]*>✕<\/button>/,'<button class="lk" data-sv="x">Clear</button>')}</div>`}
// Discogs' reason as part of a sentence: its first sentence, starting lower case ("your Discogs sign-in ran out").
const svdWhy=w=>{const t=(DG[w]||DG.discogs).split(/\.\s/)[0].replace(/\.$/,'');return t.charAt(0).toLowerCase()+t.slice(1)};
function svdDqPanel(){const l=DQ.bad,login=l.some(x=>x.why==='login'),n=l.length;
  return`<button type="button" class="svfold" data-svfold aria-label="Fold it back">✕</button><div class="svpb"><div class="svt"><b>${n>1?`${n} records didn't come off Discogs`:`1 record didn't come off Discogs`}</b></div>${l.slice(0,5).map(x=>`<div class="svt"><b>${esc(x.title)}</b><small>Taking it off your ${x.have?'shelf':'wish list'} didn't go through: ${esc(svdWhy(x.why))}. It's back on your ${x.have?'shelf':'wish list'}.</small></div>`).join('')}<div class="svbt">${login?`<a class="btn" href="${esc(signin(location.pathname+location.search))}">Sign in with Discogs</a>`:''}<button type="button" class="lk" data-svfold>${login?'Not now':'OK'}</button></div></div>`}
function svdOpenDq(b){let p=$('#svpanel');if(!p){p=document.createElement('div');p.id='svpanel';p.setAttribute('role','dialog');document.body.append(p)}p.setAttribute('aria-label',"Didn't come off Discogs");SVD.open=true;SVD.mode='dq';SVD.from=b;p.innerHTML=svdDqPanel();p.hidden=false;svdPlace();b.setAttribute('aria-expanded','true');p.querySelector('.btn,.lk')?.focus({preventScroll:true})}
// The panel hangs under whichever icon you tapped, kept inside the screen.
function svdPlace(){const p=$('#svpanel'),b=SVD.from;if(!p||!b)return;const r=b.getBoundingClientRect(),w=p.offsetWidth,x=Math.max(10,Math.min(innerWidth-w-10,r.right-w));p.style.left=x+'px';p.style.top=(r.bottom+10)+'px';p.style.setProperty('--tip',Math.max(16,Math.min(w-16,r.left+r.width/2-x))+'px')}
function svdOpen(b){const s=saveState();if(!s)return;let p=$('#svpanel');if(!p){p=document.createElement('div');p.id='svpanel';p.setAttribute('role','dialog');p.setAttribute('aria-label','Saving to Discogs');document.body.append(p)}
  SVD.open=true;SVD.mode='';SVD.from=b;SVD.k='';p.setAttribute('aria-label','Saving to Discogs');p.innerHTML=svdPanel(s);p.hidden=false;svdPlace();for(const x of document.querySelectorAll('[data-svdot]'))x.setAttribute('aria-expanded','true');if(s.k==='run')svPaint(s.h.id);p.querySelector('.btn,.lk,[data-svfold]')?.focus({preventScroll:true})}
// Opens the panel on whichever icon is showing (used when Submit is tapped while a save is still waiting).
function svdShow(){svDotUI();const d=[...document.querySelectorAll('[data-svdot]')].find(x=>!x.hidden&&x.offsetParent);if(d&&!SVD.open)svdOpen(d)}
function svdShut(){const dq=SVD.mode==='dq';SVD.open=false;SVD.mode='';const p=$('#svpanel');if(p)p.hidden=true;for(const x of document.querySelectorAll('[data-svdot]'))x.setAttribute('aria-expanded','false');
  // Opened once is seen: the red goes away when the panel folds.
  if(dq&&typeof DQ==='object'){DQ.bad=[];svDotUI()}}
// Done and all saved: the tap opens the haul and the icon goes away.
function svdDone(s){clearTimeout(SVQ.hide);SVQ.last=null;svdShut();pileUI();if(s.id)openHaul(s.id)}
document.addEventListener('click',e=>{const d=e.target.closest?.('[data-svdot]');
  if(d){if(d.dataset.k==='dqbad')return SVD.open&&SVD.mode==='dq'?svdShut():svdOpenDq(d);const s=saveState();if(!s)return d.dataset.k==='wait'?openPile():void 0;if(s.k==='done'&&!s.bad.length)return svdDone(s);return SVD.open&&SVD.from===d?svdShut():svdOpen(d)}
  if(e.target.closest?.('[data-svfold]'))return svdShut();
  // Any button in the panel does its thing (save-bar.js handles it) and the panel folds away.
  if(e.target.closest?.('#svpanel')){if(e.target.closest('[data-sv]'))setTimeout(svdShut);return}
  if(SVD.open)svdShut()});
addEventListener('keydown',e=>{if(e.key==='Escape'&&SVD.open){svdShut();SVD.from?.focus()}});
addEventListener('resize',()=>SVD.open&&svdPlace());addEventListener('scroll',()=>SVD.open&&svdPlace(),{passive:true,capture:true});
