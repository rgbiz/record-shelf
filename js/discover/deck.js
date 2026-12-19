// The swipe deck: own, want, pass.
// Have it and Want it wait in the pile, the same pile Crate Flip fills. Nothing reaches Discogs until you look it over.
const inPile=a=>flipMem().pile.find(p=>p.id===a.id)?.kind||'';
function pileTog(a,kind){const m=flipMem(),had=m.pile.find(p=>p.id===a.id);m.pile=m.pile.filter(p=>p.id!==a.id);if(!had||had.kind!==kind){m.pile.push(keep1(a,kind));fyLog(a,kind==='have'?'got':'want','o')}flipKeep(m)}
const isFlip=()=>!!(fl&&bin&&set===bin.set&&bin.c.flip);
const dkCard=(a,j,why)=>{if(!a.cover)setTimeout(()=>fill([a]));return`<article class="dc${j?'':' dtop'}" data-dc="${esc(a.id)}" style="--d:${j}" ${j?'aria-hidden="true"':''}><div class="dcv">${cover(a,'wrap')}</div><div class="dcm"><h3>${esc(a.title)}</h3><p>${esc(a.artist)}${a.year?' · '+esc(a.year):''}</p>${badges(a)}${why?`<p class="dcw${fl?.haul?.flag.has(a.id)?' ulow':''}">${esc(why)}</p>`:''}</div>${j?'':'<b class="dst own">I own it</b><b class="dst no">Pass</b><b class="dst wt">Want it</b>'}</article>`};
function dkActs(a){const fc=isFlip(),k=fc&&fl.mark?.get(a.id),p=inPile(a),ib=(d,ic,t,on,cls='')=>`<button class="dib ${cls}" data-dk="${d}" aria-label="${t}" title="${t}"${on!=null?` aria-pressed="${!!on}"`:''}>${ICO[ic]}</button>`;
  if(fc)return`<button class="dib sm dlab" data-dk="undo" aria-label="Undo last swipe" title="Undo last swipe">${ICO.undo}<span>Undo</span></button>${ib('pass','pass','Pass',k==='pass','big no')}${ib('got','have','I own it',k==='got','big own')}${fl.src==='want'||a.want?'':ib('want','want','Want it',k==='want','big wt')}${ib('view','view','See the record',null,'sm')}`;
  return`${ib('prev','prev','Last record',null,'sm nav')}${youOwn(a)?editable()?ib('unown','have','Owned. Tap to take it off your shelf',true,'own'):`<span class="dib on own" role="img" aria-label="On your shelf" title="On your shelf">${ICO.have}</span>`:`${ib('want','want',youWant(a)?'On your wish list':p==='want'?'Unsaved: you want it':'Want it',youWant(a)||p==='want','wt')}${ib('have','have',p==='have'?'Unsaved: you own it':'I have it',p==='have','own')}`}${ib('view','view','See the record',null)}${ib('spin','spin','Spin it',null,'spin')}${ib('next','next','Next record',null,'sm nav')}`}
function deckShow(id,soft){const a=all.get(id);if(!a)return;quiet();cur=id;up=false;if(!set.includes(id))set=[id];const i=set.indexOf(id),fc=isFlip(),n=flipMem().pile.length;
  box.style.background='#141416';box.style.color='#fff';box.style.setProperty('--bg','#141416');box.style.setProperty('--ink','#fff');
  if(!box.querySelector('.dk'))box.innerHTML='<div class="dk"><div class="dkh"></div><div class="dks"></div><div class="dka"></div></div>';
  const dis=fc&&fl.from!=='unbox';box.querySelector('.dkh').innerHTML=`${dis?`<span class="dkn dkp"><i><b style="width:${Math.round(i/set.length*100)}%"></b></i>${set.length-i} left</span>`:`<span class="dkn">${i+1} of ${set.length}</span>`}${fl?.haul&&fl.from==='unbox'&&fc?`<button class="dpl" data-dk="haul">Your haul <b>${fl.haul.l.length-fl.haul.out.size}</b></button>`:fc||n?`<button class="dpl${n?' gs':''}" data-dk="pile">${n?`Submit unsaved <b>${n}</b>`:'Unsaved'}</button>`:''}<button class="dib sm" data-dk="help" aria-label="How it works" title="How it works">${ICO.info}</button>`;
  box.querySelector('.dks').innerHTML=[2,1,0].map(j=>{const b=all.get(set[i+j]);return b?dkCard(b,j,fc&&!j?fl.why?.get(b.id):''):''}).join('')+(set.length-i>1?'':fc?'':'<p class="dend">End of the crate</p>');
  box.querySelector('.dka').innerHTML=dkActs(a);
  const t=box.querySelector('.dc.dtop');if(t&&box._in){t.classList.add(box._in);box._in=''}
  const first=!box.open;if(first){box.showModal();box.scrollTop=0}dkFit();
  if(first||box._set!==set){box._set=set;const once=!sessionStorage.getItem(DEMO);if(fc&&once)dkDemo();else if(!fc&&once&&set.length>1)dkNudge();if(once)try{sessionStorage.setItem(DEMO,1)}catch{}}
  clearTimeout(late);late=setTimeout(()=>{if(cur===id)sign2(a)},soft?250:0)}
