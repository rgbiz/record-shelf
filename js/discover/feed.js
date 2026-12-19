// Home's feed (Rob, Dec 19): one record fills the screen and a 30-second Apple Music preview plays as you land on it, like Reels.
// Swipe up (or scroll) for the next record, down to go back. Double-tap the cover for Want it, tap it to mute.
// Moving on without a mark counts as a pass. It never ends: more records are dealt long before you reach the bottom.
// Every FD_SAVE picks, one card in the stream offers to save them; flip past it and it's gone.
const FD_MUTE='going-gold.feed-muted',FD_HINT='going-gold.feed-hint',FD_SAVE=8;
const FD_SND={on:SV('<path d="M4 9.5v5h3.5L12 18V6L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>'),off:SV('<path d="M4 9.5v5h3.5L12 18V6L7.5 9.5z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>')};
// The same record that stands for Unsaved everywhere else; in Home it sits in the save button and the top bar's copy steps aside.
const FD_REC=SV('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.5"/><circle cx="12" cy="12" r="1.6"/>');
let FD=null,fdKey=0,FD_SEED=null;
const fdMuted=()=>!!SAFE.get(FD_MUTE);
// Pausing the mini player holds, like mute (Rob, Dec 19): the next records stay paused until you press play again. Kept for this visit.
const FD_HOLD='going-gold.feed-paused',fdHeld=()=>{try{return sessionStorage.getItem(FD_HOLD)==='1'}catch{return false}},fdHold=on=>{try{on?sessionStorage.setItem(FD_HOLD,'1'):sessionStorage.removeItem(FD_HOLD)}catch{}};
const fdLive=()=>!!(FD?.el?.isConnected&&room==='flip'&&!document.hidden);
const fdAu=()=>{if(!FD.au){FD.au=Object.assign(new Audio(),{loop:true,preload:'auto'});for(const ev of['play','pause','volumechange'])FD.au.addEventListener(ev,()=>oneMini())}return FD.au};
function fdHush(){if(FD?.au){FD.au.pause();FD.tok=(FD.tok||0)+1}}

// Start a feed for one of Home's crates. For you and Collector's edition deal from the picker; Borrowed Tastes looks through friends' crates first.
async function fdStart(mode){if(!fl)flipRoom();fyStyGet();fyFreshGet();fdHush();const m=flipMem();if(mode!=='friends'){m.mode=mode;flipKeep(m)}
  const au=FD?.au,picks=FD?.picks||0;FD={mode,l:[],i:0,picks,au,el:null};fl.last=mode;
  Object.assign(fl,{pick:'',view:'',from:mode==='friends'?'':mode,src:'you',q:[],card:null,deck:null,recent:[],cap:1e9});fl.why??=new Map();
  if(mode==='friends'){FD.wait=1;fdDraw();await btLoad();if(FD?.mode!=='friends')return;FD.wait=0;if(BT.st==='ok')fl.from='friends';else FD.l.push({k:++fdKey,end:BT.st})}
  else{if((mine.length||taste().length)&&!fl.warm){fl.warm=1;warmAlley()}if(!fl.cov?.[mode]){(fl.cov||={})[mode]=1;setTimeout(()=>fyCov(mode),1500)}
    if(mode==='foryou'&&me&&plOK()&&SOON.friends&&!fl.btw){fl.btw=1;setTimeout(()=>btLoad()?.catch?.(()=>{}),8e3)}}
  if(FD_SEED){FD.l.push({k:++fdKey,a:FD_SEED,why:'Shared with you',seed:1});FD_SEED=null}if(FD.l.length<6)fdMore(6);fdDraw()}
