// Buttons (Rob, Dec 20): Own it, Want it, Not for me and Share sit in one row under the record, in thumb reach, like Instagram.
// No "why it's here" line in the feed (Rob, Dec 20: too much). The title and artist already show in the mini player right below, so on phones the card shows
// only the Legend/Grail mark icons (no year either: it's on the album page). Wider screens, where the mini player is far away, keep the title and artist, then the Apple Music credit. The title stays for screen readers. A mark's popover closes when you swipe on.
// Home's feed (Rob, Dec 19): one record fills the screen and a 30-second Apple Music preview plays as you land on it, like Reels.
// Swipe up (or scroll) for the next record, down to go back. Double-tap the cover for Want it, tap it to mute.
// Moving on counts nothing, unless it's a quick flick (see fdLand). It never ends: more records are dealt long before you reach the bottom.
// Every FD_SAVE picks, one card in the stream offers to save them; flip past it and it's gone.
// No tips note over the first record (Rob, Dec 20: "people can figure it out"). The full tips still open from a help button if one is shown.
const FD_MUTE='going-gold.feed-muted',FD_HINT='going-gold.feed-hint',FD_SAVE=8;
const FD_SND={on:SV('<path d="M4 9.5v5h3.5L12 18V6L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>'),off:SV('<path d="M4 9.5v5h3.5L12 18V6L7.5 9.5z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>')};
// The same record that stands for Unsaved everywhere else; in Home it sits in the save button and the top bar's copy steps aside.
const FD_REC=SV('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.5"/><circle cx="12" cy="12" r="1.6"/>');
let FD=null,fdKey=0,FD_SEED=null;
const fdMuted=()=>!!SAFE.get(FD_MUTE);
// Pausing the mini player holds, like mute (Rob, Dec 19): the next records stay paused until you press play again. Kept for this visit.
// The clip itself, the pause that holds and the mini player live in js/components/clip-player.js, shared with any page that plays one record's preview.
const fdHeld=clipHeld,fdHold=clipHold;
// Home's feed is only "on" while you can see it. On the turntable (Play full album) it's off, so the page scrolls, the arrow keys scroll,
// and nothing in the feed plays or counts a listen behind the album (Rob, Dec 20: "Play full album should exit discover mode").
const fdGone=()=>{const v=document.body.dataset.view;return v&&v!=='browse'||document.body.classList.contains('rvon')};
const fdLive=()=>!!(FD?.el?.isConnected&&room==='flip'&&!document.hidden&&!fdGone());
const fdAu=()=>FD.au=clipAudio();
function fdHush(){if(FD?.au){FD.au.pause();FD.tok=(FD.tok||0)+1}}

// Start a feed for one of Home's crates. For you and Collector's edition deal from the picker; Borrowed Tastes looks through friends' crates first.
async function fdStart(mode){if(!fl)flipRoom();fyStyGet();fyFreshGet();tsData();fdHush();const m=flipMem();if(mode!=='friends'){m.mode=mode;flipKeep(m)}
  const au=FD?.au,picks=FD?.picks||0;FD={mode,l:[],i:0,picks,au,el:null};fl.last=mode;
  Object.assign(fl,{dn:0,ra:[],rp:[],rs:[],pick:'',view:'',from:mode==='friends'?'':mode,src:'you',q:[],card:null,deck:null,recent:[],cap:1e9});fl.why??=new Map();
  if(mode==='friends'){FD.wait=1;fdDraw();await btLoad();if(FD?.mode!=='friends')return;FD.wait=0;if(BT.st==='ok')fl.from='friends';else FD.l.push({k:++fdKey,end:BT.st})}
  else{if((mine.length||taste().length)&&!fl.warm){fl.warm=1;warmAlley()}if(!fl.cov?.[mode]){(fl.cov||={})[mode]=1;setTimeout(()=>fyCov(mode),1500)}
    if(mode==='foryou'&&me&&plOK()&&SOON.friends&&!fl.btw){fl.btw=1;setTimeout(()=>btLoad()?.catch?.(()=>{}),8e3)}}
  if(mode==='foryou'&&fyKnown()&&typeof tsSeedKnown==='function')tsSeedKnown();// Similar artists for your shelf's and playlists' top artists (taste-start.js).
  if(mode==='foryou'&&!tsNeed()&&(tsGenres().size||!fyKnown())){await tsReady();if(FD?.mode!==mode)return}
  if(FD_SEED){FD.l.push({k:++fdKey,a:FD_SEED,why:'Shared with you',seed:1});FD_SEED=null}if(FD.l.length<6)fdMore(6);fdDraw()}