// The card always fits the screen: no scrolling to reach the buttons.
function dkFit(){const s=box.querySelector('.dks');if(!s)return;const r=box.getBoundingClientRect(),ph=innerWidth<=860,bot=(ph?62:0)+(+getComputedStyle(document.body).getPropertyValue('--mini').replace('px','')||0)+14,
  h=Math.max(260,innerHeight-Math.max(0,r.top)-bot-box.querySelector('.dkh').offsetHeight-box.querySelector('.dka').offsetHeight-26),meta=isFlip()?128:108,w=Math.max(150,Math.min(r.width-40,460,h-meta));
  box.style.setProperty('--cw',w+'px');s.style.height=h+'px'}
addEventListener('resize',()=>{if(ONE&&box.open)dkFit()});
// A card leaves the way it's swiped, then the next one comes up.
const DEMO='going-gold.flipdemo';
function dkGo(k,from){const a=all.get(cur);if(!a)return;const t=box.querySelector('.dc.dtop'),i=set.indexOf(a.id),fc=isFlip();
  const out=!fc&&k==='next'?'out-v':{pass:'out-l',got:'out-u',want:'out-r',next:'out-n'}[k];
  const act=()=>{if(k==='next'){if(set[i+1]){if(!fc)box._in='in-n';show(set[i+1])}return}if(k==='prev'){if(set[i-1]){box._in=fc?'in-r':'in-p';show(set[i-1])}return}
    if(fc){flipMark(a,k);flipMore(i);if(fl.from==='unbox'){if(set[i+1])show(set[i+1]);else unboxDone();return}if(k!=='pass')fl.kept=(fl.kept||0)+1;if(!set[i+1]){show(a.id,true);return dkEnd()}show(set[i+1]);if(fl.kept>=KEEP&&!fl.asked&&!isHome()){fl.asked=1;dkAsk()}}};
  if(k==='prev'&&!fc&&t&&!still){t.classList.add('go','out-p');return setTimeout(act,200)}if(k==='prev'||!t||still||!out||k==='next'&&!set[i+1]){if(t&&from)t.style.transform='';return act()}
  t.classList.add('go');t.style.transform='';t.classList.add(out);setTimeout(act,230)}
box.addEventListener('click',e=>{if(!ONE)return;const b=e.target.closest('[data-dk]'),c=e.target.closest('.dc.dtop');if(!b&&!c)return;e.stopPropagation();if(dkDrag?.m)return;const a=all.get(cur);if(!a)return;
  if(c&&!b)return recOpen(a);const k=b.dataset.dk;
  if(k==='view')return recOpen(a);if(k==='spin')return spinIt(a);if(k==='help'){$('#swipe')?.remove();return box.querySelector('.dks')?dkNudge(1):dkDemo(1)}
  if(k==='haul')return unboxDone();
  if(k==='pile'){if(!fl)flipRoom();fl.view='pile';fl.note='';fl.back=box.open?1:0;if(room!=='flip')fl.backRoom=room;box.close();enter('flip');oneView('browse');return oneTop()}
  if(k==='undo')return dkUndo();
  if(k==='unown'||k==='unwant')return dropAsk(a,k==='unown'?'have':'want');if(k==='want'&&youWant(a)&&!isFlip())return;
  if(!isFlip()&&(k==='want'||k==='have')){pileTog(a,k);return show(a.id,true)}
  dkGo(k)},true);