// A /discover/<album> link puts that record first. If the feed is already open, it slots in where you are.
function fdSeed(a){if(!a)return;if(!FD?.el?.isConnected){FD_SEED=a;return}if(FD.l[FD.i]?.a===a)return;const j=FD.l.findIndex(x=>x.a===a);if(j>=0&&j!==FD.i){FD.l.splice(j,1);if(j<FD.i)FD.i--}if(FD.l[FD.i]?.a!==a)FD.l.splice(FD.i,0,{k:++fdKey,a,why:'Shared with you',seed:1});FD.el=null;fdDraw()}
// Each record in the feed has its own address, /discover/<album>, so a refresh or a shared link lands on it.
const fdPath=()=>{const a=FD?.el?.isConnected&&FD.l[FD.i]?.a;return a?'/discover/'+albumPath(a).split('/album/')[1]:''};
// Deal n more records onto the end. When the crate truly has nothing left, the last card says so.
function fdMore(n){if(!FD||FD.l.some(x=>x.end))return[];const got=flipDeal(n).filter(a=>!FD.l.some(x=>x.a===a)).map(a=>({k:++fdKey,a,why:fl.why?.get(a.id)||''}));if(!got.length)got.push({k:++fdKey,end:'out'});FD.l.push(...got);return got}

// Home's page is the feed. Redraws of the Home page leave a feed that's already on screen alone, so the record and its sound keep going.
// One feed, no crate chips (Rob, Dec 19): For you already blends in the Legends, Grails, runs and, once we know you, friends' picks.
function fdDraw(){if(!FD)return fdStart('foryou');if(FD.el?.isConnected&&!FD.wait&&FD.el.dataset.m===FD.mode){fdTop();return}
  body(`<h2 class="sr">Home</h2><div class="fd" id="fd" data-m="${FD.mode}">
    <div class="fdl" id="fdl" tabindex="-1">${FD.wait?`<section class="fds fdmsg"><div class="fdcard"><h3>Looking through your friends' crates</h3><p>For albums with songs on your playlists that you don't own or want yet.</p></div></section>`:FD.l.map(fdSlide).join('')}</div>
    ${sessionStorage.getItem(FD_HINT)?'':`<div class="fdhint" role="note"><b>Swipe up</b> for the next record<br><b>Double-tap</b> the cover to want it<br><b>Tap</b> it for the album</div>`}</div>`,'fdpage');
  FD.el=$('#fd');fdSize();fdBg(FD.el);fdTop();fdWatch();if(FD.i)fdTo(FD.i);if(!FD.wait)setTimeout(()=>fdLand(FD.i,1),60)}
function fdSlide(x){if(x.end)return fdEndSlide(x);if(x.save)return`<section class="fds fdsave" data-k="${x.k}"><div class="fdcard"><p class="fdbig">${x.save}</p><h3>picks waiting</h3><p>Nothing goes to Discogs until you save.</p>${me?`<button class="btn" data-fdgo="pile">Save to Discogs</button>`:live?`<a class="btn" href="${esc(signin('/?flip=pile'))}">Sign in to keep them</a>`:`<button class="btn" data-fdgo="pile">See your picks</button>`}<p class="fine">Or keep swiping.</p></div></section>`;
  const a=x.a,k=fl.mark?.get(a.id);return`<section class="fds" data-k="${x.k}" data-cov="${esc(a.cover||'')}"><div class="fdbg"></div>
    <div class="fdin"><div class="fdart" data-fdart>${cover(a,'wrap')}<span class="fdburst" aria-hidden="true">${ICO.want}</span><span class="fdnone" hidden>No preview for this one</span></div>
    <div class="fdmeta"><h3><button class="lk" data-fdgo="view">${esc(a.title)}</button></h3><p>${esc(a.artist)}${a.year?' · '+esc(a.year):''}</p>${badges(a)}${x.why?`<p class="fdwhy">${esc(x.why)}</p>`:''}<a class="fdam" target="_blank" rel="noopener" hidden>Preview from Apple Music ↗</a></div></div>
    <div class="fdr"><button class="fdb wt" data-fdgo="want" aria-pressed="${k==='want'}">${ICO.want}<span>Want it</span></button><button class="fdb own" data-fdgo="got" aria-pressed="${k==='got'}">${ICO.have}<span>Own it</span></button><button class="fdb no" data-fdgo="no" aria-pressed="${k==='no'}">${ICO.pass}<span>Not for me</span></button><button class="fdb" data-fdgo="share">${ICO.share}<span>Share</span></button></div></section>`}
