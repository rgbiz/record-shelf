// Shopping mode: in a real record store, scan the barcode on a sleeve and its album page opens, to play it, read about it and see if it's a Legend or a Grail.
// Own it and Want it work as everywhere else: picks wait in Unsaved, and nothing goes to Discogs until you tap Submit after you've paid.
// The barcode is looked up on Discogs from this browser, signed in, so Own it saves the exact pressing in your hand.
// Android's browser reads barcodes itself. Browsers without a reader of their own (iPhone Safari) load one copied-in open-source file,
// Quagga2 1.14.1 (MIT), from /vendor, only when the camera opens. See vendor/README.md.
// From Library, the same camera adds records you already own: each scan goes straight into Unsaved as Own it, the exact pressing, no album page in between.
const SHOPQ='/vendor/quagga2-1.14.1/quagga.min.js',SHOPK='going-gold.shop',SHOP={mode:'store',on:false,stream:null,t:0,read:null,q:false,prev:'',busy:false,last:'',lastAt:0};
const SCANI='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7V4h3M18 4h3v3M21 17v3h-3M6 20H3v-3"/><path d="M7 8v8M10 8v8M12.5 8v8M15 8v8M17 8v8"/></svg>';
const shopMem=()=>{try{return JSON.parse(sessionStorage.getItem(SHOPK))||{list:[]}}catch{return{list:[]}}},shopKeep=m=>{try{sessionStorage.setItem(SHOPK,JSON.stringify(m))}catch{}};
// The card at the top of the Record store.
// One Scan button everywhere (Rob, Dec 19: same buttons in Library, Record store and Search).
// From Library it adds each record you scan as Own it; from the Record store and Search each scan opens the album page to decide.
const scanB=mode=>`<button class="sb si scb" data-shop="${mode==='shelf'?'shelf':'go'}" title="${mode==='shelf'?'Scan the barcodes on records you own':'Scan a barcode to open the album'}">${SCANI}<b>Scan barcode</b></button>`;
const shelfScanB=()=>scanB('shelf');
// The row of buttons: Snap your shelf and Scan barcode, each its own page that explains itself. Search leaves Snap your shelf out.
const scanRow=(mode,ai=true,lead='',pad='')=>`<div class="qrow scr${pad?' '+pad:''}">${lead}<div class="scrw"><span class="scrl">Add records to your library</span><div class="qbt">${ai?aiPageBtn():''}${scanB(mode)}</div></div></div>`;
const shopCard=()=>scanRow('store',true,'','pad');
// How it works: a phone scanning a sleeve, then the four steps.
// The scan page's steps, shown under the camera until the first scan. The camera is already open, so they start at pointing it.
function shopIntro(full){const sh=SHOP.mode==='shelf',out=!me||TEST==='out';
  return `${full?'<div class="shintro"><h3>How it works</h3>':'<details class="shintro"><summary>How it works</summary>'}${sh?steps([['Point your camera at the barcode.',' It\'s on the back of a record you own. You\'ll hear a beep when it reads.'],['Each scan goes in as Own it.',' It waits in Unsaved, nothing is sent yet.'],['Tap Done, then Submit.',' They all go to your Discogs in one go, the exact pressings you scanned.']],'shst'):steps([['Point your camera at the barcode.',' It\'s on the back of the sleeve. You\'ll hear a beep when it reads.'],['See what you\'ve got.',' The album opens: play it, read about it, see if it\'s a Legend or a Grail.'],['Own it or Want it.',' Tap Own it on the ones you\'re buying or just bought. They wait in Unsaved, nothing is sent yet.'],['Tap Done, then Submit.',' They all go to your Discogs in one go, the exact pressings you scanned.']],'shst')}
    <p class="shsmall">Got a stack or a whole shelf? <button type="button" class="lk" data-shop="photo">Snap your shelf instead</button>. Barcode won't read? Type the number under it. Bought one online? Paste its link into Search.${out?' No account needed to scan: what you mark waits on this device until you sign in with Discogs (it\'s free) and tap Submit.':''}</p>${full?'</div>':'</details>'}`}
// The camera screen. It sits under the album page, so closing an album brings you back to scanning.
function shopUI(){let s=$('#shop');if(s)return s;s=document.createElement('div');s.id='shop';s.hidden=true;s.setAttribute('role','dialog');s.setAttribute('aria-label','Shopping mode');
  s.innerHTML=`<div class="shtop"><span class="shtl">${SCANI}<b></b></span><button class="shqq" data-shop="how" aria-label="How it works" title="How it works">${ICO.info}</button><button class="btn" data-shop="done">Done</button></div>
    <div class="shfirst"></div>
    <div class="shcam"><video playsinline muted autoplay></video><i class="shbox"></i><i class="shlaser"></i></div>
    <p class="shsay" aria-live="polite"></p>
    <form class="shtype"><input inputmode="numeric" autocomplete="off" enterkeyhint="search" placeholder="Or type the number under the barcode" aria-label="Barcode number"><button class="btn o">Look up</button></form>
    <div class="shlist"></div>`;
  document.body.append(s);
  s.querySelector('.shtype').addEventListener('submit',e=>{e.preventDefault();const i=e.target.querySelector('input'),c=i.value.replace(/\D/g,'');if(c.length<8)return shopSay('A record barcode has 12 or 13 digits. Check the number and try again.',1);i.blur();SHOP.last='';shopGot(c,1)});
  return s}