// A /discover/<album> link puts that record first. If the feed is already open, it slots in where you are.
function fdSeed(a){if(!a)return;if(!FD?.el?.isConnected){FD_SEED=a;return}if(FD.l[FD.i]?.a===a)return;const j=FD.l.findIndex(x=>x.a===a);if(j>=0&&j!==FD.i){FD.l.splice(j,1);if(j<FD.i)FD.i--}if(FD.l[FD.i]?.a!==a)FD.l.splice(FD.i,0,{k:++fdKey,a,why:'Shared with you',seed:1});FD.el=null;fdDraw()}
// Each record in the feed has its own address, /discover/<album>, so a refresh or a shared link lands on it.
const fdPath=()=>{const a=FD?.el?.isConnected&&FD.l[FD.i]?.a;return a?'/discover/'+albumPath(a).split('/album/')[1]:''};
// Deal n more records onto the end. When the crate truly has nothing left, the last card says so.
function fdMore(n){if(!FD||FD.l.some(x=>x.end))return[];const got=flipDeal(n).filter(a=>!FD.l.some(x=>x.a===a)).map(a=>({k:++fdKey,a,why:fl.why?.get(a.id)||''}));if(!got.length)got.push({k:++fdKey,end:'out'});
  // About 10 records in, once, for someone we still don't know well: the taste card as "Getting closer" (taste-card.js; it replaced the round-2 chips Dec 20).
  else if(FD.mode==='foryou'&&(FD.l.length>=10||tsForce2)&&!FD.l.some(x=>x.tc==='r2')&&!FD.l.slice(-6).some(x=>x.tc)&&tsR2Due()&&typeof tcSlide==='function'){FD.tcR=1;got.splice(1,0,{k:++fdKey,tc:'r2'})}
  // Your taste as a card (taste-card.js): the weekly check-in slots in like round 2; "Not feeling these?" comes from fdLand.
  if(got[0]&&!got[0].end&&!got.some(x=>x.tc)&&typeof tcDue==='function'&&(FD.l.length>=20||tcForce)){if(tcForce==='cold'&&!FD.tcC){FD.tcC=1;got.splice(1,0,{k:++fdKey,tc:'cold'})}else if(tcDue()){FD.tcR=1;got.splice(1,0,{k:++fdKey,tc:'week'})}}
  FD.l.push(...got);return got}

// Home's page is the feed. Redraws of the Home page leave a feed that's already on screen alone, so the record and its sound keep going.
// One feed, no crate chips (Rob, Dec 19): For you already blends in the Legends, Grails, runs and, once we know you, friends' picks.
function fdDraw(){if(!FD)return fdStart('foryou');if(FD.mode==='foryou'&&tsNeed()){fdHush();FD.el=null;tsDraw();return tsSize()}if(FD.el?.isConnected&&!FD.wait&&FD.el.dataset.m===FD.mode){fdTop();setTimeout(fdBack);return}
  body(`<h2 class="sr">Discover</h2><div class="fd" id="fd" data-m="${FD.mode}">
    ${FD.mode==='foryou'&&!FD.wait?`<button type="button" class="fdtune" data-tuopen aria-label="Tune what Discover shows you">${TU_ICO}<span>Tune</span></button>`:''}
    <div class="fdl" id="fdl" tabindex="-1">${FD.wait?`<section class="fds fdmsg"><div class="fdcard"><h3>Looking through your friends' crates</h3><p>For albums with songs on your playlists that you don't own or want yet.</p></div></section>`:FD.l.map(fdSlide).join('')}</div>
    </div>`,'fdpage');
  FD.el=$('#fd');fdSize();fdBg(FD.el);fdTop();fdWatch();if(FD.i)fdTo(FD.i);if(!FD.wait)setTimeout(()=>fdLand(FD.i,1),60)}