function fdEndSlide(x){const o=fyChipsOK().filter(k=>k!==FD.mode),t=x.end==='nofriends'?'Follow a few friends first':x.end==='out'?`That's everything ${FY_NAME[FD.mode]} has right now`:'Nothing from friends\' crates yet',p=x.end==='nofriends'?'Borrowed Tastes looks through the crates of people you follow.':x.end==='out'?'You\'ve flipped every record it can deal. It keeps learning, so check back soon.':'It finds albums in your friends\' crates with songs on your playlists. None turned up this time.';
  return`<section class="fds fdmsg" data-k="${x.k}"><div class="fdcard"><h3>${esc(t)}</h3><p>${esc(p)}</p><div class="ctl">${o.map(k=>`<button class="btn o" data-fdc="${k}">${esc(FY_NAME[k])}</button>`).join('')}<button class="btn o" data-fdgo="search">Search</button></div></div></section>`}
// Each record's own colours fill the screen behind it: its cover, blurred.
function fdBg(r){r.querySelectorAll('.fds[data-cov]:not(.bgd)').forEach(s=>{s.classList.add('bgd');if(s.dataset.cov)s.querySelector('.fdbg').style.backgroundImage=`url(${JSON.stringify(s.dataset.cov)})`})}
// The feed fills whatever's left of the screen between the top bar and the tab bar.
function fdSize(){const l=$('#fdl');if(!l)return;const bot=[...document.querySelectorAll('nav[aria-label="Browse"],#mini[data-on]')].map(e=>e.getBoundingClientRect()).filter(b=>b.height&&b.top>innerHeight/2).reduce((m,b)=>Math.max(m,innerHeight-b.top),0);const h=Math.max(360,innerHeight-l.getBoundingClientRect().top-bot);l.style.height=h+'px';l.style.setProperty('--h',h+'px')}
addEventListener('resize',()=>fdLive()&&fdSize());
// Saving lives in one place: the record icon in the top bar (save-dot.js), the same as every other page. Home has no save button of its own (Rob, Dec 19).
function fdTop(){if(!FD?.el)return;if(typeof svDotUI==='function')svDotUI();
  const m=FD.el.querySelector('[data-fdgo="mute"]');if(m){const off=fdMuted();m.innerHTML=off?FD_SND.off:FD_SND.on;m.setAttribute('aria-label',off?'Turn sound on':'Mute');m.setAttribute('aria-pressed',off)}
  FD.el.querySelectorAll('[data-fdc]').forEach(b=>b.closest('.fdtop')&&b.setAttribute('aria-pressed',b.dataset.fdc===FD.mode))}

// Which record is on screen. Landing on a new one plays its preview; going forward past a record you didn't mark counts as a pass.
function fdWatch(){FD.obs?.disconnect();const l=$('#fdl');FD.obs=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){const j=FD.l.findIndex(x=>x.k==e.target.dataset.k);if(j>=0)fdLand(j)}},{root:l,threshold:.6});l.querySelectorAll('.fds[data-k]').forEach(s=>FD.obs.observe(s))}
function fdLand(j,first){if(!FD||(!first&&j===FD.i))return;if(j>FD.i){for(let x=FD.i;x<j;x++){const a=FD.l[x]?.a;if(a&&!fl.mark?.has(a.id))flipMark(a,'pass')}sessionStorage.setItem(FD_HINT,'1');FD.el?.querySelector('.fdhint')?.remove()}
  FD.i=j;if(FD.l.length-j<5)fdAdd(fdMore(6));const x=FD.l[j];clearTimeout(FD.hearT);fdAddr();if(x?.a){fdPlay(x.a);fdHear(x.a);const nx=FD.l.slice(j+1,j+3).filter(y=>y.a);for(const y of nx)fdPrev(y.a).then(u=>{if(u==='')fdSink(y)})}else fdHush()}
