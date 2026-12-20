// The start screen in Discover (Rob, Dec 20): someone new taps a few genres, sub-genres and decades before their first record, so the first records fit.
// Tap only, no typing, and Skip is always there. It shows once, to people Discover knows nothing about yet: no playlist, no Discogs records,
// under 10 records owned or wanted, and no swipes. /discover?start=1 shows it again (and Taste profile links there), so anyone can redo it.
// The one rule (docs/discover-signals.md): every tap here and every swipe after turns the same dials: genre, sub-genre (Discogs styles) and decade.
// What each tap adds is in tsApply. Genres and sub-genre chips come from data/start.json; the genre names are the crates in data/must-haves.json.
const TSK='going-gold.start',TS_MAX=3,TS_DEC=[['60s',"’60s & before"],['70s','’70s'],['80s','’80s'],['90s','’90s'],['00s','2000s'],['10s','2010s'],['20s','2020s']];
let TS=null,TSD=null,tsLoad=null,tsForce=new URLSearchParams(location.search).get('start')==='1';
const tsData=()=>tsLoad??=get('start.json').then(d=>{if(d?.subs)TSD=d}).catch(()=>{});
const tsName=id=>crates.find(c=>c.id===id)?.name||id;
// New to Discover: nothing to go on yet, and they haven't answered (or skipped) this screen.
function tsNeed(){if(tsForce)return true;if(SAFE.get(TSK)||tasteOK())return false;const m=flipMem();return!Object.keys(m.a||{}).length&&!Object.keys(m.s||{}).length&&!(m.pile||[]).length}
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
function tsDone(skip){if(skip)SAFE.set(TSK,{skip:1,at:Date.now()});else tsApply();TS=null;tsForce=false;if(/[?&]start=1/.test(location.search))history.replaceState(history.state,'',location.pathname);FD=null;fdStart('foryou')}
drawer.addEventListener('click',e=>{const b=e.target.closest?.('[data-ts]');if(!b||!b.closest('#ts')||!TS)return;e.preventDefault();const k=b.dataset.ts,v=b.dataset.v,y=scrollY,box=$('#ts .tsin')?.scrollTop||0;
  if(k==='go')return TS.g.length&&tsDone();if(k==='skip')return tsDone(1);if(k==='more')TS.more=true;
  else if(k==='g'){if(TS.g.includes(v)){TS.g=TS.g.filter(x=>x!==v);TS.s=TS.s.filter(x=>!x.startsWith(v+'|'))}else if(TS.g.length<TS_MAX)TS.g.push(v);else return}
  else if(k==='s')TS.s=TS.s.includes(v)?TS.s.filter(x=>x!==v):[...TS.s,v];else if(k==='e')TS.e=TS.e.includes(v)?TS.e.filter(x=>x!==v):[...TS.e,v];
  tsDraw();tsSize();scrollTo(0,y);const i=$('#ts .tsin');if(i)i.scrollTop=box;$(`#ts [data-ts="${k}"][data-v="${CSS.escape(v||'')}"]`)?.focus({preventScroll:true})});
// Fills the space between the top bar and the tab bar, like the feed, so Start digging sits in thumb reach.
function tsSize(){const t=$('#ts');if(!t)return;const bot=[...document.querySelectorAll('nav[aria-label="Browse"],#mini[data-on]')].map(e=>e.getBoundingClientRect()).filter(b=>b.height&&b.top>innerHeight/2).reduce((m,b)=>Math.max(m,innerHeight-b.top),0);t.style.setProperty('--tsh',Math.max(420,innerHeight-t.getBoundingClientRect().top-bot-8)+'px');t.style.height='var(--tsh)'}
addEventListener('resize',()=>$('#ts')&&tsSize());
