// The About page's motion: each demo steps through its little story while it's on screen, and stops when it isn't.
// A demo is an element with data-demo. Its steps add classes on1, on2... (they build up), and CSS draws each step.
// People who ask their device for less motion see each demo's last step, standing still.
(()=>{
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
document.documentElement.classList.add('js');

// Steps: how long each one holds, in milliseconds. The last one holds before the story starts again.
const PLANS={reel:[800,2200,1300,2400,900,1800,1800,2600],scan:[700,1300,1500,2300,2800,2300,1700],unbox:[600,1300,1000,1400,1700,1600,2800],gold:[600,550,550,550,550,700,900,3000],feed:[500,1300,1300,1300,3400],deck:[600,1300,900,4200],party:[700,1200,800,900,1300,3200]};

function stepper(el,plan){let i=0,t=0,run=false;const n=plan.length;
  const show=k=>{for(let j=1;j<n;j++)el.classList.toggle('on'+j,j<=k)};
  const tick=()=>{if(!run)return;show(i);t=setTimeout(()=>{i=(i+1)%n;if(i===0){show(0);t=setTimeout(tick,500)}else tick()},plan[i])};
  return{start(){if(run)return;run=true;tick()},stop(){run=false;clearTimeout(t)},end(){show(n-1)}}}

// The real crate, the same one as in the app: pose() from js/components/crate-motion.js moves each record, and the app's own
// crate styles draw it. Each crate lives in its own shadow root, so two can sit on one page and the app's styles stay inside it.
const CSS_IN=['/css/components/record-card.css','/css/components/crate.css','/css/home/crate-in-home.css','/css/components/swipe.css'];
// The crate's front panel, as css/core/drawer.css draws it in the app.
const CRATE_CSS=`:host{display:block}.one{--bg:#f1ede4;--ink:#1b1b1e;height:100%;display:grid;place-items:center}
.one #flip{margin:0;max-width:none;width:var(--w,300px);touch-action:pan-y}.one #flip.grab{cursor:grabbing}
.front{position:absolute;left:0;right:0;bottom:0;height:40%;z-index:20;border-radius:4px;padding:0 12px 12px;display:flex;flex-direction:column;justify-content:flex-end;align-items:flex-start;gap:9px;text-align:left}
.front::before{content:"";position:absolute;left:50%;top:11px;width:44px;height:9px;margin-left:-22px;border-radius:9px;background:currentColor;opacity:.28}
.front b{font:400 20px/1.02 "Dela Gothic One","Arial Black",sans-serif}.fl .cov{margin:0}`;
const COV=(id,big)=>`https://i.scdn.co/image/ab67616d0000${big?'b273':'1e02'}${id}`;
function crateDemo(host,dirs){const ids=host.dataset.covers.split(' '),name=host.dataset.crate,mode=host.dataset.mode,n=ids.length,root=host.attachShadow({mode:'open'});
  root.innerHTML=CSS_IN.map(h=>`<link rel="stylesheet" href="${h}">`).join('')+`<style>${CRATE_CSS}</style><div class="one"><div id="flip">${ids.map((id,j)=>`<div class="fl" data-j="${j}"><span class="cov pic"><span class="tx"></span><img src="${COV(id,j<2)}" alt="" draggable="false"></span></div>`).join('')}<span class="front"><b>${name}</b></span></div></div>`;
  Promise.all([...root.querySelectorAll('link')].map(l=>new Promise(r=>{l.onload=l.onerror=r}))).then(()=>host.classList.add('ready'));
  const f=root.getElementById('flip'),els=[...f.querySelectorAll('.fl')];let pos=0,aim=0,vel=0,raf=0,then=0,held=false,run=false,t=0,k=0,grip=null;
  const size=()=>{const w=Math.min(host.clientWidth*.82,host.clientHeight/1.32,360);f.style.setProperty('--w',w+'px')};size();addEventListener('resize',size);
  const lay=()=>{const mid=Math.round(pos);els.forEach((el,j)=>{const o=j-pos,[m,shade,see]=pose(o);el.style.transform=m;el.style.opacity=see;el.style.zIndex=60-(j-mid);el.style.setProperty('--d',shade);el.style.visibility=see?'':'hidden';el.classList.toggle('top',j===mid);
    // A sharper cover once a record comes near the front, the way the app warms the next few.
    if(Math.abs(o)<2.5){const i=el.querySelector('img');if(!i.dataset.hi){i.dataset.hi=1;i.src=COV(ids[j],1)}}})};
  const frame=now=>{const dt=Math.min(.032,Math.max(.001,(now-then)/1e3));then=now;if(!held)for(let q=0;q<2;q++){vel+=((aim-pos)*150-vel*22)*dt/2;pos+=vel*dt/2}lay();
    if(held||Math.abs(aim-pos)>.002||Math.abs(vel)>.02)raf=requestAnimationFrame(frame);else{pos=aim;vel=0;raf=0;lay()}};
  const wake=()=>{if(still){pos=aim;return lay()}if(!raf){then=performance.now();raf=requestAnimationFrame(frame)}};
  const go=i=>{aim=Math.max(0,Math.min(n-1,i));wake()};
  const say=w=>{f.dataset.say=w||'';const d={want:'l',got:'r',pass:'d',undo:'u'}[w]||'';dirs?.querySelectorAll('li').forEach(l=>l.classList.toggle('on',l.dataset.d===d))};
  // Sideways is a swipe: the record slides that way with its word, comes back, and the crate flips on, as in the app.
  const side=(w,then2)=>{const el=els[Math.round(pos)];say(w);el.style.translate=`${w==='want'?-46:46}% 0`;el.style.rotate=`${w==='want'?-8:8}deg`;
    t=setTimeout(()=>{el.style.translate='';el.style.rotate='';t=setTimeout(()=>{say('');go(aim+1);then2()},260)},760)};
  const later=(fn,ms)=>{clearTimeout(t);if(run)t=setTimeout(fn,ms)};
  // The crate on top flips through on its own, with a swipe now and then. The one in How it works shows the four swipes in turn.
  const FLIP=['flip','flip','got','flip','flip','want','flip'],SWIPE=['want','got','pass','undo'];
  const next=()=>{if(!run||held)return;if(aim>=n-1){go(0);return later(next,1500)}const a=mode==='swipe'?SWIPE[k++%4]:FLIP[k++%FLIP.length];
    if(a==='flip'){go(aim+1);return later(next,1300)}if(a==='pass'||a==='undo'){say(a);go(aim+(a==='pass'?1:-1));t=setTimeout(()=>{say('');later(next,700)},900);return}side(a,()=>later(next,mode==='swipe'?900:1300))};
  // Try it: drag up or down to flip (with a mouse; on a phone that scrolls the page), drag sideways to swipe.
  f.addEventListener('pointerdown',e=>{if(e.button)return;grip={x:e.clientX,y:e.clientY,p:pos,dir:'',touch:e.pointerType!=='mouse'};clearTimeout(t)});
  f.addEventListener('pointermove',e=>{if(!grip)return;const dx=e.clientX-grip.x,dy=e.clientY-grip.y;if(!grip.dir){if(Math.hypot(dx,dy)<6)return;grip.dir=Math.abs(dx)>Math.abs(dy)?'x':grip.touch?'':'y';if(!grip.dir){grip=null;return}held=true;f.classList.add('grab');try{f.setPointerCapture(e.pointerId)}catch{}}
    e.preventDefault();if(grip.dir==='y'){pos=Math.max(-.3,Math.min(n-.7,grip.p+dy/115));lay()}else{const el=els[Math.round(pos)];el.style.translate=`${dx}px 0`;el.style.rotate=`${dx/22}deg`;say(Math.abs(dx)>40?dx<0?'want':'got':'')}});
  const up=e=>{if(!grip)return;const g=grip;grip=null;f.classList.remove('grab');if(!g.dir){later(next,2600);return}held=false;
    if(g.dir==='y'){aim=Math.max(0,Math.min(n-1,Math.round(pos)));wake();later(next,3000);return}const dx=e.clientX-g.x,el=els[Math.round(pos)];el.style.translate='';el.style.rotate='';
    if(Math.abs(dx)>40&&e.type==='pointerup'){t=setTimeout(()=>{say('');go(aim+1);later(next,3000)},500)}else{say('');later(next,3000)}};
  f.addEventListener('pointerup',up);f.addEventListener('pointercancel',up);
  lay();
  return{el:host.parentElement,start(){if(run)return;run=true;later(next,700)},stop(){run=false;clearTimeout(t)},end(){go(0)}}}

const demos=[...document.querySelectorAll('[data-demo]')].map(el=>{const k=el.dataset.demo;
  const d=k==='crate'?crateDemo(el.querySelector('.crhost'),el.closest('.feat')?.querySelector('[data-dirs]')):k==='grail'?{start(){el.classList.add('live')},stop(){el.classList.remove('live')},end(){}}:PLANS[k]?stepper(el,PLANS[k]):null;
  if(d)d.el=el;return d}).filter(Boolean);

if(still)demos.forEach(d=>d.end());
else if('IntersectionObserver'in window){const io=new IntersectionObserver(es=>es.forEach(e=>{const d=demos.find(x=>x.el===e.target);if(!d)return;e.isIntersecting?d.start():d.stop()}),{threshold:.25});demos.forEach(d=>io.observe(d.el))}
else demos.forEach(d=>d.start());
document.addEventListener('visibilitychange',()=>{if(document.hidden)demos.forEach(d=>d.stop())});


// Sections ease in as they scroll into view.
if(!still&&'IntersectionObserver'in window){const els=document.querySelectorAll('.hcopy,.idea .wrap>*,.ways h2,.wcard,.how h2,.fcopy,.all h2,.gc,.prom>div,.build .wrap>*,.faqb .wrap>*,.end .wrap');
  els.forEach(e=>e.classList.add('rv'));const ro=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');ro.unobserve(e.target)}}),{threshold:.12,rootMargin:'0px 0px -6% 0px'});els.forEach(e=>ro.observe(e))}

// The section tabs: the one for the section you're reading lights up, and on a phone it slides into view.
{const tabs=[...document.querySelectorAll('.tabrow a')],secs=tabs.map(a=>document.querySelector(a.getAttribute('href'))).filter(Boolean),row=document.querySelector('.tabrow');let cur=null;
  const mark=()=>{const y=innerHeight*.35;let on=null;for(const s of secs)if(s.getBoundingClientRect().top<y)on=s;if(on===cur)return;cur=on;tabs.forEach(a=>{const it=on&&a.getAttribute('href')==='#'+on.id;a.classList.toggle('on',!!it);if(it)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');if(it&&row.scrollWidth>row.clientWidth)row.scrollTo({left:a.offsetLeft-row.clientWidth/2+a.offsetWidth/2,behavior:still?'auto':'smooth'})})};
  addEventListener('scroll',()=>requestAnimationFrame(mark),{passive:true});mark()}

// Share this page with a ready-made message. The link goes inside the message itself, because some share targets on iPhone keep
// only the text when the link is passed separately. Without a share sheet, the message and link are copied.
{const url='https://goinggoldvinyl.com/',title='Going Gold Vinyl: your records deserve an audience',text='Check out Going Gold: flip through your records like a crate, show off your rarest pressings and see what friends spin. Free and built on Discogs.';
  document.querySelectorAll('[data-share]').forEach(b=>{b.hidden=false;b.onclick=()=>shareMenu(b,{url,title,text})});
// Top bar: the same buttons and account menu as the rest of the site, with Share inside the menu (Rob, Dec 19).
// Signed in or not comes from the same place the app asks (/api/discogs/me). On previews it follows the app's "Test as" switch.
// On phones the site's own menu component (hamburger.js) folds the buttons and the account into one side menu.
  const who=document.getElementById('who2'),menu=document.getElementById('menu'),bar=document.querySelector('.abar'),FACE=who.innerHTML;
  window.$??=q=>document.querySelector(q);window.esc??=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  bar.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{location.href=b.dataset.go});
  let me='';
  const avatar=()=>{try{const a=JSON.parse(localStorage.getItem('going-gold.avatar'));return a&&a.of===me&&/^https:\/\/([\w-]+\.)*(discogs\.com|gravatar\.com)\//.test(a.url||'')?a.url:''}catch{return''}};
  const draw=()=>{const av=avatar(),u=encodeURIComponent(me);
    who.innerHTML=me?(av?`<img src="${esc(av)}" alt="" referrerpolicy="no-referrer">`:`<b aria-hidden="true">${esc(me[0].toUpperCase())}</b>`):FACE;
    who.classList.toggle('in',!!me);who.setAttribute('aria-label',me?`Your account, ${me}`:'Account and settings');
    menu.innerHTML=(me?`<p class="mh"><b>${esc(me)}</b><small>Signed in with Discogs</small></p><a class="ml" href="/u/${u}">Your profile</a><a class="ml" data-s="friends" href="/friends">Friends</a><a class="ml" data-s="badges" href="/certified">My wall</a>`:'<a class="btn" href="/auth/start?back=%2F">Sign in with Discogs</a>')
      +'<a class="ml" data-s="taste" href="/taste">Taste profile</a><a class="ml" data-s="set" href="/settings">Settings and privacy</a><button type="button" class="ml" data-s="share">Share Going Gold</button>'
      +(me?'<button type="button" class="ml" data-s="bye">Sign out of Discogs</button>':'')};
  menu.addEventListener('click',e=>{const t=e.target.closest('[data-s]');if(!t)return;const k=t.dataset.s;
    if(k==='share'){e.preventDefault();menu.hidePopover?.();const at=[who,bar.querySelector('.hamb')].find(b=>b&&b.offsetParent)||who;shareMenu(at,{url,title,text})}
    else if(k==='bye'){e.preventDefault();try{for(const x of Object.keys(sessionStorage))if(x.startsWith('going-gold.shelf.'))sessionStorage.removeItem(x)}catch{}fetch('/auth/out',{method:'POST'}).catch(()=>{}).finally(()=>{location.href='/'})}
    else setTimeout(()=>menu.hidePopover?.())});
  menu.addEventListener('toggle',e=>{const open=e.newState==='open';who.setAttribute('aria-expanded',open);if(open){const r=who.getBoundingClientRect();menu.style.top=r.bottom+8+'px';menu.style.right=innerWidth-r.right+'px'}});
  draw();if(typeof hamburger==='function')hamburger(bar);
  const PREV=/\.pages\.dev$/.test(location.hostname);let tm='real';try{tm=PREV?JSON.parse(localStorage.getItem('going-gold.test'))||'out':'real'}catch{tm=PREV?'out':'real'}
  if(tm!=='real'){me=tm==='out'?'':'tester';draw()}
  else fetch('/api/discogs/me').then(r=>r.ok?r.json():{}).then(d=>{me=String(d.name||'').toLowerCase();draw()}).catch(()=>{})}
// Phones: the card rows play like stories. Each card shows for a few seconds (How it works cards stay until their demo has played), then the row slides on; a touch stops it for good
// and the bars just show where you are.
if(!still&&matchMedia('(max-width:640px)').matches&&'IntersectionObserver'in window)document.querySelectorAll('.cards4,.all .grid,.prom,.feats').forEach(row=>{
  const cards=[...row.children],feats=row.classList.contains('feats'),Ds=cards.map(c=>{const p=feats&&PLANS[c.querySelector('[data-demo]')?.dataset.demo];return feats?Math.max(7500,p?p.reduce((a,b)=>a+b,0)+800:0):4500}),bars=document.createElement('div');bars.className='sbars';bars.setAttribute('aria-hidden','true');
  bars.innerHTML=cards.map(()=>'<i><b></b></i>').join('');row.before(bars);const bs=[...bars.children];
  let i=0,t=0,auto=true,seen=false;
  const paint=()=>bs.forEach((b,k)=>{b.className=auto?(k<i?'done':k===i&&seen?'on':''):(k===i?'cur':'');if(k===i&&auto&&seen){b.style.setProperty('--d',Ds[k]+'ms');void b.offsetWidth}});
  const go=k=>{i=k;row.scrollTo({left:cards[k].offsetLeft-cards[0].offsetLeft,behavior:'smooth'});paint()};
  const next=()=>{clearTimeout(t);if(!auto||!seen)return;t=setTimeout(()=>{go((i+1)%cards.length);next()},Ds[i])};
  const stop=()=>{if(!auto)return;auto=false;clearTimeout(t);paint()};
  ['pointerdown','touchstart','wheel'].forEach(e=>row.addEventListener(e,stop,{passive:true}));
  row.addEventListener('scroll',()=>{if(auto)return;const x=row.scrollLeft,k=cards.reduce((a,c,n)=>Math.abs(c.offsetLeft-cards[0].offsetLeft-x)<Math.abs(cards[a].offsetLeft-cards[0].offsetLeft-x)?n:a,0);if(k!==i){i=k;paint()}},{passive:true});
  new IntersectionObserver(es=>es.forEach(e=>{seen=e.isIntersecting;if(seen){paint();next()}else{clearTimeout(t);paint()}}),{threshold:.5}).observe(row);paint()});
// Section tabs and in-page links scroll without putting #section in the address, so a refresh starts at the top
// instead of jumping back to a tab. A shared link with #section still lands there once, then the address is cleaned.
// On phones, How it works lands on the swipe row itself so the whole card fits under the header.
{if('scrollRestoration'in history)history.scrollRestoration='manual';
  const phone=matchMedia('(max-width:640px)').matches,target=h=>{const el=h&&h.length>1&&document.getElementById(h.slice(1));if(!el)return null;return phone&&h==='#how'?(document.querySelector('.how .sbars')||document.querySelector('.feats')||el):el};
  document.querySelectorAll('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{const el=target(a.getAttribute('href'));if(!el)return;e.preventDefault();el.scrollIntoView({block:'start',behavior:still?'auto':'smooth'})}));
  const h=location.hash,el=target(h);if(h)history.replaceState(history.state,'',location.pathname+location.search);
  const land=()=>setTimeout(()=>{if(el)el.scrollIntoView({block:'start'});else scrollTo(0,0)},120);document.readyState==='complete'?land():addEventListener('load',land,{once:true})}
// Discover's three games take turns being lit, beside the crate and on it.
if(!still){const g=document.querySelector('[data-games]'),c=document.querySelector('[data-gchips]');if(g&&c){let k=0;const n=g.children.length;setInterval(()=>{if(document.hidden)return;k=(k+1)%n;[...g.children,...c.children].forEach((e,i)=>e.classList.toggle('on',i%n===k))},5200)}}
})();
