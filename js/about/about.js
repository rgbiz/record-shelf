// The About page's motion: each demo steps through its little story while it's on screen, and stops when it isn't.
// A demo is an element with data-demo. Its steps add classes on1, on2... (they build up), and CSS draws each step.
// People who ask their device for less motion see each demo's last step, standing still.
(()=>{
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
document.documentElement.classList.add('js');

// Steps: how long each one holds, in milliseconds. The last one holds before the story starts again.
const PLANS={hero:[700,1100,1300,3200],unbox:[600,1300,600,1700,2600],gold:[600,550,550,550,550,700,900,3000],feed:[500,1300,1300,1300,3400],deck:[600,1300,900,4200]};

function stepper(el,plan){let i=0,t=0,run=false;const n=plan.length;
  const show=k=>{for(let j=1;j<n;j++)el.classList.toggle('on'+j,j<=k)};
  const tick=()=>{if(!run)return;show(i);t=setTimeout(()=>{i=(i+1)%n;if(i===0){show(0);t=setTimeout(tick,500)}else tick()},plan[i])};
  return{start(){if(run)return;run=true;tick()},stop(){run=false;clearTimeout(t)},end(){show(n-1)}}}

// Flip the crate: the top record tips, its word shows, then it goes. Undo brings the last one back.
function swiper(el){const cards=[...el.querySelectorAll('.card')].sort((a,b)=>a.dataset.c-b.dataset.c),dirs=document.querySelector('[data-dirs]'),stamps=el.querySelectorAll('.stamp');
  let stack=cards.slice(),gone=[],k=0,t=0,run=false;const ACT=['l','r','d','u'];
  const lay=()=>stack.forEach((c,i)=>c.dataset.pos=String(Math.min(i,3)));
  const mark=d=>{stamps.forEach(s=>s.classList.toggle('on',s.dataset.s===d));dirs?.querySelectorAll('li').forEach(l=>l.classList.toggle('on',l.dataset.d===d));if(d)el.dataset.f=d;else delete el.dataset.f};
  lay();
  const next=()=>{if(!run)return;const a=ACT[k%4];k++;mark(a);
    if(a==='u'){const c=gone.pop();if(c){stack.unshift(c);c.dataset.pos='0';stack.slice(1).forEach((x,i)=>x.dataset.pos=String(Math.min(i+1,3)))}
      t=setTimeout(()=>{mark('');t=setTimeout(next,700)},1100);return}
    const top=stack[0];top.dataset.pos='t'+a;
    t=setTimeout(()=>{top.dataset.pos=a;stack.shift();gone.push(top);lay();
      // A record that left two moves ago goes quietly back under the pile, so the deck never runs out.
      if(gone.length>1){const old=gone.shift();stack.push(old);old.dataset.pos='3'}
      t=setTimeout(()=>{mark('');t=setTimeout(next,800)},300)},800)};
  return{start(){if(run)return;run=true;t=setTimeout(next,500)},stop(){run=false;clearTimeout(t)},end(){mark('')}}}

const demos=[...document.querySelectorAll('[data-demo]')].map(el=>{const k=el.dataset.demo;
  const d=k==='swipe'?swiper(el):k==='grail'?{start(){el.classList.add('live')},stop(){el.classList.remove('live')},end(){}}:PLANS[k]?stepper(el,PLANS[k]):null;
  if(d)d.el=el;return d}).filter(Boolean);

if(still)demos.forEach(d=>d.end());
else if('IntersectionObserver'in window){const io=new IntersectionObserver(es=>es.forEach(e=>{const d=demos.find(x=>x.el===e.target);if(!d)return;e.isIntersecting?d.start():d.stop()}),{threshold:.25});demos.forEach(d=>io.observe(d.el))}
else demos.forEach(d=>d.start());
document.addEventListener('visibilitychange',()=>{if(document.hidden)demos.forEach(d=>d.stop())});

// The unbox scan line travels the height of the shelf.
const sh=document.querySelector('.unst .shelf');if(sh){const set=()=>sh.parentElement.style.setProperty('--sh',sh.offsetHeight+'px');set();addEventListener('resize',set)}

// Sections ease in as they scroll into view.
if(!still&&'IntersectionObserver'in window){const els=document.querySelectorAll('.hcopy,.idea .wrap>*,.ways h2,.wcard,.how h2,.fcopy,.also>div,.prom>div,.build .wrap>*,.faqb .wrap>*,.end .wrap');
  els.forEach(e=>e.classList.add('rv'));const ro=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');ro.unobserve(e.target)}}),{threshold:.12,rootMargin:'0px 0px -6% 0px'});els.forEach(e=>ro.observe(e))}

// Share this page: the phone's share sheet, or the link copied.
const b=document.querySelector('[data-share]');if(b&&(navigator.share||navigator.clipboard)){b.hidden=false;const url='https://goinggoldvinyl.com/about',title='Going Gold Vinyl: your records deserve an audience';
  b.onclick=async()=>{try{if(navigator.share)await navigator.share({title,url});else{await navigator.clipboard.writeText(url);b.textContent='Link copied';setTimeout(()=>b.textContent='Share this page',2200)}}catch{}}}
})();
