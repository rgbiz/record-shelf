// Shopping mode: in a real record store, scan the barcode on a sleeve and its album page opens, to play it, read about it and see if it's a Legend or a Grail.
// Own it and Want it work as everywhere else: picks wait in Unsaved, and nothing goes to Discogs until you tap Submit after you've paid.
// The barcode is looked up on Discogs from this browser, signed in, so Own it saves the exact pressing in your hand.
// Android's browser reads barcodes itself. Browsers without a reader of their own (iPhone Safari) load one copied-in open-source file,
// Quagga2 1.14.1 (MIT), from /vendor, only when the camera opens. See vendor/README.md.
// From Library, the same camera adds records you already own: each scan goes straight into Unsaved as Own it, the exact pressing, no album page in between.
const SHOPQ='/vendor/quagga2-1.14.1/quagga.min.js',SHOPK='going-gold.shop',SHOP={mode:'store',wish:false,on:false,stream:null,t:0,read:null,q:false,prev:'',busy:false,last:'',lastAt:0};
const SCANI='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7V4h3M18 4h3v3M21 17v3h-3M6 20H3v-3"/><path d="M7 8v8M10 8v8M12.5 8v8M15 8v8M17 8v8"/></svg>';
const shopMem=()=>{try{return JSON.parse(sessionStorage.getItem(SHOPK))||{list:[]}}catch{return{list:[]}}},shopKeep=m=>{try{sessionStorage.setItem(SHOPK,JSON.stringify(m))}catch{}};
// The card at the top of the Record store.
// One Scan button everywhere (Rob, Dec 19: same buttons in Library, Record store and Search).
// From Library it adds each record you scan as Own it; from the Record store and Search each scan opens the album page to decide.
// From the Wish list (Rob, Dec 20) each scan starts as Want it instead of Own it. It's the Record store's scanner otherwise.
const scanB=mode=>`<button class="sb si scb" data-shop="${mode==='shelf'?'shelf':mode==='wish'?'wish':'go'}" title="${mode==='shelf'?'Scan the barcodes on records you own':mode==='wish'?'Scan a barcode to add the record to your wish list':'Scan a barcode to open the album'}">${SCANI}<b>Scan barcode</b></button>`;
const shelfScanB=()=>scanB('shelf');
// The row of buttons: Snap your shelf and Scan barcode, each its own page that explains itself. Search leaves Snap your shelf out.
const scanRow=(mode,ai=true,lead='',pad='')=>`<div class="qrow scr${pad?' '+pad:''}">${lead}<div class="scrw"><span class="scrl">Add records to your ${mode==='wish'?'wish list':'library'}</span><div class="qbt">${ai?aiPageBtn():''}${scanB(mode)}</div></div></div>`;
const shopCard=()=>scanRow('store',true,'','pad');
// How it works: a phone scanning a sleeve, then the four steps.
// The scan page's steps, shown under the camera until the first scan. The camera is already open, so they start at pointing it.
function shopIntro(full){const sh=SHOP.mode==='shelf',out=!me||TEST==='out';
  return `${full?'<div class="shintro"><h3>How it works</h3>':'<details class="shintro"><summary>How it works</summary>'}${sh?steps([['Point your camera at the barcode.',' It\'s on the back of a record you own. You\'ll hear a beep when it reads.'],['Each scan goes in as Own it.',' It waits in Unsaved, nothing is sent yet.'],['Tap Done, then Submit.',' They all go to your Discogs in one go, the exact pressings you scanned.']],'shst'):steps([['Point your camera at the barcode.',' It\'s on the back of the sleeve. You\'ll hear a beep when it reads.'],['See what you\'ve got.',' The record opens like it does in Home, with any Legend or Grail marks. Tap it for its songs and details. Tap play on the player at the bottom for a 30-second clip.'],['Own it, Want it or Don\'t save.',` Each scan starts as ${SHOP.wish?'Want it':'Own it'}. Switch it, or pick Don't save to leave it out. Kept ones wait in Unsaved, nothing is sent yet.`],['Tap Done, then Submit.',' They all go to your Discogs in one go, the exact pressings you scanned.']],'shst')}
    <p class="shsmall">Got a stack or a whole shelf? <button type="button" class="lk" data-shop="photo">Snap your shelf instead</button>. Barcode won't read? Type the number under it. Bought one online? Paste its link into Search.${out?' No account needed to scan: what you mark waits on this device until you sign in with Discogs (it\'s free) and tap Submit.':''}</p>${full?'</div>':'</details>'}`}
// The camera screen. It sits under the album page, so closing an album brings you back to scanning.
function shopUI(){let s=$('#shop');if(s)return s;s=document.createElement('div');s.id='shop';s.hidden=true;s.setAttribute('role','dialog');s.setAttribute('aria-label','Shopping mode');
  s.innerHTML=`<div class="shtop"><span class="shtl">${SCANI}<b></b></span><button class="shqq" data-shop="how" aria-label="How it works" title="How it works">${ICO.info}</button><button class="btn" data-shop="done">Done</button></div>
    <div class="shfirst"></div>
    <div class="shres" aria-live="polite"></div>
    <div class="shcam"><video playsinline muted autoplay></video><i class="shbox"></i><i class="shlaser"></i></div>
    <p class="shsay" aria-live="polite"></p>
    <form class="shtype"><input inputmode="numeric" autocomplete="off" enterkeyhint="search" placeholder="Or type the number under the barcode" aria-label="Barcode number"><button class="btn o">Look up</button></form>
    <div class="shlist"></div>`;
  document.body.append(s);
  s.querySelector('.shtype').addEventListener('submit',e=>{e.preventDefault();const i=e.target.querySelector('input'),c=i.value.replace(/\D/g,'');if(c.length<8)return shopSay('A record barcode has 12 or 13 digits. Check the number and try again.',1);i.blur();SHOP.last='';shopGot(c,1)});
  return s}
document.addEventListener('click',e=>{const b=e.target.closest('[data-shop]');if(!b)return;const k=b.dataset.shop;if(k==='go'||k==='wish'){SHOP.wish=k==='wish';return shopGo('store')}if(k==='shelf'){SHOP.wish=false;return shopGo('shelf')}if(k==='photo'){shopStop();enter('unbox');oneView('browse');return}if(k==='done')return shopDone();if(k==='how'){const s=$('#shop');if(s.classList.contains('first')){shopSaw();s.classList.remove('first');return shopCam()}clearTimeout(SHOP.t);SHOP.stream?.getTracks().forEach(t=>t.stop());SHOP.stream=null;s.classList.add('first');s.querySelector('.shfirst').innerHTML=shopIntro(1)+shopGoBtns(shopSeen()?'Back to scanning':'Start scanning');return}if(k==='start'){shopSaw();$('#shop').classList.remove('first');return shopCam()}
  if(k.startsWith('open:')){const x=shopMem().list[+k.slice(5)];if(!x)return;const a=all.get(x.id);if(a)return shopShow(a);albumFrom(x).then(b=>shopShow(b))}});
const shopSay=(t,warn)=>{const p=$('#shop .shsay');if(!p)return;p.textContent=t;p.classList.toggle('warn',!!warn)};
// Signed out and the free lookup didn't know it: signing in with Discogs finds it, or they can type the name.
const shopSayIn=t=>{const p=$('#shop .shsay');if(!p)return;p.classList.add('warn');p.innerHTML=`${esc(t)} <a class="lk" href="${esc(signin(shopHere()))}">Sign in with Discogs</a> to look it up, or type the album name into Search.`};
// How it works shows first, before the camera opens: once a visit when signed out, once ever when signed in (Rob, Dec 19). After that the steps sit under the camera.
// Signed out: Discogs sign-in first, for the exact pressing as you scan (Rob, Dec 19). Skipping it scans with the free lookup, and the exact pressing is matched at Submit.
const shopHere=()=>SHOP.mode==='shelf'?'/scan':'/store/scan';
const shopGoBtns=go=>me&&TEST!=='out'?`<button class="btn shstart" data-shop="start">${go}</button>`:`<div class="shopts"><div class="shopt"><a class="btn shstart" href="${esc(signin(shopHere()))}">Sign in with Discogs</a><small>Get the exact pressing as you scan.</small></div><div class="shopt"><button type="button" class="btn shalt" data-shop="start">Scan as a guest</button><small>We'll match the exact pressing when you sign in to submit.</small></div></div>`;
const SHOPHK='going-gold.scanhow',shopSeen=()=>me&&TEST!=='out'?!!SAFE.get(SHOPHK):!!sessionStorage.getItem(SHOPHK),shopSaw=()=>{try{sessionStorage.setItem(SHOPHK,'1')}catch{}if(me&&TEST!=='out')SAFE.set(SHOPHK,1)};
function shopGo(mode,key){SHOP.mode=mode;setTimeout(()=>typeof routeSoon==='function'&&routeSoon());const s=shopUI();s.querySelector('.shtl b').textContent=mode==='shelf'?'Scan your records':'Scan records';s.setAttribute('aria-label',mode==='shelf'?'Scan your records':'Scan records');s.hidden=false;document.body.classList.add('shopon');SHOP.on=true;SHOP.cur=null;s.classList.remove('res');requestAnimationFrame(shopBottom);if(typeof svDotUI==='function')svDotUI();shopDraw();shopSay(mode==='shelf'?'Point your camera at the barcode on a record you own.':SHOP.wish?'Point your camera at the barcode on a record you want.':'Point your camera at the barcode on the back of a sleeve.');if(key){s.classList.remove('first');shopAt(key).then(ok=>{if(!ok&&SHOP.on)shopGo(mode)});return}const first=!shopSeen();s.classList.toggle('first',first);if(first){s.querySelector('.shfirst').innerHTML=shopIntro(1)+shopGoBtns('Start scanning');return}shopCam()}
function shopStop(){SHOP.on=false;SHOP.wish=false;shopHush();SHOP.cur=null;setTimeout(()=>{oneMini();shopBottom()});$('#shop')?.classList.remove('res');setTimeout(()=>typeof routeSoon==='function'&&routeSoon());clearTimeout(SHOP.t);SHOP.stream?.getTracks().forEach(t=>t.stop());SHOP.stream=null;const s=$('#shop');if(s){s.hidden=true;s.querySelector('video').srcObject=null}document.body.classList.remove('shopon')}
// Done: the camera goes off. Anything you marked is waiting in Unsaved, so that's where you land.
function shopDone(){shopStop();if(shopWaiting())openPile()}
const shopWaiting=()=>flipMem().pile.filter(p=>!SUB.ids.has(p.id)).length;
// This visit's scans, newest first, each with what you marked. Tap one to see it again.
function shopDraw(){const s=$('#shop');if(!s)return;const l=shopMem().list,n=shopWaiting(),st=x=>{const a=all.get(x.id),k=a&&youOwn(a)?'have':flipMem().pile.find(p=>p.id===x.id)?.kind;return k==='have'?'<em class="own">Own it</em>':k==='want'?'<em class="want">Want it</em>':'<em>Not saved</em>'};
  s.querySelector('.shlist').innerHTML=l.length?`<h3>${SHOP.mode==='shelf'?'Scanned':'This visit'}</h3><div class="shrow">${l.map((x,i)=>`<button data-shop="open:${i}">${x.cover?`<img src="${esc(x.cover)}" alt="" loading="lazy">`:'<span class="shnc"></span>'}<span class="shrt"><b>${esc(x.title)}</b><small>${esc(x.artist)}</small>${st(x)}</span></button>`).join('')}</div>${n?`<p class="shn">${n} waiting in Unsaved. ${SHOP.mode==='shelf'?'Tap Done, then Submit.':'Tap Done when you\'re ready, then Submit.'}</p>`:''}`:''}
async function shopCam(){if($('#shop')?.classList.contains('first'))return;const v=$('#shop video');if(!navigator.mediaDevices?.getUserMedia)return shopSay('This browser can\'t use the camera here. Type the number under the barcode instead.',1);
  try{SHOP.stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}}})}
  catch(e){$('#shop').classList.add('nocam');return shopSay(e.name==='NotAllowedError'?'The camera is blocked for this site. Allow it in your browser settings, or type the number under the barcode.':'No camera found. Type the number under the barcode instead.',1)}
  if(!SHOP.on){SHOP.stream.getTracks().forEach(t=>t.stop());SHOP.stream=null;return}$('#shop').classList.remove('nocam');v.srcObject=SHOP.stream;await v.play().catch(()=>{});shopLoop()}