function fdAdd(got){if(!got.length||!FD.el)return;const l=$('#fdl');l.insertAdjacentHTML('beforeend',got.map(fdSlide).join(''));fdBg(l);got.forEach(x=>{const s=l.querySelector(`[data-k="${x.k}"]`);if(s)FD.obs.observe(s)})}
function fdAddr(){const p=fdPath();if(!p||!routed||document.body.classList.contains('rvon'))return;if(location.pathname!==p)history.replaceState(history.state,'',p+location.search);const a=FD.l[FD.i].a;document.title=`${a.title} by ${a.artist} | Going Gold Vinyl`}
// Scroll only the feed itself, never the page around it.
const fdTo=(j,smooth)=>{const l=$('#fdl'),s=l?.querySelectorAll('.fds')[j];if(s)l.scrollTo({top:s.offsetTop-l.firstElementChild.offsetTop,behavior:smooth&&!matchMedia('(prefers-reduced-motion: reduce)').matches?'smooth':'auto'})};
function fdGo(d){if(FD?.el)fdTo(FD.i+d,1)}

// Sound: Apple's 30-second preview of the album's best-known song. Sound is on, like Reels; the mute button (or a tap on the cover) holds for every record after.
// A record with no preview, found while it's still ahead of you, moves 4 records further down (once), so the feed doesn't stop on a silent card (Rob, Dec 19).
// One you were sent a link to stays where it is.
function fdSink(y){fyNoPrev(y.a);if(!FD||y.sunk||y.seed)return;const j=FD.l.indexOf(y);if(j<=FD.i+0||j<0)return;y.sunk=1;const to=Math.min(FD.l.length-1,j+4);if(to<=j)return;
  FD.l.splice(j,1);FD.l.splice(to,0,y);const el=FD.el.querySelector(`[data-k="${y.k}"]`),after=FD.el.querySelector(`[data-k="${FD.l[to-1].k}"]`);if(el&&after)after.after(el)}