// Undo in Discover: back to the last record, and whatever you swiped on it comes back out of Unsaved. The Undo button and a swipe up both land here.
function dkUndo(){const a=all.get(cur),j=a?set.indexOf(a.id)-1:-1;if(j<0)return swSay('Nothing to undo yet.');const p=all.get(set[j]),m=flipMem();fl?.haul?.out.delete(p.id);m.pile=m.pile.filter(x=>x.id!==p.id);m.seen=m.seen.filter(x=>x!==p.id);flipKeep(m);fl?.mark?.delete(p.id);box._in='in-r';show(p.id)}
// Swiping: the card follows your finger, and stamps show what letting go will do.
let dkDrag=null;const dkWant=()=>fl?.src!=='want'&&!all.get(cur)?.want;
box.addEventListener('pointerdown',e=>{if(!ONE||e.button)return;const c=e.target.closest('.dc.dtop');if(!c||e.target.closest('[data-dk]'))return;dkDrag={x:e.clientX,y:e.clientY,c,m:false,dx:0,dy:0}});
box.addEventListener('pointermove',e=>{const g=dkDrag;if(!g)return;const dx=e.clientX-g.x,dy=e.clientY-g.y;if(!g.m&&Math.hypot(dx,dy)<8)return;if(!g.m){g.m=true;g.c.classList.add('held');try{g.c.setPointerCapture(e.pointerId)}catch{}box.querySelector('#dkhint')?.remove()}
  g.dx=dx;g.dy=dy;e.preventDefault();if(!isFlip()){g.c.style.transform=`translateY(${dy}px)`;return}g.c.style.transform=`translate(${dx}px,${Math.min(dy,40)}px) rotate(${dx/16}deg)`;{const u=-dy>Math.abs(dx)?Math.min(1,-dy/110):0;g.c.style.setProperty('--own',u);g.c.style.setProperty('--no',u?0:Math.max(0,Math.min(1,-dx/110)));g.c.style.setProperty('--wt',u||!dkWant()?0:Math.max(0,Math.min(1,dx/110)))}});
const dkUp=e=>{const g=dkDrag;if(!g)return;if(!g.m){dkDrag=null;return}g.c.classList.remove('held');const{dx,dy}=g,fc=isFlip();let k='';
  if(fc){if(-dy>110&&-dy>Math.abs(dx))k='got';else if(dx>110&&dkWant())k='want';else if(dx<-110)k='pass'}else{if(dy<-70)k='next';else if(dy>70)k='prev'}
  if(k==='got'||k==='pass'||k==='want'||k==='next'&&set[set.indexOf(cur)+1]){g.c.style.transform='';g.c.style.cssText=g.c.style.cssText.replace(/--(own|no|wt):[^;]*;?/g,'');dkGo(k,1)}else{g.c.style.transform='';for(const v of['--own','--no','--wt'])g.c.style.removeProperty(v);if(k==='prev')dkGo('prev',1)}
  setTimeout(()=>dkDrag=null)};
box.addEventListener('click',e=>{if(e.target.closest('[data-gedit]')){e.stopPropagation();box.close();fl.pick='mix';fl.mix=null;return room==='flip'?flipDraw():enter('flip')}const b=e.target.closest('[data-crf]');if(!b||b.disabled)return;e.stopPropagation();if(crApply(b.dataset.crf))show(set.includes(cur)?cur:set[0])},true);box.addEventListener('pointerup',dkUp);box.addEventListener('pointercancel',dkUp);
// Before the first Discover card, and behind the (i) button in every crate: a little demo of the four swipes.
function dkDemo(again){if(box.querySelector('#dkdemo'))return;const fc=isFlip(),d=document.createElement('div');d.id='dkdemo';d.setAttribute('role','dialog');d.setAttribute('aria-label',fc?'How Discover works':'How swiping works');
  d.innerHTML=`<div class="ddc"><div class="ddk"><span class="dcn"></span><span class="dcv"></span><b class="dst wt">Want it</b><b class="dst own">Own it</b><b class="dst no">Pass</b><b class="dst un">${fc?'Undo':'Back'}</b><span class="dhand">${SV('<path d="M9 13V5.5a1.8 1.8 0 0 1 3.6 0V11l4.6 1.1a2.8 2.8 0 0 1 2 3.1L18.6 20a2.4 2.4 0 0 1-2.4 2h-5a2.8 2.8 0 0 1-2.2-1L4.6 16a1.7 1.7 0 0 1 2.4-2.4z" class="f"/>')}</span></div></div>
    <ul><li><i class="wt">${ICO.want}</i><span><b>Swipe left</b> if you want it</span></li><li><i class="own">${ICO.have}</i><span><b>Swipe right</b> if you own it</span></li><li><i class="no">${ICO.pass}</i><span><b>Swipe down</b> to pass${fc?'':' to the next record'}</span></li><li><i>${ICO.undo}</i><span><b>Swipe up</b> ${fc?'to go back and undo it':'to go back one'}</span></li><li><i>${ICO.view}</i><span><b>Tap it</b> to see the record</span></li></ul>
    <p class="fine">${fl?.haul&&fl.from==='unbox'&&fc?'Everything stays in your haul. Nothing goes to Discogs until you tap Add.':'Everything waits in Unsaved. Nothing goes to Discogs until you tap Submit.'} Swipes only add. To take a record off, tap Owned or On wish list.</p><button class="btn" data-dd>${again?'Got it':'Start flipping'}</button>`;
  (box.querySelector('.open')||box).append(d);d.querySelector('[data-dd]').onclick=e=>{e.stopPropagation();try{sessionStorage.setItem(DEMO,1)}catch{}d.classList.add('bye');setTimeout(()=>d.remove(),220)};d.querySelector('[data-dd]').focus({preventScroll:true})}