// The reader: the browser's own where it has one, otherwise Quagga2, loaded once.
const shopLoad=src=>new Promise((ok,no)=>{if(window.Quagga)return ok();const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>no(Error('reader'));document.head.append(s)});
async function shopReader(){if(SHOP.read)return SHOP.read;
  if('BarcodeDetector'in window)try{const f=await BarcodeDetector.getSupportedFormats(),want=['ean_13','upc_a','ean_8','upc_e'].filter(x=>f.includes(x));if(want.length){const d=new BarcodeDetector({formats:want});return SHOP.read=async v=>(await d.detect(v))[0]?.rawValue||''}}catch{}
  await shopLoad(SHOPQ);SHOP.q=true;const cv=document.createElement('canvas');
  // Every other frame reads only the yellow box, cut out and enlarged (best when the barcode is lined up, and glare elsewhere doesn't matter);
  // the frames between search the whole picture for a barcode at any angle. Records use 12 or 13 digit barcodes, so the short kinds are left out here:
  // they misread pieces of a long barcode.
  let n=0;const q=(src,locate,size)=>new Promise(ok=>{try{Quagga.decodeSingle({src,numOfWorkers:0,locate,inputStream:{size},locator:{patchSize:'medium',halfSample:true},decoder:{readers:['ean_reader','upc_reader']}},r=>ok(r?.codeResult?.code||''))}catch{ok('')}});
  return SHOP.read=async v=>{const W=v.videoWidth||0,H=v.videoHeight||0;if(!W)return'';const x=cv.getContext('2d');
    if(n++%2===0){const sx=W*.08,sy=H*.28,sw=W*.84,sh=H*.44,w=1000,h=Math.round(w*sh/sw);cv.width=w;cv.height=h;x.drawImage(v,sx,sy,sw,sh,0,0,w,h);return q(cv.toDataURL('image/jpeg',.9),false,w)}
    const w=Math.min(960,W),h=Math.round(w*H/W);cv.width=w;cv.height=h;x.drawImage(v,0,0,w,h);return q(cv.toDataURL('image/jpeg',.85),true,w)}}