async function fdPrev(a){if(a.prev!==undefined)return a.prev;try{const h=a.hear||a,ap=await appleOf(a),l=await apple('search?entity=song&limit=25&term='+encodeURIComponent(h.artist+' '+h.title.replace(/\(.*?\)/g,'')));
    const t=l.find(t=>t.previewUrl&&ap&&t.collectionId==ap)||l.find(t=>t.previewUrl&&by(h,t.artistName)&&titled(h,t.collectionName.replace(/ - (Single|EP)$/,'')));a.prev=t?.previewUrl||'';const u=t?.collectionViewUrl||t?.trackViewUrl||'';if(/^https:\/\/music\.apple\.com\//.test(u))a.prevAt=u.split('?')[0]}catch{return''}return a.prev}
async function fdPlay(a){const tok=FD.tok=(FD.tok||0)+1,au=fdAu();au.pause();fdPill(0);const url=await fdPrev(a);if(!FD||tok!==FD.tok||!fdLive())return;
  const s=FD.el.querySelector(`.fds[data-k="${FD.l[FD.i]?.k}"]`);s?.querySelector('.fdnone')?.toggleAttribute('hidden',!!url);const am=s?.querySelector('.fdam');if(am&&a.prevAt){am.href=a.prevAt;am.hidden=false}if(!url)return oneMini();
  if(au.src!==url){au.src=url}au.currentTime=0;au.muted=fdMuted();if(fdHeld())return oneMini();au.play().catch(()=>{au.muted=true;FD.blocked=1;au.play().catch(()=>{});fdTapOnce()})}
// "Tap for sound" shows once a visit (Rob, Dec 19). It goes away on a tap or when you move on, and any tap or key on the page turns the sound on,
// since the browser only lets a page play sound after you've touched it. Scrolling alone doesn't count for the browser, so a scroll just keeps the clip quiet.
// Home's feed is the only thing that scrolls in Home. If anything nudges the page around it (focus coming back from the album page,
// the space bar, the mini player growing), put the page back, so the top bar and the cover never slide out of view.
addEventListener('scroll',e=>{if(!fdLive()||!FD?.el)return;const t=e.target;if(t===document||t===document.documentElement||t===document.body){if(scrollY)scrollTo(0,0);return}
  if(t instanceof Element&&t!==FD.el.querySelector('#fdl')&&t.contains(FD.el)&&t.scrollTop)t.scrollTop=0},{capture:true,passive:true});
const FD_TAP='going-gold.feed-tap';function fdTapOnce(){try{if(sessionStorage.getItem(FD_TAP))return;sessionStorage.setItem(FD_TAP,'1')}catch{}fdPill(1)}
for(const ev of['pointerdown','pointerup','keydown'])document.addEventListener(ev,e=>{if(!FD?.blocked||!fdLive()||fdHeld()||e.target.closest?.('#mini'))return;fdUnblock()},true);
// Phones won't play sound until you touch the screen, so a big prompt sits over the record until you do (Rob: the small button was easy to miss).
function fdPill(on){const t=FD?.el;if(!t)return;let p=t.querySelector('.fdtap');if(on&&!p&&!fdMuted())t.insertAdjacentHTML('beforeend',`<button class="fdtap" data-fdgo="sound">${FD_SND.off}<span>Tap for sound</span></button>`);else if(!on)p?.remove()}
// Listening is a signal too (Rob, Dec 19): 10 seconds of a record's preview with the sound on counts as a light like, the same as playing it.
function fdHear(a){FD.hearT=setTimeout(()=>{const au=FD?.au;if(FD.l[FD.i]?.a===a&&fdLive()&&au&&!au.paused&&!au.muted)fyLike(a,'hear')},10e3)}
// The first touch anywhere in the feed lets the browser play sound.
function fdUnblock(){if(!FD?.blocked)return;FD.blocked=0;fdPill(0);if(FD.au&&!fdMuted()&&!fdHeld()){FD.au.muted=false;FD.au.play().catch(()=>{if(!FD?.au)return;FD.au.muted=true;FD.blocked=1;FD.au.play().catch(()=>{})})}}
function fdMute(off){SAFE.set(FD_MUTE,off?1:null);if(FD?.au){FD.au.muted=off;if(!off&&FD.au.paused&&FD.au.src&&!fdHeld())FD.au.play().catch(()=>{})}fdPill(0);fdTop()}
document.addEventListener('visibilitychange',()=>{if(!FD?.au)return;if(document.hidden)FD.au.pause();else if(fdLive()&&FD.au.src&&!fdHeld())FD.au.play().catch(()=>{})});
// Leaving Home stops the preview.
new MutationObserver(()=>{if(FD?.au&&!FD.au.paused&&!fdLive())fdHush();if(typeof svDotUI==='function')svDotUI()}).observe($('#in'),{childList:true});

// Want it and Own it. Tapping the lit one again takes it back off. A mark moves on to the next record, the way a crate flip does.
function fdMark(j,k){const x=FD.l[j],a=x?.a;if(!a)return;let m=flipMem(),was=fl.mark?.get(a.id);
  if(was==='no'){fyNo(a,1);fl.mark.delete(a.id);m=flipMem();if(k==='no')return fdPress(x,a,k);was=undefined}
  if(k==='no'){if(was&&was!=='pass'){m.pile=m.pile.filter(p=>p.id!==a.id);flipKeep(m);FD.picks=Math.max(0,FD.picks-1)}(fl.mark??=new Map()).set(a.id,'no');fyNo(a);return fdPress(x,a,k)}
  if(was===k){fl.mark.delete(a.id);m.pile=m.pile.filter(p=>p.id!==a.id);flipKeep(m);FD.picks=Math.max(0,FD.picks-1)}
  else if(was&&was!=='pass'){fl.mark.set(a.id,k);m.pile=m.pile.filter(p=>p.id!==a.id);m.pile.push(keep1(a,k==='got'?'have':'want'));flipKeep(m);fyLog(a,k,'d')}
  else{flipMark(a,k);FD.picks++;setTimeout(fdCoach,80);if(FD.picks%FD_SAVE===0&&!FD.l.slice(j+1,j+4).some(y=>y.save)){const s={k:++fdKey,save:pileN()};FD.l.splice(j+1,0,s);const el=FD.el.querySelector(`[data-k="${x.k}"]`);el?.insertAdjacentHTML('afterend',fdSlide(s));const n=FD.el.querySelector(`[data-k="${s.k}"]`);if(n)FD.obs.observe(n)}}
  fdPress(x,a,k)}
function fdPress(x,a,k){const j=FD.l.indexOf(x),s=FD.el.querySelector(`[data-k="${x.k}"]`),now=fl.mark?.get(a.id);s?.querySelectorAll('[data-fdgo="want"],[data-fdgo="got"],[data-fdgo="no"]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.fdgo===now));fdTop();
  if(now===k){clearTimeout(FD.adv);FD.adv=setTimeout(()=>FD?.i===j&&fdGo(1),650)}}
// The first Own or Want shows where picks go, right there on the page: a small note under the top bar's record icon, which pulses.
// Shown once: signed out, once a visit (this tab); signed in, once ever. Whichever comes first, Own or Want, uses it up.
const FD_COACH='going-gold.coach-save';
function fdCoach(){const st=me?localStorage:sessionStorage;try{if(st.getItem(FD_COACH))return;st.setItem(FD_COACH,'1')}catch{return}
  const d=[...document.querySelectorAll('[data-svdot]')].find(x=>!x.hidden&&x.offsetParent);if(!d)return;
  $('#fdcoach')?.remove();const p=document.createElement('div');p.id='fdcoach';p.setAttribute('role','status');
  p.innerHTML=`<b>Your picks wait here.</b> ${me?'Tap the record to save them to Discogs.':'Tap the record to sign in with Discogs and keep them.'}<button type="button" class="lk" data-fdcoach>Got it</button>`;
  document.body.append(p);const r=d.getBoundingClientRect(),w=p.offsetWidth,x=Math.max(10,Math.min(innerWidth-w-10,r.left+r.width/2-w/2));
  p.style.left=x+'px';p.style.top=(r.bottom+10)+'px';p.style.setProperty('--tip',Math.max(16,Math.min(w-16,r.left+r.width/2-x))+'px');
  d.classList.add('coach');const end=()=>{clearTimeout(t);p.classList.add('out');d.classList.remove('coach');setTimeout(()=>p.remove(),250);document.removeEventListener('pointerdown',off,true)};
  const off=e=>{if(!p.contains(e.target)||e.target.closest('[data-fdcoach]'))end()},t=setTimeout(end,7000);setTimeout(()=>document.addEventListener('pointerdown',off,true),300)}
function fdBurst(j){const s=FD.el.querySelector(`[data-k="${FD.l[j]?.k}"] .fdburst`);if(!s)return;s.classList.remove('on');void s.offsetWidth;s.classList.add('on')}

drawer.addEventListener('click',e=>{if(!FD?.el?.contains(e.target))return;fdUnblock();const c=e.target.closest('[data-fdc]');if(c){e.preventDefault();e.stopPropagation();if(c.dataset.fdc!==FD.mode||FD.l.some(x=>x.end))fdStart(c.dataset.fdc);return}
  const b=e.target.closest('[data-fdgo]'),art=e.target.closest('[data-fdart]');if(!b&&!art)return;if(b?.closest('.dcp'))return;e.preventDefault();e.stopPropagation();
  const sec=e.target.closest('.fds'),j=sec?FD.l.findIndex(x=>x.k==sec.dataset.k):FD.i,a=FD.l[j]?.a;
  if(art){// One tap opens the album page over the feed (close it and you're on the same record, still playing); two taps want it.
    if(FD.tap&&Date.now()-FD.tap<300){clearTimeout(FD.tapT);FD.tap=0;if(fl.mark?.get(a.id)!=='want')fdMark(j,'want');fdBurst(j);return}FD.tap=Date.now();FD.tapT=setTimeout(()=>{FD.tap=0;recOpen(a)},300);return}
  const k=b.dataset.fdgo;if(k==='want'||k==='got'||k==='no')return fdMark(j,k);if(k==='share')return a&&fdShare(a,b);if(k==='mute')return fdMute(!fdMuted());if(k==='sound')return fdMute(false);
  if(k==='help'){sessionStorage.removeItem(FD_HINT);FD.el.querySelector('.fdhint')?.remove();return FD.el.insertAdjacentHTML('beforeend','<div class="fdhint" role="note"><b>Swipe up</b> for the next record, down to go back<br><b>Double-tap</b> the cover to want it<br><b>Tap</b> it for the album page (and the full album on the turntable)<br><b>Not for me</b> means never show it again<br><b>Speaker button</b> mutes or unmutes<br>Nothing goes to Discogs until you save</div>')}
  if(k==='view')return a&&recOpen(a);fdHush();if(k==='pile')return openPile();if(k==='search')return enter('search');if(!a)return;if(k==='spin')return spinIt(a)},true);
// Starting a record in the real player (Spotify), from anywhere, stops the preview.
{const f=load;load=function(...x){fdHush();return f.apply(this,x)}}
drawer.addEventListener('click',e=>{const h=e.target.closest?.('.fdhint');if(h){sessionStorage.setItem(FD_HINT,'1');h.remove()}});
document.addEventListener('keydown',e=>{if(!fdLive()||e.target.closest?.('input,textarea,select')||box.open||e.metaKey||e.ctrlKey)return;const k=e.key;
  if(k==='ArrowDown'||k==='j'){e.preventDefault();fdGo(1)}else if(k==='ArrowUp'||k==='k'){e.preventDefault();fdGo(-1)}else if(k==='m')fdMute(!fdMuted())});

// Share a record from the feed: the link opens Home on that record, and its card shows the cover, title and artist.
function fdShare(a,b){const art=/^https:\/\/[\w-]+\.mzstatic\.com\/image\/thumb\/([\w\/.-]+)\/\d+x\d+\w*\.\w+$/.exec(COVERS.get(a.id)||a.cover||'')?.[1],c=!a.listed&&art?'?c='+art:'';
  shareOut(location.origin+'/discover/'+linkOf(a).split('/album/')[1]+c,{title:`${a.title} by ${a.artist}`,text:`Found this digging on Going Gold Vinyl: ${a.title} by ${a.artist}`,b})}
// The mini player at the bottom runs the feed's preview while you're in Home: play and pause the clip, tap the bar for the album page.
// In Home it always shows the record on screen, never the turntable or Spotify. A record Apple has no preview for shows "No preview" and no play button.
const fdMiniOn=()=>fdLive()&&!!FD.l[FD.i]?.a;
function fdMini(){const m=$('#mini'),a=FD.l[FD.i].a,has=!!a.prev&&FD.au?.src===a.prev,pl=has&&!FD.au.paused&&!FD.au.muted;m.dataset.fd='1';m.setAttribute('aria-label','Open the album page');m.toggleAttribute('data-on',true);$('#tmini')?.removeAttribute('data-on');
  const np=has?'y':a.prev===''?'n':'?';if(m.dataset.a!==a.id||m.dataset.np!==np){m.dataset.a=a.id;m.dataset.np=np;m.querySelector('.md').innerHTML=disc(a.pressing,lab(a),'mini-'+a.id,'',inked(a));m.querySelector('b').textContent=a.title;m.querySelector('small').textContent=a.artist+(has?' · preview':a.prev===''?' · no preview':'')}
  const q=m.querySelector('.mpl');q.hidden=!has;q.setAttribute('aria-label',pl?'Pause the preview':'Play the preview');q.innerHTML=pl?'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
  m.classList.toggle('spin',pl&&!still);document.body.style.setProperty('--mini',m.offsetHeight+'px');requestAnimationFrame(fdSize)}
// Caught on the way down, before the mini player's own buttons (which would start Spotify). The bar is built after this file loads.
document.addEventListener('click',e=>{const m=e.target.closest?.('#mini');if(!m?.dataset.fd||!fdMiniOn())return;e.preventDefault();e.stopImmediatePropagation();const a=FD.l[FD.i].a;
  if(!e.target.closest('.mpl')||!a.prev)return recOpen(a);if(FD.blocked&&!fdHeld()){fdUnblock();return oneMini()}const au=FD.au;if(au.paused||au.muted){fdHold(0);FD.blocked=0;fdPill(0);if(fdMuted())fdMute(false);au.muted=false;au.play().catch(()=>{})}else{fdHold(1);au.pause()}oneMini()},true);