function fdSlide(x){if(x.end)return fdEndSlide(x);if(x.tc)return tcSlide(x);if(x.save)return`<section class="fds fdsave" data-k="${x.k}"><div class="fdcard"><p class="fdbig">${x.save}</p><h3>picks waiting</h3><p>Nothing goes to Discogs until you save.</p>${me?`<button class="btn" data-fdgo="pile">Save to Discogs</button>`:live?`<a class="btn" href="${esc(signin('/?flip=pile'))}">Sign in to keep them</a>`:`<button class="btn" data-fdgo="pile">See your picks</button>`}<p class="fine">Or keep swiping.</p></div></section>`;
  const a=x.a,k=fl.mark?.get(a.id);return`<section class="fds" data-k="${x.k}" data-cov="${esc(a.cover||'')}"><div class="fdbg"></div>
    <div class="fdin"><div class="fdart" data-fdart>${cover(a,'wrap')}<span class="fdburst" aria-hidden="true">${ICO.want}</span><span class="fdnone" hidden>No preview for this one</span></div>
    <div class="fdmeta"><div class="fdtx"><h3 class="fdtt"><button class="lk" data-fdgo="view">${esc(a.title)}</button></h3><p class="fdta">${esc(a.artist)}</p><div class="fdrw">${badges(a)}</div><a class="fdam" target="_blank" rel="noopener" hidden>Preview from Apple Music ↗</a></div></div>
    <div class="fdr"><button class="fdb own" data-fdgo="got" aria-pressed="${k==='got'}">${ICO.have}<span>Own it</span></button><button class="fdb wt" data-fdgo="want" aria-pressed="${k==='want'}">${ICO.want}<span>Want it</span></button><button class="fdb no" data-fdgo="no" aria-pressed="${k==='no'}">${ICO.pass}<span>Not for me</span></button><button class="fdb" data-fdgo="share">${ICO.share}<span>Share</span></button></div></div></section>`}
function fdEndSlide(x){const o=fyChipsOK().filter(k=>k!==FD.mode),t=x.end==='nofriends'?'Follow a few friends first':x.end==='out'?`That's everything ${FY_NAME[FD.mode]} has right now`:'Nothing from friends\' crates yet',p=x.end==='nofriends'?'Borrowed Tastes looks through the crates of people you follow.':x.end==='out'?'You\'ve flipped every record it can deal. It keeps learning, so check back soon.':'It finds albums in your friends\' crates with songs on your playlists. None turned up this time.';
  return`<section class="fds fdmsg" data-k="${x.k}"><div class="fdcard"><h3>${esc(t)}</h3><p>${esc(p)}</p><div class="ctl">${o.map(k=>`<button class="btn o" data-fdc="${k}">${esc(FY_NAME[k])}</button>`).join('')}<button class="btn o" data-fdgo="search">Search</button></div></div></section>`}
// Each record's own colours fill the screen behind it: its cover, blurred.
function fdBg(r){r.querySelectorAll('.fds[data-cov]:not(.bgd)').forEach(s=>{s.classList.add('bgd');if(s.dataset.cov)s.querySelector('.fdbg').style.backgroundImage=`url(${JSON.stringify(s.dataset.cov)})`})}
// The feed fills whatever's left of the screen between the top bar and the tab bar.
function fdSize(){const l=$('#fdl');if(!l)return;const h=Math.max(360,roomBelow(l));l.style.height=h+'px';l.style.setProperty('--h',h+'px');if(scrollY&&fdLive())scrollTo(0,0)}
addEventListener('resize',()=>fdLive()&&fdSize());
// Saving lives in one place: the record icon in the top bar (save-dot.js), the same as every other page. Home has no save button of its own (Rob, Dec 19).
function fdTop(){if(!FD?.el)return;if(typeof svDotUI==='function')svDotUI();
  const m=FD.el.querySelector('[data-fdgo="mute"]');if(m){const off=fdMuted();m.innerHTML=off?FD_SND.off:FD_SND.on;m.setAttribute('aria-label',off?'Turn sound on':'Mute');m.setAttribute('aria-pressed',off)}
  FD.el.querySelectorAll('[data-fdc]').forEach(b=>b.closest('.fdtop')&&b.setAttribute('aria-pressed',b.dataset.fdc===FD.mode))}