// A barcode's last digit checks the others, so a misread is thrown away instead of looked up.
const gtinOK=c=>{if(!/^(\d{8}|\d{12}|\d{13}|\d{14})$/.test(c))return false;const d=[...c].map(Number),k=d.pop();let s=0;d.reverse().forEach((x,i)=>s+=x*(i%2?1:3));return(10-s%10)%10===k};
function shopLoop(){clearTimeout(SHOP.t);if(!SHOP.on)return;SHOP.t=setTimeout(async()=>{const v=$('#shop video');if(SHOP.busy||$('#shop')?.classList.contains('res')||document.body.classList.contains('rvon')||document.hidden||!v||v.readyState<2)return shopLoop();
  let c='';try{c=String(await(await shopReader())(v)||'').replace(/\D/g,'')}catch(e){console.warn(e);if(e.message==='reader')return shopSay('The barcode reader didn\'t load. Type the number under the barcode instead.',1)}
  // Quagga reads a frame at a time, so it has to see the same number twice in a row. The browser's own reader is sure the first time.
  if(gtinOK(c)){if(!SHOP.q||c===SHOP.prev){SHOP.prev='';return shopGot(c)}SHOP.prev=c;SHOP.prevAt=Date.now()}else if(Date.now()-(SHOP.prevAt||0)>1500)SHOP.prev='';shopLoop()},SHOP.q?200:220)}
