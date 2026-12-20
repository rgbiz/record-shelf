// Taste card (Rob, Dec 20): Discover shows you your taste profile as a card in the feed, so you can see what it thinks you like and fix it in one tap.
// Two times it shows:
// 1. A check-in: once you've given 25 strong yeses, then again only when your top three change, and never more than once a week.
// 2. "Not feeling these?": when 8 records in a row go by with no yes (no listen, no Want it, Own it or Share), right away, once a visit.
// The card reads the same lines as the Taste profile page (tuSeen and tuLine in tune.js), and its Tune button opens that page.
// ?tastecard=1 or ?tastecard=cold puts one in as the third card, to look at it.
const TC_K='going-gold.taste-card',TC_WEEK=7*864e5,TC_YES=25,TC_COLD=8,tcForce=new URLSearchParams(location.search).get('tastecard');
function tcTop(){let s=[];try{s=tuSeen()}catch{return[]}const t=typeof tuGet==='function'?tuGet():{less:[]},off=new Set((t.less||[]).map(x=>x.l.toLowerCase()));return s.filter(x=>!off.has(x.l.toLowerCase()))}
const tcKey=l=>l.filter(x=>x.t!=='e').slice(0,3).map(x=>x.l.toLowerCase()).sort().join('|');
// The weekly check-in: enough strong yeses, the top three changed since it last showed, and a week since then.
function tcDue(){if(!FD||FD.mode!=='foryou'||FD.tcR)return false;if(tcForce==='1')return true;const m=flipMem();if((m.ny||0)<TC_YES)return false;
  const top=tcTop(),p=SAFE.get(TC_K)||{};return top.length>=2&&tcKey(top)!==p.top&&Date.now()-(p.at||0)>=TC_WEEK}
// Each record you move past: any yes resets the run, anything else adds one.
function tcPass(a){if(!FD||!a)return;const k=fl.mark?.get(a.id),yes=k==='want'||k==='got'||fyHeard.has(a.id)||fyLiked.has(a.id)||fyShared.has(a.id);FD.cold=yes?0:(FD.cold||0)+1}
// After landing on a record: a run of 8 with no yes puts the "Not feeling these?" card next.
function tcCheck(){if(!FD||FD.mode!=='foryou'||FD.tcC||(FD.cold||0)<TC_COLD)return;FD.tcC=1;tcPut('cold')}
function tcPut(kind){if(!FD?.el)return;const x={k:++fdKey,tc:kind},j=FD.i+1;FD.l.splice(j,0,x);const l=$('#fdl'),nx=FD.l[j+1],s=nx&&l?.querySelector(`[data-k="${nx.k}"]`),h=tcSlide(x);
  if(s)s.insertAdjacentHTML('beforebegin',h);else l?.insertAdjacentHTML('beforeend',h);const el=l?.querySelector(`[data-k="${x.k}"]`);if(el)FD.obs?.observe(el)}
// Seeing the check-in counts as shown, so it waits another week even if you just swipe past it.
function tcSeen(x){if(x?.tc!=='week')return;const top=tcTop();SAFE.set(TC_K,{at:Date.now(),top:tcKey(top)})}
function tcSlide(x){const top=tcTop(),cold=x.tc==='cold',chips=top.slice(0,5).map(y=>`<span class="tsc">${esc(y.l)}</span>`).join('');
  const line=top.length?tuLine(top):'';
  return`<section class="fds fdmsg tc" data-k="${x.k}"><div class="fdcard ts2c tcc" id="tc${x.k}">
  <h3>${cold?'Not feeling these?':'Your taste so far'}</h3>
  ${top.length?`<p class="tcl">${esc(cold?'Here’s what I think you’re into. Fix anything that’s off and the next records follow.':line+'. Anything off?')}</p><div class="tscs">${chips}</div>`:`<p class="tcl">Tell me what you’re into and the next records follow.</p>`}
  <div class="ctl">${cold?`<button type="button" class="btn tsgo" data-tuopen>Tune it</button><a class="lk" href="/discover?start=1">Redo my picks</a><button type="button" class="lk" data-tc="ok">Keep swiping</button>`
    :`<button type="button" class="btn tsgo" data-tc="ok">Looks right</button><button type="button" class="lk" data-tuopen>Tune it</button>`}</div></div></section>`}
drawer.addEventListener('click',e=>{const b=e.target.closest?.('[data-tc]');if(!b)return;const c=b.closest('.tcc');if(!c)return;e.preventDefault();e.stopPropagation();
  c.innerHTML=`<h3>Got it</h3><p>${c.closest('.tc')&&b.textContent==='Looks right'?'I’ll keep going this way. Swipe up.':'Your swipes will keep tuning it. Swipe up.'}</p>`});