// Which record is on screen. Landing on a new one plays its preview.
// Going forward past a record you didn't mark (Rob, Dec 20): leaving it in under FD_FLICK with no listen is a small no; any slower, it counts nothing.
const FD_FLICK=2000;
function fdWatch(){FD.obs?.disconnect();const l=$('#fdl');FD.obs=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){const j=FD.l.findIndex(x=>x.k==e.target.dataset.k);if(j>=0)fdLand(j)}},{root:l,threshold:.6});l.querySelectorAll('.fds[data-k]').forEach(s=>FD.obs.observe(s))}
function fdLand(j,first){if(!FD||(!first&&j===FD.i))return;if(j>FD.i){const now=Date.now();for(let x=FD.i;x<j;x++){const a=FD.l[x]?.a;if(a&&typeof tcPass==='function')tcPass(a);if(!a||fl.mark?.has(a.id)||fyShared.has(a.id))continue;
    const stay=x===FD.i&&FD.at?now-FD.at:0;if(stay<FD_FLICK&&!fyHeard.has(a.id)&&!fyLiked.has(a.id))flipMark(a,'pass',1);else fySkip(a)}sessionStorage.setItem(FD_HINT,'1');FD.el?.querySelector('.fdhint')?.remove()}
  if(typeof mkShut==='function')mkShut();FD.i=j;FD.at=Date.now();if(FD.l.length-j<5)fdAdd(fdMore(6));if(typeof tcCheck==='function')tcCheck();const x=FD.l[j];clearTimeout(FD.hearT);fdAddr();if(x?.tc)tcSeen(x);if(x?.a){fdPlay(x.a);fdHear(x.a);const nx=FD.l.slice(j+1,j+3).filter(y=>y.a);for(const y of nx)fdPrev(y.a).then(u=>{if(u==='')fdSink(y)})}else fdHush()}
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
// Back in Home (Rob, Dec 19 6:46pm): an album playing on the turntable stops, and the record you're on plays its preview again.
// Play full album on the album page is the way out of Home; coming back is the way in. Two things never play at once.
function fdBack(){if(!fdLive())return;fdSize();if(playing&&on)music?.x?.pause();const a=FD.l[FD.i]?.a,au=CLIP.au;if(a&&(!au||au.paused||!a.prev||au.src!==a.prev))fdPlay(a)}
{const f=oneView;oneView=function(v){const r=f.apply(this,arguments);if(v!=='now')setTimeout(fdBack);return r}}
const fdPrev=clipFind;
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
// Listening is a strong signal (Rob, Dec 20): 10 seconds of a record's preview playing with the sound on counts as much as Want it (fyHear).
function fdHear(a){FD.hearT=setTimeout(()=>{const au=FD?.au;if(FD.l[FD.i]?.a===a&&fdLive()&&au&&!au.paused&&!au.muted)fyHear(a)},10e3)}
// The first touch anywhere in the feed lets the browser play sound.
function fdUnblock(){if(!FD?.blocked)return;FD.blocked=0;fdPill(0);if(FD.au&&!fdMuted()&&!fdHeld()){FD.au.muted=false;FD.au.play().catch(()=>{if(!FD?.au)return;FD.au.muted=true;FD.blocked=1;FD.au.play().catch(()=>{})})}}
function fdMute(off){SAFE.set(FD_MUTE,off?1:null);if(FD?.au){FD.au.muted=off;if(!off&&FD.au.paused&&FD.au.src&&!fdHeld())FD.au.play().catch(()=>{})}fdPill(0);fdTop()}
document.addEventListener('visibilitychange',()=>{if(!FD?.au)return;if(document.hidden)FD.au.pause();else if(fdLive()&&FD.au.src&&!fdHeld())FD.au.play().catch(()=>{})});
// Leaving Discover, by any door (another tab, the player, a record's page or a crate over it), stops the preview. Coming back starts it again.
new MutationObserver(()=>{if(FD?.au&&!FD.au.paused&&!fdLive())fdHush();if(typeof svDotUI==='function')svDotUI()}).observe($('#in'),{childList:true});
let fdWas=false;new MutationObserver(()=>{const gone=!!fdGone();if(gone===fdWas)return;fdWas=gone;if(gone)fdHush();else if(fdLive())setTimeout(fdBack)}).observe(document.body,{attributes:true,attributeFilter:['data-view','class']});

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
  if(k==='help'){sessionStorage.removeItem(FD_HINT);FD.el.querySelector('.fdhint')?.remove();return FD.el.insertAdjacentHTML('beforeend','<div class="fdhint" role="note"><b>Swipe up</b> for the next record, down to go back. Skipping is free<br><b>Listening</b> for a few seconds tells us you like it<br><b>Double-tap</b> the cover to want it<br><b>Tap</b> it for the album page (and the full album on the turntable)<br><b>Not for me</b> means never show it again<br><b>Speaker button</b> mutes or unmutes<br>Nothing goes to Discogs until you save</div>')}
  if(k==='view')return a&&recOpen(a);fdHush();if(k==='pile')return openPile();if(k==='search')return enter('search');if(!a)return;if(k==='spin')return spinIt(a)},true);