function shopBeep(){try{navigator.vibrate?.(60)}catch{}try{const x=SHOP.ac||=new(window.AudioContext||window.webkitAudioContext)(),o=x.createOscillator(),g=x.createGain();o.frequency.value=1250;g.gain.setValueAtTime(.12,x.currentTime);g.gain.exponentialRampToValueAtTime(.001,x.currentTime+.12);o.connect(g).connect(x.destination);o.start();o.stop(x.currentTime+.13)}catch{}}
// Discogs keeps a record's barcode as printed. A UPC can read with an extra 0 in front (as EAN-13), or without it, so both are tried.
// Signed in, this browser asks Discogs itself. Signed out, it asks MusicBrainz (free, no key, one ask a second per person), because Discogs
// turns away our server: Cloudflare's addresses are shared with lots of other sites (Rob, Dec 19). The barcode rides along, so the exact
// Discogs pressing is found from it at Submit, once they've signed in. Our server is only a last try.
// One barcode can cover several pressings: a US copy and the Japanese one with its obi often share it (Rob's Midnights, Dec 19).
// Pick the vinyl copy from your own country first, then a big Western release, and a copy named in another script last.
const BCREG=(navigator.language||'').split('-')[1]?.toUpperCase()||'US',bcScore=r=>{const c=r.country||'',t=String(r.title||'');return((r.format||[]).some(f=>/vinyl|\blp\b/i.test(f))?100:0)+(c===BCREG||c==='UK'&&BCREG==='GB'?20:0)+(/^(US|UK|Europe|Worldwide|UK & Europe|USA & Europe|Canada)$/.test(c)?10:0)-(c==='Japan'&&BCREG!=='JP'?20:0)-(/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\u0400-\u04ff]/.test(t)?30:0)};
const bcPick=l=>l.map((r,i)=>[r,bcScore(r)-i*.01]).sort((a,b)=>b[1]-a[1])[0]?.[0];
const bcTries=c=>[c,...c.length===13&&c[0]==='0'?[c.slice(1)]:c.length===12?['0'+c]:[]];
const mbAsk=async c=>{let r;try{r=await fetch('https://musicbrainz.org/ws/2/release?fmt=json&limit=10&query='+encodeURIComponent('barcode:'+c),{headers:{Accept:'application/json'}})}catch{throw oops('net')}if(r.status===503)throw oops('busy');if(!r.ok)throw oops('discogs');const d=await r.json().catch(()=>({}));
  return(d.releases||[]).filter(x=>x.title&&x['artist-credit']?.length).map(x=>({mb:1,title:x['artist-credit'].map(a=>(a.name||a.artist?.name||'')+(a.joinphrase||'')).join('').trim()+' - '+x.title,year:(x.date||'').slice(0,4),country:x.country||'',label:(x['label-info']||[]).map(l=>l.label?.name).filter(Boolean).slice(0,1),format:(x.media||[]).map(m=>m.format||'').filter(Boolean),cover_image:''}))};