// A card over the deck with a question and up to three buttons. Used for the halfway check and the end of a deal.
function dkSay(h,p,btns){box.querySelector('#dkdemo')?.remove();const d=document.createElement('div');d.id='dkdemo';d.className='dsay';d.setAttribute('role','dialog');d.setAttribute('aria-label',h);
  d.innerHTML=`<h3>${h}</h3><p class="fine">${p}</p><div class="dsb">${btns.map(([t,c],j)=>`<button class="btn${c?' '+c:''}" data-dd="${j}">${t}</button>`).join('')}</div>`;
  (box.querySelector('.open')||box).append(d);d.addEventListener('click',e=>{const b=e.target.closest('[data-dd]');if(!b)return;e.stopPropagation();d.remove();btns[+b.dataset.dd][2]?.()});d.querySelector('[data-dd]').focus({preventScroll:true})}
const pileN=()=>flipMem().pile.filter(p=>!SUB.ids.has(p.id)).length;
function dkAsk(){const n=pileN();dkSay(`${plural(n,'record')} unsaved`,'Nothing goes to Discogs until you submit. Do it now, or keep flipping and submit at the end.',[['Review and submit','',openPile],['Keep flipping','o']])}
function dkEnd(){if(isHome())return fyEnd();const n=pileN(),again=()=>{fl.deck={k:'x',l:flipDeal(12)};if(!fl.deck.l.length){fl.deck=null;return dkSay('That\'s every record in this crate','You\'ve flipped them all. Pick another crate on Discover.',[...n?[['Review and submit','',openPile]]:[],['Back to Discover',n?'o':'',()=>{box.close();enter('flip')}]])}flipOpen()};
  dkSay(`That's all ${set.length}`,n?`${plural(n,'record')} ${n===1?'is':'are'} unsaved. Nothing goes to Discogs until you submit.`:'Nothing caught your eye this time. Deal another mix?',[...n?[['Review and submit','',openPile]]:[],['Deal a new mix',n?'o':'',again],['Back to Discover','o',()=>{box.close();enter('flip')}]])}
// In any other crate: a hand shows the swipe for a moment, then gets out of the way.
function dkNudge(again){box.querySelector('#dkhint')?.remove();const s=box.querySelector('.dks');if(!s)return;const h=document.createElement('div');h.id='dkhint';h.setAttribute('role','status');
  h.innerHTML=`<span class="dhand">${SV('<path d="M9 13V5.5a1.8 1.8 0 0 1 3.6 0V11l4.6 1.1a2.8 2.8 0 0 1 2 3.1L18.6 20a2.4 2.4 0 0 1-2.4 2h-5a2.8 2.8 0 0 1-2.2-1L4.6 16a1.7 1.7 0 0 1 2.4-2.4z" class="f"/>')}</span><b>Swipe up or down to flip through. Tap a record to see it.</b>`;s.append(h);setTimeout(()=>{h.classList.add('bye');setTimeout(()=>h.remove(),300)},again?4200:3600)}