// Starting a record in the real player (Spotify), from anywhere, stops the preview.
{const f=load;load=function(...x){fdHush();return f.apply(this,x)}}
drawer.addEventListener('click',e=>{const h=e.target.closest?.('.fdhint');if(h){sessionStorage.setItem(FD_HINT,'1');h.remove()}});
document.addEventListener('keydown',e=>{if(!fdLive()||e.target.closest?.('input,textarea,select')||box.open||e.metaKey||e.ctrlKey)return;const k=e.key;
  if(k==='ArrowDown'||k==='j'){e.preventDefault();fdGo(1)}else if(k==='ArrowUp'||k==='k'){e.preventDefault();fdGo(-1)}else if(k==='m')fdMute(!fdMuted())});

// Share a record from the feed: the link opens Home on that record, and its card shows the cover, title and artist.
function fdShare(a,b){fyShare(a);const art=/^https:\/\/[\w-]+\.mzstatic\.com\/image\/thumb\/([\w\/.-]+)\/\d+x\d+\w*\.\w+$/.exec(COVERS.get(a.id)||a.cover||'')?.[1],c=!a.listed&&art?'?c='+art:'';
  shareOut(location.origin+'/discover/'+linkOf(a).split('/album/')[1]+c,{title:`${a.title} by ${a.artist}`,text:`Found this digging on Going Gold Vinyl: ${a.title} by ${a.artist}`,say:'Send this record to a friend.',b})}
// The mini player shows Home's record on screen (clip-player.js): play and pause run the clip, a tap on the bar opens the album page.
// The turntable screen keeps its own bottom bar, even with Home behind it (Rob, Dec 19: previews in Home and scans, the turntable everywhere else).
clipHost({live:()=>fdLive()&&document.body.dataset.view!=='now',rec:()=>FD?.l[FD.i]?.a,open:a=>recOpen(a),blocked:()=>!!FD?.blocked,unblock:fdUnblock,resize:()=>requestAnimationFrame(fdSize),
  play:()=>{const au=fdAu();FD.blocked=0;fdPill(0);if(fdMuted())fdMute(false);au.muted=false;au.play().catch(()=>{})}});