const shopAsk=async c=>{if(me&&!TEST)return(await ds('barcode',{code:c})).results||[];let mb=[],err=null;try{for(const t of bcTries(c)){mb=await mbAsk(t);if(mb.length)break}}catch(e){err=e}if(mb.length)return mb;
  let r;try{r=await fetch('/api/barcode?code='+c)}catch{throw err||oops('net')}const d=await r.json().catch(()=>({}));if(!r.ok){if(err)throw err;return[]}return d.results||[]};
async function shopLook(code){if(TEST){try{return await shopLook1(code)}catch(e){return{...SHOPDEMO,demo:String(e.why||e.message||'no answer')}}}return shopLook1(code)}
async function shopLook1(code){const tries=me&&!TEST?bcTries(code):[code];
  for(const c of tries){const l=await shopAsk(c);if(!l.length)continue;const r=bcPick(l);
    return{...dgSplit(r.title),year:r.year||'',cover:/spacer\.gif/.test(r.cover_image||'')?'':r.cover_image||'',rel:r.mb?0:r.id,master:r.mb?0:r.master_id||0,pname:r.mb?'':[r.year,r.country,r.label?.[0]].filter(Boolean).join(' · '),ubc:code,mb:r.mb||0}}return null}
// Test modes on the preview look barcodes up for real through our server. Only if Discogs can't be reached does every barcode become this record, so the screens can still be checked.
const SHOPDEMO={artist:'Refused',title:'The Shape Of Punk To Come',year:'1998',cover:'',rel:0,master:0,pname:''};
async function shopGot(code,typed){if(!typed&&code===SHOP.last&&Date.now()-SHOP.lastAt<15000){SHOP.lastAt=Date.now();return shopLoop()}
  SHOP.busy=true;if(!typed)shopBeep();shopSay(`Looking up ${code} on Discogs…`);
  try{const r=await shopLook(code);if(!r)return me&&!TEST?shopSay(`Discogs doesn't know barcode ${code}. Type the album name into Search instead.`,1):shopSayIn(`Couldn't find barcode ${code}.`);
    const a=await albumFrom(r);a.ustore=SHOP.mode;SHOP.last=code;SHOP.lastAt=Date.now();const m=shopMem();m.list=[{id:a.id,code,artist:a.artist,title:a.title,cover:a.cover||r.cover||'',rel:r.rel,master:r.master,pname:r.pname},...m.list.filter(x=>x.id!==a.id)].slice(0,40);shopKeep(m);
    const i=$('#shop .shtype input');if(i)i.value='';
    // Every scan goes into Unsaved as Own it (Rob, Dec 19), and a card over the camera says so: switch to Want, play it, see it, scan the next or review.
    const demo=r.demo?`Read ${code}. Discogs couldn't be reached (${r.demo}), so this is a sample album. `:'';const had=youOwn(a)?'own':inPile(a);if(!had)pileTog(a,SHOP.wish&&SHOP.mode==='store'?'want':'have');shopDraw();shopShow(a,demo,had)}
  catch(e){shopSay(e.code==='login'?'Your Discogs sign-in ran out. Sign in again, or sign out to keep scanning.':e.code==='busy'?'Discogs is busy. Wait a few seconds, then scan again.':'Couldn\'t reach Discogs. Check your signal and scan again.',1)}
  finally{SHOP.busy=false;shopLoop()}}
