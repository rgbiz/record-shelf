// Page addresses: /album/, /now-playing/, /crates/ and back and forward.
// Addresses: each page, crate and album has its own, so links can be shared and Back works. Old #id and /a/ links still open their album.
// A host's own party is at /party/<code>. Anyone else who opens that address goes to the guest link, /p/<code>.
const RP={activity:'feed',discover:'flip',store:'store',legends:'cl-legends',platinum:'cl-plat',grail:'cl-plat',runs:'cl-runs',library:'crates',digital:'digital',wishlist:'wish',certified:'badges',hunting:'hunting',party:'party',hauls:'hauls',unbox:'unbox',search:'search',settings:'settings',taste:'taste',pile:'pile',unsaved:'pile',followers:'friends',friends:'friends'},RPU={library:'crates',digital:'p-digital',activity:'p-activity',certified:'badges',hunting:'hunting',followers:'p-followers',following:'p-following'},PRU=Object.fromEntries(Object.entries(RPU).map(([k,v])=>[v,k])),PR=Object.fromEntries(Object.entries(RP).map(([k,v])=>[v,k]));PR.haul='hauls';
// FRTAB: which list the Friends page shows, Following ('') or Followers (/followers).
let FRTAB='',NPSH=null;/* NPSH: the record a Now Playing link's page came with. */let routing=true,rq=0,routed=false,PNOTE='';// PNOTE: a note that should still show once routing opens Unsaved (the unbox link back).
// Home, the player, lives at the plain domain once you're signed in. Signed out, the plain domain is the About page, so Home is /home.
// Discover has its own address, /discover.
const homePath=()=>'/discover',playerPath=()=>me?'/':'/home';
const albumPath=a=>linkOf(a).slice(location.origin.length),crateSlug=c=>(String(c.key||c.id).startsWith('dig-')?'digital-':'')+slug(c.name);
function hereNow(){const p=hereNow0();if(!PROF)return p;if(PRU[room]&&!/^\/(album|crates|now-playing)\//.test(p))return UB+(room==='crates'?'':'/'+PRU[room]);return UB+(p==='/'?'':p)}
function hereNow0(){const r=$('#recv'),v=document.body.dataset.view;if(r&&r._a&&document.body.classList.contains('rvon'))return albumPath(r._a);if(typeof SHOP==='object'&&SHOP.on)return(SHOP.mode==='shelf'?'/scan':'/store/scan')+(SHOP.cur&&$('#shop')?.classList.contains('res')?'/'+shopKey(SHOP.cur):'');if(v==='now'&&hosting)return'/party/'+hosting.id;if(v==='now'&&(on||rack))return npPath(albumPath(on||rack));if(v==='now'&&!PROF&&!PARTY)return playerPath();if(v==='crate'&&bin?.c)return bin.c.flip&&FY_MODES.includes(fl?.from)?fdPath()||homePath():'/crates/'+crateSlug(bin.c);if(room==='flip'&&subNow()!=='pile'&&!fl?.view)return fdPath()||homePath();if(room==='friends'&&FRTAB==='followers')return'/followers';return'/'+(PR[subNow()==='pile'?'pile':room]||'')}
function routeOut(){rq=0;if(!ONE||PARTY||location.protocol==='file:'||!routed)return;const p=hereNow();{const r=$('#recv'),a=r&&document.body.classList.contains('rvon')&&r._a,v=document.body.dataset.view,t=a?a.title+' by '+a.artist:typeof SHOP==='object'&&SHOP.on?(SHOP.mode==='shelf'?'Scan your records':'Scan records'):v==='now'&&hosting?'Needle Drop':v==='now'&&(on||rack)?(on||rack).title+' by '+(on||rack).artist:v==='crate'&&bin?.c?bin.c.name:p.startsWith('/discover/')&&FD?.l[FD.i]?.a?FD.l[FD.i].a.title+' by '+FD.l[FD.i].a.artist:p==='/'||p==='/home'?'':pageTitle();document.title=t?t+' | Going Gold Vinyl':HOMET}const qs=qsNow(p),k=pageKey(),moved=k!==PK;PK=k;if(routing){if(p!==location.pathname||qs!==location.search)history.replaceState(history.state,'',p+qs);return}
  if(p!==location.pathname||qs!==location.search){try{history.replaceState({...history.state,y:YT},'')}catch{}history.pushState({d:(history.state?.d||0)+1},'',p+qs)}if(moved)scrollTo(0,0)}
// Every tab is its own page (Rob, Dec 19): going to a new one starts at the top, like opening its address. An album, a crate or the turntable on top of a page isn't a new page, so the page keeps its place under it.
// Back and forward return to the spot you left: each address keeps where you were (y) when you moved on.
// YT: where you were when you tapped. Some buttons jump to the top themselves before the address changes, so it's taken at the tap (or once scrolling settles), not after.
// Tabs that sit under one shared top (Following and Followers on Friends, and every tab on someone's profile) are one page, so switching between them keeps your spot (Rob, Dec 19).
let PK='',YT=0,ytT=0;const pageKey=()=>PROF?UB:'/'+subNow();
function placeBack(y,moved){if(y==null&&!moved)return;let want=y||0;const stop=()=>{want=null},go=()=>{if(want!=null&&Math.abs(scrollY-want)>2)scrollTo(0,want)};for(const e of['wheel','touchstart','keydown'])addEventListener(e,stop,{once:true,passive:true});go();setTimeout(go,250);setTimeout(()=>{go();stop()},700)}
// The search's words ride along in the address (/search?q=...), so an artist's results can be shared and Back returns to them.
// A share link's own bits (?r=, ?c=, ?m=) only matter to its link card, so they don't follow you around.
function qsNow(p){const s=new URLSearchParams(location.search);for(const k of['q','r','c','m'])s.delete(k);const v=(p==='/search'||p==='/store')&&$('#q')?.value.trim();if(v)s.set('q',v);const t=s.toString();return t?'?'+t:''}
function routeSoon(){if(!rq)rq=requestAnimationFrame(routeOut)}
// A run opens from its full label name (blue-note-records) or its short one (blue-note, as the sitemap lists it).
function crateAt(k){if(k==='start-here')return()=>oneCrate(startCrate(),cur);for(const c of crates.filter(c=>c.five)){const d=oneLeg(c);if(slug(d.name)===k)return()=>oneCrate(d,cur)}for(const r of RUNS)if(slug(crName(r))===k||slug(r.name)===k)return()=>oneCrate(oneRun(r),cur);for(const t of['scarce','odd']){const d=onePlat(t);if(d.l.length&&slug(d.name)===k)return()=>oneCrate(d,cur)}
  for(const c of crates)if(c.have?.length&&slug(c.name)===k)return()=>{enter('crates');openCrate(c.id);oneView('crate')};for(const d of dgCrates())if('digital-'+slug(d.name)===k)return()=>oneCrate(d,cur);return null}
const albumAt=k=>{try{k=decodeURIComponent(k)}catch{}return all.get(k)||[...all.values()].find(a=>slug(a.artist+' '+a.title)===k||albumPath(a)==='/album/'+k)};
function routeIn(){let p=location.pathname.replace(/\/+$/,'')||'/';if(PROF&&p.toLowerCase().startsWith(UB.toLowerCase()))p=p.slice(UB.length)||'/';const[,a,b,c3]=p.split('/'),r=$('#recv'),hash=decodeURIComponent(location.hash.slice(1));
  // The turntable's own address. It opens on the player, not on the album's page.
  if(a==='now-playing'&&b){if(r&&!r.hidden)recClose();const x=NPSH||albumAt(b);NPSH=null;return npOpen(x||rack)}
  if((a==='album'||a==='a'||PROF&&a==='spin')&&b){const x=albumAt(b);if(x){if(box.open||document.body.dataset.view!=='browse')oneView('browse');return recOpen(x)}}
  else if(!b&&hash&&all.has(hash))return recOpen(all.get(hash));
  // The plain address and /home are Home, for everyone. Discover has its own address.
  if(a==='home'||!a&&!hash&&!PROF&&fl?.view!=='pile'&&!/[?&](tab|start)=/.test(location.search)){if(r&&!r.hidden)recClose();return goHome()}
  if(r&&!r.hidden)recClose();if(document.body.dataset.view==='now')oneView('browse');
  // Scanning has its own addresses: /scan from Library (adds records you own), /store/scan from the Record store (opens each album to decide).
  const sc=a==='scan'?'shelf':a==='store'&&b==='scan'?'store':'';if(typeof SHOP==='object'&&SHOP.on&&SHOP.mode!==sc)shopStop();if(sc){if(box.open)box.close();enter(sc==='shelf'?'crates':'store');oneView('browse');shopRoute(sc,sc==='shelf'?b:c3);return}
  if(a==='crates'&&b){const go=crateAt(b);if(go)return go()}
  if(a==='discover'&&b){const x=albumAt(b);if(x)fdSeed(x)}
  const k=PROF&&(RPU[a]||a==='haul'&&'p-activity')||RP[a];if(!PROF)FRTAB=a==='followers'?'followers':'';if((k==='party'||k==='listen')&&inParty())return seeQueue();if(k==='party'&&/^[A-Z0-9]{6}$/i.test(b||''))return location.replace('/p/'+b.toUpperCase());if(k==='pile'){openPile();if(PNOTE){fl.note=PNOTE;PNOTE='';flipDraw()}return}if(box.open)box.close();enter(k||(PROF?'crates':'flip'));oneView('browse');if((k==='search'||k==='store')){const v=new URLSearchParams(location.search).get('q');if(v){$('#q').value=v.slice(0,120);search(true)}}}
if(ONE&&!PARTY){const wrapR=g=>function(...x){const v=g.apply(this,x);routeSoon();return v};enter=wrapR(enter);oneView=wrapR(oneView);oneCrate=wrapR(oneCrate);recOpen=wrapR(recOpen);recClose=wrapR(recClose);openPile=wrapR(openPile);
  if('scrollRestoration'in history)history.scrollRestoration='manual';for(const e of['pointerdown','keydown'])addEventListener(e,()=>{YT=scrollY},{capture:true,passive:true});addEventListener('scroll',()=>{clearTimeout(ytT);ytT=setTimeout(()=>{YT=scrollY},150)},{passive:true});
  addEventListener('popstate',()=>{routing=true;const was=PK,y=history.state?.y;try{routeIn()}finally{requestAnimationFrame(()=>{routeOut();routing=false;placeBack(y,PK!==was)})}})}