document.addEventListener('click',e=>{const b=e.target.closest('[data-shop]');if(!b)return;const k=b.dataset.shop;if(k==='go')return shopGo('store');if(k==='shelf')return shopGo('shelf');if(k==='photo'){shopStop();enter('unbox');oneView('browse');return}if(k==='done')return shopDone();if(k==='how'){const s=$('#shop');if(s.classList.contains('first')){shopSaw();s.classList.remove('first');return shopCam()}clearTimeout(SHOP.t);SHOP.stream?.getTracks().forEach(t=>t.stop());SHOP.stream=null;s.classList.add('first');s.querySelector('.shfirst').innerHTML=shopIntro(1)+'<button class="btn shstart" data-shop="start">'+(shopSeen()?'Back to scanning':'Start scanning')+'</button>';return}if(k==='start'){shopSaw();$('#shop').classList.remove('first');return shopCam()}
  if(k.startsWith('open:')){const x=shopMem().list[+k.slice(5)];if(!x)return;const a=all.get(x.id);if(a)return recOpen(a);albumFrom(x).then(recOpen)}});
const shopSay=(t,warn)=>{const p=$('#shop .shsay');if(!p)return;p.textContent=t;p.classList.toggle('warn',!!warn)};
// How it works shows first, before the camera opens: once a visit when signed out, once ever when signed in (Rob, Dec 19). After that the steps sit under the camera.
const SHOPHK='going-gold.scanhow',shopSeen=()=>me&&TEST!=='out'?!!SAFE.get(SHOPHK):!!sessionStorage.getItem(SHOPHK),shopSaw=()=>{try{sessionStorage.setItem(SHOPHK,'1')}catch{}if(me&&TEST!=='out')SAFE.set(SHOPHK,1)};
function shopGo(mode){SHOP.mode=mode;setTimeout(()=>typeof routeSoon==='function'&&routeSoon());const s=shopUI();s.querySelector('.shtl b').textContent=mode==='shelf'?'Scan your records':'Scan records';s.setAttribute('aria-label',mode==='shelf'?'Scan your records':'Scan records');s.hidden=false;document.body.classList.add('shopon');SHOP.on=true;shopDraw();shopSay(mode==='shelf'?'Point your camera at the barcode on a record you own.':'Point your camera at the barcode on the back of a sleeve.');const first=!shopSeen();s.classList.toggle('first',first);if(first){s.querySelector('.shfirst').innerHTML=shopIntro(1)+'<button class="btn shstart" data-shop="start">Start scanning</button>';return}shopCam()}
function shopStop(){SHOP.on=false;setTimeout(()=>typeof routeSoon==='function'&&routeSoon());clearTimeout(SHOP.t);SHOP.stream?.getTracks().forEach(t=>t.stop());SHOP.stream=null;const s=$('#shop');if(s){s.hidden=true;s.querySelector('video').srcObject=null}document.body.classList.remove('shopon')}
// Done: the camera goes off. Anything you marked is waiting in Unsaved, so that's where you land.
function shopDone(){shopStop();if(shopWaiting())openPile()}
const shopWaiting=()=>flipMem().pile.filter(p=>!SUB.ids.has(p.id)).length;
// This visit's scans, newest first, each with what you marked. Tap one to see it again.
function shopDraw(){const s=$('#shop');if(!s)return;const l=shopMem().list,n=shopWaiting(),st=x=>{const a=all.get(x.id),k=a&&youOwn(a)?'have':flipMem().pile.find(p=>p.id===x.id)?.kind;return k==='have'?'<em class="own">Own it</em>':k==='want'?'<em class="want">Want it</em>':'<em>Looked</em>'};
  s.querySelector('.shlist').innerHTML=l.length?`<h3>${SHOP.mode==='shelf'?'Scanned':'This visit'}</h3><div class="shrow">${l.map((x,i)=>`<button data-shop="open:${i}">${x.cover?`<img src="${esc(x.cover)}" alt="" loading="lazy">`:'<span class="shnc"></span>'}<b>${esc(x.title)}</b><small>${esc(x.artist)}</small>${st(x)}</button>`).join('')}</div>${n?`<p class="shn">${n} waiting in Unsaved. ${SHOP.mode==='shelf'?'Tap Done, then Submit.':'Tap Done when you\'re ready, then Submit.'}</p>`:''}`:''}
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
function shopLoop(){clearTimeout(SHOP.t);if(!SHOP.on)return;SHOP.t=setTimeout(async()=>{const v=$('#shop video');if(SHOP.busy||document.body.classList.contains('rvon')||document.hidden||!v||v.readyState<2)return shopLoop();
  let c='';try{c=String(await(await shopReader())(v)||'').replace(/\D/g,'')}catch(e){console.warn(e);if(e.message==='reader')return shopSay('The barcode reader didn\'t load. Type the number under the barcode instead.',1)}
  // Quagga reads a frame at a time, so it has to see the same number twice in a row. The browser's own reader is sure the first time.
  if(gtinOK(c)){if(!SHOP.q||c===SHOP.prev){SHOP.prev='';return shopGot(c)}SHOP.prev=c;SHOP.prevAt=Date.now()}else if(Date.now()-(SHOP.prevAt||0)>1500)SHOP.prev='';shopLoop()},SHOP.q?200:220)}
