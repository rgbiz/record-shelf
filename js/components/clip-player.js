// Clip player: Apple Music's 30-second previews, played right in the page, and the mini player at the bottom running them.
// Home's feed uses it now; any page that shows one record at a time (a scan result, say) can use it the same way:
//   clipFind(a)          looks up a record's preview once; gives the preview's address, or '' when Apple has none (also sets a.prev and a.prevAt, the Apple Music page)
//   clipAudio()          the one audio element for the whole site (looping; the mini player redraws itself on play, pause and volume)
//   clipHeld(), clipHold(on)   a pause in the mini player holds for the rest of the visit, so the next record doesn't start by itself
//   clipHost({live, rec, open, blocked, unblock, play})   the page on screen: live() says it's showing, rec() is its record,
//       open(a) opens the album page, and the optional blocked/unblock/play let a page handle the browser's sound rule its own way.
// While a host is live, the mini player shows that host's record: play and pause run the clip, a tap on the bar calls open(a),
// and a record with no preview shows "no preview" with no play button. It never falls back to the turntable or Spotify.
const CLIP_HOLD='going-gold.feed-paused',clipHeld=()=>{try{return sessionStorage.getItem(CLIP_HOLD)==='1'}catch{return false}},clipHold=on=>{try{on?sessionStorage.setItem(CLIP_HOLD,'1'):sessionStorage.removeItem(CLIP_HOLD)}catch{}};
const CLIP={au:null,hosts:[]};
function clipAudio(){if(!CLIP.au){CLIP.au=Object.assign(new Audio(),{loop:true,preload:'auto'});for(const ev of['play','pause','volumechange'])CLIP.au.addEventListener(ev,()=>{oneMini();if(typeof recClipUI==='function')recClipUI()});
    // Never two things playing at once (Rob, Dec 19): a clip starting pauses the album playing in Spotify, and Spotify starting pauses the clip (turntable.js).
    CLIP.au.addEventListener('play',()=>{if(playing&&!CLIP.au.muted)music?.x?.pause()})}return CLIP.au}
async function clipFind(a){if(a.prev!==undefined)return a.prev;try{const h=a.hear||a,ap=await appleOf(a),l=await apple('search?entity=song&limit=25&term='+encodeURIComponent(h.artist+' '+h.title.replace(/\(.*?\)/g,'')));
    const t=l.find(t=>t.previewUrl&&ap&&t.collectionId==ap)||l.find(t=>t.previewUrl&&by(h,t.artistName)&&titled(h,t.collectionName.replace(/ - (Single|EP)$/,'')));a.prev=t?.previewUrl||'';const u=t?.collectionViewUrl||t?.trackViewUrl||'';if(/^https:\/\/music\.apple\.com\//.test(u))a.prevAt=u.split('?')[0]}catch{return''}return a.prev}
function clipHost(h){CLIP.hosts.push(h);return h}
const clipNow=()=>CLIP.hosts.find(h=>h.live()&&h.rec()),clipMiniOn=()=>!!clipNow();
const CLIP_ICO={pause:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',play:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>'};
function clipMini(){const h=clipNow();if(!h)return;const m=$('#mini'),a=h.rec(),au=CLIP.au,has=!!a.prev&&au?.src===a.prev,pl=has&&!au.paused&&!au.muted;m.dataset.clip='1';m.setAttribute('aria-label','Open the album page');m.toggleAttribute('data-on',true);$('#tmini')?.removeAttribute('data-on');
  const np=has?'y':a.prev===''?'n':'?';if(m.dataset.a!==a.id||m.dataset.np!==np){m.dataset.a=a.id;m.dataset.np=np;m.querySelector('.md').innerHTML=disc(a.pressing,lab(a),'mini-'+a.id,'',inked(a));m.querySelector('b').textContent=a.title;m.querySelector('small').textContent=a.artist+(has?' · preview':a.prev===''?' · no preview':'')}
  const q=m.querySelector('.mpl');q.hidden=!has;q.setAttribute('aria-label',pl?'Pause the preview':'Play the preview');q.innerHTML=pl?CLIP_ICO.pause:CLIP_ICO.play;
  m.classList.toggle('spin',pl&&!still);document.body.style.setProperty('--mini',m.offsetHeight+'px');h.resize?.()}
// Caught on the way down, before the mini player's own buttons (which would start Spotify). The bar is built after this file loads.
document.addEventListener('click',e=>{const m=e.target.closest?.('#mini'),h=m?.dataset.clip&&clipNow();if(!h)return;e.preventDefault();e.stopImmediatePropagation();const a=h.rec();
  if(!e.target.closest('.mpl')||!a.prev)return h.open(a);if(h.blocked?.()&&!clipHeld()){h.unblock?.();return oneMini()}const au=clipAudio();
  if(au.paused||au.muted){clipHold(0);if(h.play)h.play();else{au.muted=false;au.play().catch(()=>{})}}else{clipHold(1);au.pause()}oneMini()},true);
