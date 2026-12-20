// The start screen in Discover (Rob, Dec 20): someone new taps a few genres, sub-genres and decades before their first record, so the first records fit.
// Tap only, no typing, and Skip is always there. It shows once, to people Discover knows nothing about yet: no playlist, no Discogs records,
// under 10 records owned or wanted, and no swipes. /discover?start=1 shows it again (and Taste profile links there), so anyone can redo it.
// The one rule (docs/discover-signals.md): every tap here and every swipe after turns the same dials: genre, sub-genre (Discogs styles) and decade.
// What each tap adds is in tsApply. Genres and sub-genre chips come from data/start.json; the genre names are the crates in data/must-haves.json.
const TSK='going-gold.start',TS_MAX=5,TS_DEC=[['60s',"’60s & before"],['70s','’70s'],['80s','’80s'],['90s','’90s'],['00s','2000s'],['10s','2010s'],['20s','2020s']];
let TS=null,TSD=null,tsLoad=null,tsForce=new URLSearchParams(location.search).get('start')==='1',tsForce2=new URLSearchParams(location.search).get('round2')==='1';// ?round2=1 shows round 2 as the second card, to look at it.
const tsData=()=>tsLoad??=Promise.all([get('start.json').then(d=>{if(d?.subs)TSD=d}),get('starters.json').then(d=>{if(d?.genres)TS_RAW=d.genres})]).catch(()=>{});
// The starter shelf (data/starters.json): well-known records per genre, so someone new sees names they know first (Rob, Dec 20: the cold start had few artists anyone would say they like).
// Each becomes a record the same way critics' picks do (fyPick), with its sub-genres and genre attached; Apple Music finds the cover.
let TS_RAW=null,TS_SHELF=null;const TS_COV='going-gold.start-covers';
// Covers Apple found for starter records are kept in this browser, so the next visit deals them straight away.
function tsCovKeep(){const S=TS_SHELF;if(!S)return;const o=SAFE.get(TS_COV)||{};let n=0;for(const l of Object.values(S))for(const a of l)if(a.start&&a.cover&&o[a.id]!==a.cover){o[a.id]=a.cover;n++}if(n)SAFE.set(TS_COV,o)}
// Before the first deal with picks: the starter records for those genres need covers (no cover, no deal). Up to 3 seconds, only when some are missing.
async function tsReady(){await tsData();const g=[...tsGenres()],S=tsShelf(),need=a=>!a.cover&&!a.noArt,
    // Picks: those genres' starters. Skipped and still unknown: the first two of every genre, so the first cards are names anyone knows.
    l=(g.length?g.flatMap(id=>(S[id]||[]).filter(need)):fyKnown()?[]:[0,1].flatMap(i=>Object.values(S).map(x=>x[i]).filter(a=>a&&need(a)))).slice(0,18);if(!l.length)return;
  await Promise.race([Promise.all([0,1,2].map(i=>fill(l.filter((_,j)=>j%3===i)))).catch(()=>{}),new Promise(r=>setTimeout(r,3000))]);tsCovKeep()}