function shopBeep(){try{navigator.vibrate?.(60)}catch{}try{const x=SHOP.ac||=new(window.AudioContext||window.webkitAudioContext)(),o=x.createOscillator(),g=x.createGain();o.frequency.value=1250;g.gain.setValueAtTime(.12,x.currentTime);g.gain.exponentialRampToValueAtTime(.001,x.currentTime+.12);o.connect(g).connect(x.destination);o.start();o.stop(x.currentTime+.13)}catch{}}
// Discogs keeps a record's barcode as printed. A UPC can read with an extra 0 in front (as EAN-13), or without it, so both are tried.
// Signed in, this browser asks Discogs itself. Signed out, our server asks for it (functions/api/barcode.js), so scanning needs no account.
const shopAsk=async c=>{if(me&&!TEST)return(await ds('barcode',{code:c})).results||[];let r;try{r=await fetch('/api/barcode?code='+c)}catch{throw oops('net')}const d=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(oops(d.error==='busy'?'busy':'discogs'),{why:d.error||r.status});return d.results||[]};
async function shopLook(code){if(TEST){try{return await shopLook1(code)}catch(e){return{...SHOPDEMO,demo:String(e.why||e.message||'no answer')}}}return shopLook1(code)}
async function shopLook1(code){const tries=me&&!TEST?[code,...code.length===13&&code[0]==='0'?[code.slice(1)]:code.length===12?['0'+code]:[]]:[code];
  for(const c of tries){const l=await shopAsk(c);if(!l.length)continue;const r=l.find(r=>(r.format||[]).some(f=>/vinyl/i.test(f)))||l[0];
    return{...dgSplit(r.title),year:r.year||'',cover:/spacer\.gif/.test(r.cover_image||'')?'':r.cover_image||'',rel:r.id,master:r.master_id||0,pname:[r.year,r.country,r.label?.[0]].filter(Boolean).join(' · ')}}return null}
// Test modes on the preview look barcodes up for real through our server. Only if Discogs can't be reached does every barcode become this record, so the screens can still be checked.
const SHOPDEMO={artist:'Refused',title:'The Shape Of Punk To Come',year:'1998',cover:'',rel:0,master:0,pname:''};
async function shopGot(code,typed){if(!typed&&code===SHOP.last&&Date.now()-SHOP.lastAt<15000){SHOP.lastAt=Date.now();return shopLoop()}
  SHOP.busy=true;if(!typed)shopBeep();shopSay(`Looking up ${code} on Discogs…`);
  try{const r=await shopLook(code);if(!r)return shopSay(`Discogs doesn't know barcode ${code}. Type the album name into Search instead.`,1);
    const a=await albumFrom(r);a.ustore=SHOP.mode;SHOP.last=code;SHOP.lastAt=Date.now();const m=shopMem();m.list=[{id:a.id,code,artist:a.artist,title:a.title,cover:a.cover||r.cover||'',rel:r.rel,master:r.master,pname:r.pname},...m.list.filter(x=>x.id!==a.id)].slice(0,40);shopKeep(m);
    const i=$('#shop .shtype input');if(i)i.value='';
    // From Library: straight into Unsaved as Own it. A record already on your shelf is left alone.
    const demo=r.demo?`Read ${code}. Discogs couldn't be reached (${r.demo}), so this is a sample album. `:'';if(SHOP.mode==='shelf'){const had=youOwn(a)?'own':inPile(a);if(!had||had==='want')pileTog(a,'have');shopDraw();return shopSay(demo+(had==='own'?`${a.title} is already on your shelf. Scan the next one.`:had==='have'?`${a.title} is already waiting in Unsaved. Scan the next one.`:`Added ${a.title} as Own it. Scan the next one.`))}
    shopDraw();shopSay(demo+'Point your camera at the next barcode.');recOpen(a)}
  catch(e){shopSay(e.code==='login'?'Your Discogs sign-in ran out. Sign in again, or sign out to keep scanning.':e.code==='busy'?'Discogs is busy. Wait a few seconds, then scan again.':'Couldn\'t reach Discogs. Check your signal and scan again.',1)}
  finally{SHOP.busy=false;shopLoop()}}
// Back from an album page: show what was marked on it.
new MutationObserver(()=>{if(SHOP.on&&!document.body.classList.contains('rvon'))shopDraw()}).observe(document.body,{attributes:true,attributeFilter:['class']});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&SHOP.on){SHOP.stream?.getTracks().forEach(t=>t.stop());SHOP.stream=null}else if(SHOP.on&&!SHOP.stream)shopCam()});