// Back from an album page: show what was marked on it.
new MutationObserver(()=>{if(SHOP.on&&!document.body.classList.contains('rvon'))shopDraw()}).observe(document.body,{attributes:true,attributeFilter:['class']});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&SHOP.on){SHOP.stream?.getTracks().forEach(t=>t.stop());SHOP.stream=null}else if(SHOP.on&&!SHOP.stream)shopCam()});

// Signing in from How it works: they've read it, so the scanner opens straight away when Discogs sends them back.
document.addEventListener('click',e=>{if(e.target.closest?.('.shopt a[href^="/auth/start"]')){try{sessionStorage.setItem(SHOPHK,'1')}catch{}SAFE.set(SHOPHK,1)}},true);

// The card after a scan: what it is, Own or Want (Own to start), and where to go next. Nothing goes to Discogs until Submit in Unsaved.
// After each scan (Rob, Dec 19): the record shows the way Home's feed shows one, on its own page (/store/scan/<artist-album>, /scan/<...> from Library).
// Big cover over its own blurred colours, title, artist, its marks (Legend, Grail, must-have), and the choices down the side:
// Want it, Own it (picked already) and Don't save. Tapping the cover or the title opens the album page, songs and all; closing it comes back here.
// Double-tapping the cover wants it, as in Home. The 30-second clip plays from the mini player. Don't save isn't a dislike: you scanned it, so it caught your eye.
const shopKey=a=>slug(a.artist+' '+a.title);
function shopShow(a,demo='',had=''){const s=$('#shop');if(!s)return;if(SHOP.cur!==a)shopHush();SHOP.cur=a;s.classList.add('res');s.classList.remove('first');const k=youOwn(a)?'own':inPile(a),n=shopWaiting();
  // The clip waits in the mini player, paused: a record store is no place for sound that starts by itself.
  clipFind(a).then(u=>{if(SHOP.cur!==a||!SHOP.on)return;const au=clipAudio();if(u&&au.src!==u){au.pause();au.src=u}shopCred();oneMini()});
  const note=k==='own'?'Already on your shelf.':!k?'Not saved.':had==='have'?'Already waiting in Unsaved.':`In Unsaved as ${k==='want'?'Want it':'Own it'}. Nothing goes to Discogs until you Submit.`;
  const tip=!sessionStorage.getItem('going-gold.scantip');
  s.querySelector('.shres').innerHTML=`<div class="fd shfd"><section class="fds" data-cov="${esc(a.cover||'')}"><div class="fdbg"${a.cover?` style="background-image:url(${esc(JSON.stringify(a.cover))})"`:''}></div>
    <div class="fdin"><div class="fdart" data-shop="art" role="button" aria-label="Open the album page">${cover(a,'wrap')}<span class="fdburst" aria-hidden="true">${ICO.want}</span><button type="button" class="shinfo" data-shop="view" aria-label="Album details" title="Album details">${ICO.info}</button></div>
    <div class="fdmeta"><h3><button class="lk" data-shop="view">${esc(a.title)}</button></h3><p>${esc(a.artist)}${a.year?' · '+esc(a.year):''}</p>${badges(a)}<p class="fdwhy">${esc(demo)}${note}</p><a class="fdam shcred" target="_blank" rel="noopener" hidden>Preview from Apple Music ↗</a></div></div>
    ${k==='own'?'':`<div class="fdr"><button class="fdb wt" data-shop="mark:want" aria-pressed="${k==='want'}">${ICO.want}<span>Want it</span></button><button class="fdb own" data-shop="mark:have" aria-pressed="${k==='have'}">${ICO.have}<span>Own it</span></button><button class="fdb no" data-shop="skip" aria-pressed="${!k}">${ICO.pass}<span>Don't save</span></button></div>`}</section></div>
    <div class="shacts">${tip?'<p class="shtip">Tap ▶ on the player below to hear a 30-second preview. <span aria-hidden="true">↓</span></p>':''}<button class="btn shnext" data-shop="next">Next scan</button>${n?`<button class="btn o shrev" data-shop="review">View saved records</button>`:''}</div>`;
  shopCred();oneMini();shopBottom();routeSoon();if(typeof svDotUI==='function')svDotUI()}
function shopHush(){CLIP.au?.pause()}
// The Apple Music credit under the record once its clip has played.
function shopCred(){const a=SHOP.cur,c=$('#shop .shcred');if(!a||!c)return;const pl=CLIP.au&&!CLIP.au.paused&&CLIP.au.src===a.prev;if(pl){c.dataset.on='1';try{sessionStorage.setItem('going-gold.scantip','1')}catch{}$('#shop .shtip')?.remove()}
  if(a.prevAt)c.href=a.prevAt;c.hidden=!(a.prevAt&&c.dataset.on)}
// The scan page is a clip host: while it shows, the mini player runs its record's preview, and tapping the bar opens the album page, as in Home.
clipHost({scan:1,live:()=>!!SHOP.on&&!!$('#shop')?.classList.contains('res'),rec:()=>SHOP.cur,open:a=>recOpen(a),play:()=>{const au=clipAudio();au.muted=false;au.play().catch(()=>{})},resize:()=>requestAnimationFrame(shopBottom)});
for(const ev of['play','pause'])clipAudio().addEventListener(ev,()=>shopCred());
// Playing the album in the real player (Spotify, from its album page) stops the clip. As in Home, the mini player keeps showing the scanned record: play runs its clip, a tap opens its album page, never the turntable.
{const f=load;load=function(...x){if(SHOP.on)shopHush();return f.apply(this,x)}}
// Play the full album from a scanned record's page: the turntable opens, so the scanner closes (what you marked stays in Unsaved).
{const f=spinIt;spinIt=function(a){if(SHOP.on)shopStop();return f(a)}}
// One tap on the cover opens the album page; two taps want it (Home's gesture).
function shopArt(){const a=SHOP.cur;if(!a)return;if(SHOP.tap&&Date.now()-SHOP.tap<300){clearTimeout(SHOP.tapT);SHOP.tap=0;if(inPile(a)!=='want')pileTog(a,'want');shopDraw();shopShow(a);const b=$('#shop .fdburst');b?.classList.remove('on');void b?.offsetWidth;b?.classList.add('on');return}
  SHOP.tap=Date.now();SHOP.tapT=setTimeout(()=>{SHOP.tap=0;recOpen(a)},300)}
// Keeps the pinned buttons above whatever sits at the bottom of the screen: the tab bar, the mini player.
function shopBottom(){const s=$('#shop');if(!s||s.hidden)return;const h=[...document.querySelectorAll('nav[aria-label="Browse"],#mini[data-on]')].map(e=>e.getBoundingClientRect()).filter(r=>r.height&&r.top>innerHeight/2).reduce((m,r)=>Math.max(m,innerHeight-r.top),0);s.style.setProperty('--shb',h+'px');const f=s.querySelector('.shfd');if(f)requestAnimationFrame(()=>f.style.setProperty('--h',f.clientHeight+'px'))}
addEventListener('resize',()=>shopBottom());
// The scan page for an address or an Unsaved record: from Unsaved, this visit's scans, or any album the site knows.
async function shopAt(k){for(const p of flipMem().pile)piled(p);let a=albumAt(k);if(!a){const x=shopMem().list.find(x=>slug(x.artist+' '+x.title)===k);if(x)a=all.get(x.id)||await albumFrom(x).catch(()=>null)}if(!a||!SHOP.on)return false;a.ustore??=SHOP.mode;if(!a.uname){const p=flipMem().pile.find(p=>p.id===a.id),x=shopMem().list.find(x=>x.id===a.id);const n=p?.pname||x?.pname;if(n)a.uname=n}shopShow(a);return true}
// Opening an Unsaved record (Rob, Dec 19): its scan page, with the camera off until you tap Scan another.
function shopOpen(a){if(!SHOP.on||SHOP.mode!=='store')shopGo('store',shopKey(a));shopShow(a)}
function shopRes(k){const a=SHOP.cur,s=$('#shop');if(!a||!s)return;
  if(k==='mark:have'||k==='mark:want'){const want=k.slice(5);if(inPile(a)!==want)pileTog(a,want);shopDraw();return shopShow(a)}
  // Don't save is a light yes for Home's taste (Rob, Dec 19): you scanned it, so it caught your eye. Never the hard no of Home's Not for me.
  if(k==='skip'){const h=inPile(a);if(h)pileTog(a,h);if(typeof fyLike==='function')fyLike(a,'scan');shopDraw();return shopShow(a)}
  if(k==='art')return shopArt();
  if(k==='view')return recOpen(a);
  if(k==='review'){shopHush();return shopDone()}
  if(k==='next'){shopHush();s.classList.remove('res');SHOP.cur=null;oneMini();routeSoon();shopSay('Point your camera at the next barcode.');if(SHOP.stream)return shopLoop();if(!shopSeen()){s.classList.add('first');s.querySelector('.shfirst').innerHTML=shopIntro(1)+shopGoBtns('Start scanning');return}return shopCam()}}
// Back from a scan page (the browser's Back, or the address without an album) returns to the camera.
function shopRoute(mode,k){if(!SHOP.on||SHOP.mode!==mode)return shopGo(mode,k);if(k){if(!SHOP.cur||shopKey(SHOP.cur)!==k)shopAt(k);return}if($('#shop')?.classList.contains('res'))shopRes('next')}
document.addEventListener('click',e=>{const b=e.target.closest?.('#shop .shres [data-shop]');if(!b)return;e.stopImmediatePropagation();shopRes(b.dataset.shop)},true);
// Leaving by the tabs, side menu or top bar closes the scanner too, same as Done.
document.addEventListener('click',e=>{if(!SHOP.on||e.target.closest?.('#shop,.railb'))return;if(e.target.closest?.('nav button,nav a,.top button,.top a,#onav button'))shopStop()},true);

// The record icon at the top of the scan page is the same one as in the top bar (save-dot.js): it counts what waits in Unsaved, this scan included.
// Tapping it while records wait closes the scanner and opens Unsaved.
document.addEventListener('click',e=>{const d=e.target.closest?.('#shop [data-svdot]');if(d&&d.dataset.k==='wait')shopStop()},true);