function tsShelf(){if(TS_SHELF||!TS_RAW||typeof fyPick!=='function')return TS_SHELF||{};TS_SHELF={};const cv=SAFE.get(TS_COV)||{};
  for(const[gid,l]of Object.entries(TS_RAW))TS_SHELF[gid]=l.map(x=>{const a=fyPick({artist:x.artist,title:x.title,date:String(x.year)});if(a.id.startsWith('pk-')&&!a.pick){a.sty=x.sty;a.fg=gid;a.start=gid;a.year=x.year;if(!a.cover&&/^https:\/\/[\w-]+\.mzstatic\.com\//.test(cv[a.id]||''))a.cover=cv[a.id]}return a});return TS_SHELF}
const tsGenres=()=>new Set(SAFE.get(TSK)?.g||[]);
// What the starter shelf adds to Discover: the genres picked; or, for someone we know nothing about who skipped, every genre.
function tsPool(){if(!TS_RAW){tsData();return[]}const S=tsShelf(),g=tsGenres();if(g.size)return[...g].flatMap(id=>S[id]||[]);return fyKnown()?[]:Object.values(S).flat()}
// When we know enough to stop asking (Rob, Dec 20, "10 feels soft"): any one of
// 25 albums from playlists (counted in albums, not playlists), 25 records owned, wanted or picked (Discogs and Unsaved),
// or 25 strong yeses (those records plus 10-second listens and shares, m.ny) that reach at least 3 sub-genres, so we know the shape, not one corner.
// Rob, Dec 20: a collection can undersell someone's taste (what you buy isn't all you like). So enough records only skips the start screen;
// being "known" also takes at least 3 sub-genres, counted across everything Discover has learned (records, swipes, listens). Someone with plenty
// of records in one corner gets round 2 once, as "Anything else you spin?", with genres they haven't shown yet.
const TS_ALB=25,TS_REC=25,TS_YES=25,TS_SPREAD=3;
const tsEnough=()=>dg2().length>=TS_ALB||tasteN()>=TS_REC||tasteN()+(flipMem().ny||0)>=TS_YES;
const tsSpread=()=>{try{fyT=null;return[...fyTaste().sty].filter(([k,v])=>v>=1&&!FY_BROAD.has(k)).length}catch{return 0}};
const tsKnown=()=>tsEnough()&&tsSpread()>=TS_SPREAD;
const tsName=id=>crates.find(c=>c.id===id)?.name||id;
// New to Discover: nothing to go on yet, and they haven't answered (or skipped) this screen.
function tsNeed(){if(tsForce)return true;if(SAFE.get(TSK)||tsEnough())return false;const m=flipMem();return!Object.keys(m.a||{}).length&&!Object.keys(m.s||{}).length&&!(m.pile||[]).length}
function tsDraw(){if(!TSD){tsData().then(()=>{if(room==='flip')fdDraw()});return body('<h2 class="sr">Home</h2><div class="ts"><p class="tsload">One moment</p></div>','fdpage')}
  TS??={g:[],s:[],e:[],more:false};const top=TSD.top.filter(id=>crates.some(c=>c.id===id)),rest=crates.filter(c=>c.five&&!top.includes(c.id)).map(c=>c.id),
    full=TS.g.length>=TS_MAX,chip=(k,v,label,on,off)=>`<button type="button" class="tsc${on?' on':''}" data-ts="${k}" data-v="${esc(v)}" aria-pressed="${on}"${off?' aria-disabled="true"':''}>${esc(label)}</button>`,
    gch=id=>chip('g',id,tsName(id),TS.g.includes(id),full&&!TS.g.includes(id)),shown=[...top,...(TS.more?rest:TS.g.filter(id=>rest.includes(id)))];
  body(`<h2 class="sr">Home</h2><div class="ts" id="ts"><div class="tsin">
    <h3 class="tsh">What do you spin?</h3><p class="tsp">Tap a few, and your first records will fit. Your swipes take it from there.</p>
    <section class="tsg"><h4>Genres <small>${TS.g.length?`${TS.g.length} of ${TS_MAX}`:`pick up to ${TS_MAX}`}</small></h4><div class="tscs">${shown.map(gch).join('')}${TS.more?'':`<button type="button" class="tsc tsmore" data-ts="more">More genres</button>`}</div>
    ${TS.g.map(id=>`<div class="tssub"><p><b>${esc(tsName(id))}</b>: any favorites?</p><div class="tscs">${(TSD.subs[id]||[]).map(([l])=>chip('s',id+'|'+l,l,TS.s.includes(id+'|'+l))).join('')}</div></div>`).join('')}</section>
    <section class="tsg"><h4>Decades <small>pick any</small></h4><div class="tscs">${TS_DEC.map(([k,l])=>chip('e',k,l,TS.e.includes(k))).join('')}</div></section></div>
    <div class="tsbar"><button type="button" class="btn tsgo" data-ts="go"${TS.g.length?'':' disabled'}>${TS.g.length?'Start digging':'Pick a genre to start'}</button><button type="button" class="lk tsskip" data-ts="skip">Skip, show me anything</button></div></div>`,'fdpage')}
// What the picks teach, on the same dials a swipe turns (flipMem: g genre, s styles, e era). A genre counts like a genre "yes" in the genre mix (+2),
// and leans a little toward all of its sub-genres (+0.4 each), so styled records in it rise too. A sub-genre chip counts like two Want its on that style (+1.2).
// A decade counts +1.5. Swipes then add and take away as usual, so a pick is only a head start.
function tsApply(){const m=flipMem();m.g??={};m.s??={};m.e??={};const add=(o,k,v)=>{o[k]=(o[k]||0)+v};
  for(const id of TS.g){add(m.g,id,2);for(const[,st]of TSD.subs[id]||[])for(const s of st)add(m.s,s,.4)}
  for(const k of TS.s){const[id,l]=k.split('|'),x=(TSD.subs[id]||[]).find(y=>y[0]===l);if(x&&TS.g.includes(id))for(const s of x[1])add(m.s,s,1.2)}
  for(const e of TS.e)add(m.e,e,1.5);flipKeep(m);SAFE.set(TSK,{g:TS.g,s:TS.s.filter(k=>TS.g.includes(k.split('|')[0])),e:TS.e,at:Date.now()});fyT=null}
const tsPicks=()=>SAFE.get(TSK)||{};
// Start digging looks up the covers of the first starter records for the genres picked (up to 3 seconds), so the first cards are ready.
async function tsDone(skip){if(skip){SAFE.set(TSK,{skip:1,at:Date.now()});const b=$('#ts .tsskip');if(b)b.textContent='Finding records you’ll know'}else{tsApply();const b=$('#ts .tsgo');if(b){b.disabled=true;b.textContent='Finding records you’ll know'}
    await tsReady()}
  if(skip)await tsReady();TS=null;tsForce=false;if(/[?&]start=1/.test(location.search))history.replaceState(history.state,'',location.pathname);FD=null;fdStart('foryou')}
// Round 2 (Rob, Dec 20): about 15 records in, one card in the feed with sharper chips, built from what they liked so far. Once, and only for someone
// who did the start screen and hasn't reached tsKnown yet. After it, no more chips: swipes do the rest.
const tsR2Due=()=>{const p=SAFE.get(TSK)||{};return!!TSD&&(tsForce2||!!((p.g?.length||p.skip||tsEnough())&&!p.r2&&!tsKnown()))};// Skipped the start screen and still unknown: one offer, later.
function tsR2Seen(){const p=SAFE.get(TSK);if(p&&!p.r2)SAFE.set(TSK,{...p,r2:'seen'})}
function tsR2Opts(){const p=SAFE.get(TSK)||{},picked=new Set((p.s||[]).flatMap(k=>{const[id,l]=k.split('|');return[l.toLowerCase(),...((TSD.subs[id]||[]).find(y=>y[0]===l)?.[1]||[])]})),m=flipMem(),liked=Object.entries(m.s||{}).filter(([s,v])=>v>.5&&!FY_BROAD.has(s)&&!picked.has(s)).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
  const fromSubs=(p.g||[]).flatMap(id=>(TSD.subs[id]||[]).filter(([l])=>!picked.has(l.toLowerCase())).map(([l,st])=>[l,st]));
  // Sub-genres from what they liked lead; the rest of their genres' sub-genres fill in, up to 6. Each chip stands for its Discogs styles.
  const out=[],seen=new Set();for(const s of liked){const hit=fromSubs.find(([,st])=>st.includes(s));const o=hit||[s.replace(/(^|[\s-])\p{L}/gu,c=>c.toUpperCase()),[s]];if(!seen.has(o[0])){seen.add(o[0]);out.push(o)}if(out.length>=6)break}
  for(const o of fromSubs){if(out.length>=6)break;if(!seen.has(o[0])){seen.add(o[0]);out.push(o)}}
  const eras=Object.entries(m.e||{}).sort((a,b)=>b[1]-a[1]).slice(0,2).filter(x=>x[1]>.5).map(x=>x[0]);return{subs:out,eras}}
// Broaden: for someone who never did round 1 (plenty of records, but in one corner): genres they haven't shown, the popular ones first.
function tsR2Wide(){const T=fyTaste(),G=[...T.gen].filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>x[0]),order=[...TSD.top,...crates.filter(c=>c.five).map(c=>c.id)];
  return[...new Set(order)].filter(id=>!G.includes(id)&&crates.some(c=>c.id===id)).slice(0,8).map(id=>[tsName(id),(TSD.subs[id]||[]).flatMap(x=>x[1]).map(st=>[st,.4]),id])}
function tsR2Slide(x){const p=SAFE.get(TSK)||{},wide=!p.g?.length,sk=wide&&p.skip&&!tsEnough(),o=wide?{subs:tsR2Wide(),eras:[]}:tsR2Opts();TS2={subs:o.subs,s:[],e:[],wide};
  return`<section class="fds fdmsg ts2" data-k="${x.k}"><div class="fdcard ts2c" id="ts2"><h3>${sk?'Want sharper picks?':wide?'Anything else you spin?':'Getting closer'}</h3><p>${sk?'Tap a few genres you’re into, and the next records follow.':wide?'Your records show one side of you. Tap any others you’re into.':'From what you’ve liked so far. Tap any that fit.'}</p>
  <div class="tscs">${o.subs.map(([l],i)=>`<button type="button" class="tsc" data-t2="s" data-v="${i}" aria-pressed="false">${esc(l)}</button>`).join('')}</div>
  <p class="ts2d">Decades${o.eras.length?`: mostly ${o.eras.map(e=>TS_DEC.find(d=>d[0]===e)?.[1]).join(' and ')} so far`:''}</p><div class="tscs">${TS_DEC.map(([k,l])=>`<button type="button" class="tsc" data-t2="e" data-v="${k}" aria-pressed="false">${esc(l)}</button>`).join('')}</div>
  <div class="ctl"><button type="button" class="btn tsgo" data-t2="go">Done</button><button type="button" class="lk tsskip" data-t2="no">Not now</button></div></div></section>`}
let TS2=null;
// Round 2's taps count the same as the start screen's: a sub-genre +1.2 on its styles, a decade +1.5.
function tsR2Done(go){const p=SAFE.get(TSK)||{},c=$('#ts2');if(go&&TS2){const m=flipMem();m.s??={};m.e??={};m.g??={};for(const i of TS2.s){const x=TS2.subs[i];if(!x)continue;if(TS2.wide){m.g[x[2]]=(m.g[x[2]]||0)+2;for(const[st,w]of x[1])m.s[st]=(m.s[st]||0)+w}else for(const st of x[1])m.s[st]=(m.s[st]||0)+1.2}for(const e of TS2.e)m.e[e]=(m.e[e]||0)+1.5;flipKeep(m);fyT=null}
  SAFE.set(TSK,{...p,r2:go?'done':'no',r2s:go?(TS2?.s||[]).map(i=>TS2.subs[i]?.[0]).filter(Boolean):[],r2e:go?TS2?.e||[]:[]});if(c)c.innerHTML=`<h3>${go?'Got it':'No problem'}</h3><p>${go?'Sharper picks from here on. Swipe up.':'Your swipes will keep tuning it. Swipe up.'}</p>`}
drawer.addEventListener('click',e=>{const b=e.target.closest?.('[data-t2]');if(!b||!b.closest('#ts2'))return;e.preventDefault();e.stopPropagation();const k=b.dataset.t2,v=b.dataset.v;
  if(k==='go')return tsR2Done(1);if(k==='no')return tsR2Done(0);if(!TS2)return;const on=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',on);b.classList.toggle('on',on);
  const L=k==='s'?TS2.s:TS2.e,x=k==='s'?+v:v;if(on)L.push(x);else L.splice(L.indexOf(x),1)});
drawer.addEventListener('click',e=>{const b=e.target.closest?.('[data-ts]');if(!b||!b.closest('#ts')||!TS)return;e.preventDefault();const k=b.dataset.ts,v=b.dataset.v,y=scrollY,box=$('#ts .tsin')?.scrollTop||0;
  if(k==='go')return TS.g.length&&tsDone();if(k==='skip')return tsDone(1);if(k==='more')TS.more=true;
  else if(k==='g'){if(TS.g.includes(v)){TS.g=TS.g.filter(x=>x!==v);TS.s=TS.s.filter(x=>!x.startsWith(v+'|'))}else if(TS.g.length<TS_MAX)TS.g.push(v);else return}
  else if(k==='s')TS.s=TS.s.includes(v)?TS.s.filter(x=>x!==v):[...TS.s,v];else if(k==='e')TS.e=TS.e.includes(v)?TS.e.filter(x=>x!==v):[...TS.e,v];
  tsDraw();tsSize();scrollTo(0,y);const i=$('#ts .tsin');if(i)i.scrollTop=box;$(`#ts [data-ts="${k}"][data-v="${CSS.escape(v||'')}"]`)?.focus({preventScroll:true})});
// Fills the space between the top bar and the tab bar, like the feed, so Start digging sits in thumb reach.
function tsSize(){const t=$('#ts');if(!t)return;const bot=[...document.querySelectorAll('nav[aria-label="Browse"],#mini[data-on]')].map(e=>e.getBoundingClientRect()).filter(b=>b.height&&b.top>innerHeight/2).reduce((m,b)=>Math.max(m,innerHeight-b.top),0);t.style.setProperty('--tsh',Math.max(420,innerHeight-t.getBoundingClientRect().top-bot-8)+'px');t.style.height='var(--tsh)'}
addEventListener('resize',()=>$('#ts')&&tsSize());
