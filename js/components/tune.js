// Tune your taste (Rob, Dec 20): like Instagram's "Your algorithm" screen, for records. It is the top of the Taste profile, and the Tune button on
// top of Discover's cards opens the same panel in a sheet, so you can adjust while you swipe. Built once (tuPanel), used in both places.
// The one rule (docs/discover-signals.md): "More of" shows it a lot more, "Less of" mostly stops it, and either holds until you change it.
// Your swipes keep learning on top. Nothing gets wiped: Start over is still a small link on the Taste profile.
// What you can tune: a genre (the 27 genre crates), a sub-genre (the start screen's chips, data/start.json), a Discogs style, a decade, or an artist.
// The chips Discover already sees come from fyTaste (swipes, records, listens), strongest first. Chips you set yourself carry a pencil.
const TUK='going-gold.tune',TU_MORE=2.5,TU_ART_UP=5,TU_EACH=1.5,TU_CAP=3.5;
// Picks from the start screen (taste-start.js) show here as More of chips too (Rob, Dec 20: "the ones I picked in Discover didn't show up"), until you remove them.
const tuStart=()=>{if(typeof tsPicks!=='function'||!TSD)return[];const p=tsPicks(),g=p.g||[];return[...g.map(id=>({t:'g',v:id,l:tsName(id)})),
  ...(p.s||[]).map(k=>{const[id,l]=k.split('|'),x=(TSD.subs[id]||[]).find(y=>y[0]===l);return x&&{t:'s',v:k,l,st:x[1]}}).filter(Boolean),...(p.e||[]).map(e=>({t:'e',v:e,l:tuDec(e)})),
  ...[...(p.a||[]),...(p.add||[]).map(x=>x?.artist)].filter(Boolean).map(n=>({t:'a',v:norm(n),l:n}))]};// Artists tapped or added on the start screen show here too (Rob, Dec 20: that's the taste profile).
let TU_C=null;const tuGet=()=>{const ts=typeof TSK==='string'?localStorage.getItem(TSK)||'':'';if(!TU_C||TU_C.ts!==ts||!TU_C.ok){const t=SAFE.get(TUK)||{},off=new Set(t.off||[]),have=new Set([...(t.more||[]),...(t.less||[])].map(tuId));
    TU_C={more:[...t.more||[],...tuStart().filter(x=>!have.has(tuId(x))&&!off.has(tuId(x)))],less:t.less||[],off:[...off],ts,ok:!!TSD||!ts}}return{more:[...TU_C.more],less:[...TU_C.less],off:[...TU_C.off]}};// Read once, kept until a change.
const tuId=x=>x.t+':'+x.v,tuCap=s=>s.replace(/(^|[\s-])\p{L}/gu,c=>c.toUpperCase());
function tuSave(t){SAFE.set(TUK,{more:t.more,less:t.less,off:t.off||[],at:Date.now()});TU_C=null;fyT=null;TU.dirty=1;
  // Changed on the Taste profile (Rob, Dec 20: "tuning doesn't take hold"): the records Discover had lined up are dropped, so Home deals fresh ones when you go back.
  if(typeof FD!=='undefined'&&FD?.l){clearTimeout(TU.ft);TU.ft=setTimeout(tuFeed,400)}}
// About 1 record in 3 comes from what you asked for more of, when there are any (the same idea as the new-music slot), so a change shows right away.
const TU_SHARE=.34;function tuSlot(){if(!tuGet().more.length)return false;fl.tacc=(fl.tacc||0)+TU_SHARE;if(fl.tacc>=1){fl.tacc-=1;return true}return false}
// Put x in one list (or neither), never both.
function tuPut(x,where){const t=tuGet(),id=tuId(x);t.off=t.off.filter(k=>k!==id);if(!where&&tuStart().some(y=>tuId(y)===id))t.off.push(id);t.more=t.more.filter(y=>tuId(y)!==id);t.less=t.less.filter(y=>tuId(y)!==id);if(where)t[where].push({t:x.t,v:x.v,l:x.l,...x.st?{st:x.st}:{}});tuSave(t);if(where==='more'&&x.t==='a')tuArt(x)}
// Does a record match a tuned chip?
function tuHit(a,x){if(x.t==='g')return fl?.G?.(a)===x.v||a.start===x.v;if(x.t==='e')return fyEra(a)===x.v;if(x.t==='a')return norm(a.artist)===x.v;const st=fyStyles(a);return(x.st||[x.v]).some(s=>st.includes(s))}
// For you: Less of keeps those records out (unless nothing else is left), More of lifts them (tuLift, added to a record's score in fyNext).
function tuKeep(L){const l=tuGet().less;if(!l.length)return L;const k=L.filter(a=>!l.some(x=>tuHit(a,x)));return k.length?k:L}
// An artist you asked for counts more (TU_ART_UP): their records carry no styles here, so a style lift alone would leave them behind.
function tuLift(a){const h=tuGet().more.filter(x=>tuHit(a,x));if(!h.length)return 0;return Math.min(TU_CAP+3,(h.some(x=>x.t==='a')?TU_ART_UP:TU_MORE)+TU_EACH*(h.length-1))}
// How many of your More of chips a record matches. Pop and 2000s both picked: a 2000s pop record beats a 2000s emo record.
const tuHits=a=>tuGet().more.filter(x=>tuHit(a,x)).length;
// The tune slot takes your More of chips in turn (pop, then the '90s, then Brand New…), so each one you asked for shows up, not only the ones your swipes already favor.
// Within a turn the best-scoring match wins, and a record that matches more of your chips scores higher, so pop + the '90s leans to '90s pop.
function tuRound(L){const m=tuGet().more;if(!m.length)return[];for(let k=0;k<m.length;k++){const j=((fl.tri||0)+k)%m.length,i=m.length-1-j,hit=L.filter(a=>tuHit(a,m[i]));if(hit.length){fl.tri=j+1;return hit}}return[]}// Newest chip first, so what you just added shows up on the next turn.
// More of a genre (or one of its sub-genres) brings that genre's starter shelf into the pool, so there are records to show.
function tuPool(){const t=tuGet(),g=new Set(t.more.map(x=>x.t==='g'?x.v:x.t==='s'?x.v.split('|')[0]:'').filter(Boolean)),S=g.size&&typeof tsShelf==='function'?tsShelf():{};
  return[...[...g].flatMap(id=>S[id]||[]),...t.more.filter(x=>x.t==='a').flatMap(x=>tuArt(x))]}
// More of an artist (Rob, Dec 20: "searched Brand New and it didn't come up"): any artist on Apple Music can be added, and their albums join the pool.
// Albums come from Apple's free catalog (no key), the same way the record store finds one, and are kept for this visit.
const TU_ART=new Map(),TU_WAIT=new Map();
// Albums come from Apple first; if Apple turns the browser away (it limits busy browsers), from the site's own Spotify search.
const tuSp=q=>typeof fetch!=='function'?Promise.resolve([]):fetch('/api/albums?v=2&q='+encodeURIComponent(q)).then(r=>r.ok?r.json():null).then(d=>d?.albums||[]).catch(()=>[]);
function tuArt(x){if(TU_ART.has(x.v))return TU_ART.get(x.v);if(!TU_WAIT.has(x.v)){const done=out=>{TU_ART.set(x.v,out);fyT=null},
    sp=()=>tuSp(x.l).then(l=>{const out=[],seen=new Set();for(const r of l){if(r.ep||norm(r.artist.split(', ')[0])!==x.v||(r.n&&r.n<5))continue;const a=typeof stockX==='function'&&stockX(r);if(a&&!seen.has(a.id)){seen.add(a.id);out.push(a)}if(out.length>=12)break}done(out)});
  TU_WAIT.set(x.v,(typeof apple==='function'?apple('search?entity=album&attribute=artistTerm&limit=40&term='+encodeURIComponent(x.l)):Promise.reject()).then(l=>{
    const out=[],seen=new Set();for(const r of l||[]){if(norm(r.artistName)!==x.v||/ - (single|ep)$/i.test(r.collectionName||'')||(r.trackCount||0)<5)continue;const a=stock(r);if(a&&!seen.has(a.id)){seen.add(a.id);out.push(a)}if(out.length>=12)break}
    return out.length?done(out):sp()}).catch(sp))}return[]}
const tuArtReady=()=>Promise.all([...TU_WAIT.values()])

// Discogs style -> the start screen's sub-genre chip it belongs to, so "post-hardcore" shows as the Post-hardcore chip.
let TU_IDX=null;function tuIdx(){if(TU_IDX||!TSD)return TU_IDX||new Map();TU_IDX=new Map();for(const[g,l]of Object.entries(TSD.subs))for(const[lab,st]of l)for(const s of st)if(!TU_IDX.has(s))TU_IDX.set(s,{t:'s',v:g+'|'+lab,l:lab,st});return TU_IDX}
const tuDec=k=>TS_DEC.find(d=>d[0]===k)?.[1]||k;
// What Discover already sees in you, strongest first: up to 6 sub-genres or styles, then your strongest decade.
function tuSeen(){let T;try{fyT=null;T=fyTaste()}catch{T=tuLite()}const I=tuIdx(),out=[],have=new Set();
  for(const[k]of[...T.sty].filter(([k,v])=>v>=1&&!FY_BROAD.has(k)).sort((a,b)=>b[1]-a[1])){const x=I.get(k)||{t:'y',v:k,l:tuCap(k),st:[k]};if(!have.has(x.l.toLowerCase())){have.add(x.l.toLowerCase());out.push(x)}if(out.length>=6)break}
  const e=[...T.era].filter(([k,v])=>v>=2&&TS_DEC.some(d=>d[0]===k)).sort((a,b)=>b[1]-a[1])[0];if(e)out.push({t:'e',v:e[0],l:tuDec(e[0])});return out}
// Before Home has opened this visit (fyTaste needs it), the same dials straight from what's kept in this browser: swipes plus records you own.
function tuLite(){const m=flipMem(),sty=new Map(Object.entries(m.s||{})),era=new Map(Object.entries(m.e||{}));for(const a of mine||[]){for(const s of fyStyles(a))sty.set(s,(sty.get(s)||0)+fyW(s));const e=fyEra(a);if(e)era.set(e,(era.get(e)||0)+.5)}return{sty,era}}
// Nearby sub-genres you haven't shown yet, from the genres you lean to: the "+" chips. Up to 3.
function tuNear(shown){const t=tuGet(),g=[...new Set([...shown,...t.more].map(x=>x.t==='s'?x.v.split('|')[0]:x.t==='g'?x.v:'').filter(Boolean))],seen=new Set([...shown,...t.more,...t.less].map(x=>x.l.toLowerCase())),out=[];
  for(const id of g)for(const[lab,st]of TSD?.subs?.[id]||[])if(out.length<3&&!seen.has(lab.toLowerCase())){seen.add(lab.toLowerCase());out.push({t:'s',v:id+'|'+lab,l:lab,st})}return out}
// "Lately you've been into post-hardcore, emo and 2000s records."
function tuLine(seen){const s=seen.filter(x=>x.t!=='e').slice(0,2).map(x=>x.l.toLowerCase().replace(/-/g,'\u2011')),e=seen.find(x=>x.t==='e'),l=[...s,...e?[tuDec(e.v)+' records']:[]];
  return l.length?`Lately you’ve been into ${l.length>1?l.slice(0,-1).join(', ')+' and '+l[l.length-1]:l[0]}`:'Swipe a few records and this fills in. Or add what you’re into.'}

const TU={dirty:0,menu:null,add:null};
const TU_PEN=SV('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>'),TU_PLUS=SV('<path d="M12 5v14M5 12h14"/>'),TU_ICO=SV('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>');
const tuChip=(x,k,cls='')=>`<button type="button" class="tuc ${cls}" data-tu="${k}" data-id="${esc(tuId(x))}">${cls.includes('mine')?TU_PEN:cls.includes('sug')?TU_PLUS:''}<span>${esc(x.l)}</span></button>`;
// The panel on the Taste profile page (Discover's Tune button opens that page).
function tuPanel(){if(!TSD){tsData().then(tuDraw);return'<div class="tu" data-tupanel><p class="tus">One moment</p></div>'}const t=tuGet(),off=new Set([...t.more,...t.less].map(x=>x.l.toLowerCase())),
    seen=tuSeen(),shown=seen.filter(x=>!off.has(x.l.toLowerCase())),near=tuNear(seen);TU.list=new Map([...seen,...t.more,...t.less,...near].map(x=>[tuId(x),x]));
  return`<div class="tu" data-tupanel><p class="tuh">${esc(tuLine(seen.filter(x=>!t.less.some(y=>y.l.toLowerCase()===x.l.toLowerCase()))))}</p>
    <section class="tug"><h4>What you want more of</h4><p class="tus">From your swipes, records and listens. Tap one to change it.</p>
    <div class="tucs">${shown.map(x=>tuChip(x,'pick')).join('')}${t.more.map(x=>tuChip(x,'pick','mine')).join('')}${near.map(x=>tuChip(x,'near','sug')).join('')}<button type="button" class="tuc sug" data-tu="add" data-v="more">${TU_PLUS}<span>Add</span></button></div></section>
    <section class="tug"><h4>What you want less of</h4>${t.less.length?'':'<p class="tus">Nothing yet. Add a style, decade or artist you’d rather skip.</p>'}
    <div class="tucs">${t.less.map(x=>tuChip(x,'pick','mine')).join('')}<button type="button" class="tuc sug" data-tu="add" data-v="less">${TU_PLUS}<span>Add</span></button></div></section></div>`}
function tuDraw(){const py=scrollY;document.querySelectorAll('[data-tupanel]').forEach(p=>p.outerHTML=tuPanel());if(scrollY!==py)scrollTo(0,py)}

// One small sheet for a chip: More of this, Less of this, or Remove (back to what your swipes say).
function tuMenu(id){const x=TU.list?.get(id);if(!x)return;const t=tuGet(),w=t.more.some(y=>tuId(y)===id)?'more':t.less.some(y=>tuId(y)===id)?'less':'';TU.menu=x;
  const d=tuDlg('tumenu');d.innerHTML=`<form method="dialog" class="tum"><h3>${esc(x.l)}</h3><p>${w==='more'?`You asked for more of this. Records with it show up a lot more.${x.t==='a'?` ${TU_ART.has(x.v)?TU_ART.get(x.v).length+' of their albums are in Discover.':'Looking up their albums.'}`:''}`:w==='less'?'You asked for less of this. Records with it mostly stop showing.':'Discover picked this up from your swipes, records and listens.'}</p>
    <div class="tumb">${w!=='more'?'<button type="button" class="btn tugo" data-tum="more">More of this</button>':''}${w!=='less'?'<button type="button" class="btn tuo" data-tum="less">Less of this</button>':''}${w?'<button type="button" class="btn tuo" data-tum="">Remove</button>':''}<button type="submit" class="lk tux">Close</button></div></form>`;
  if(!d.open)d.showModal()}
function tuDlg(id){let d=document.getElementById(id);if(!d){d=document.createElement('dialog');d.id=id;d.className='tudlg';document.body.append(d);d.addEventListener('click',e=>{if(e.target===d)d.close()})}return d}

// Add: type anything (a style, a decade or an artist), or tap through genres and their sub-genres like the start screen. Same chip look, same data.
// It's a view on the Taste profile page itself, not a sheet over it (Rob, Dec 20: on iPhone the keyboard and an overlay fought, so typing did nothing). Back returns to the profile where you were.
function tuAddOpen(where){const pg=document.getElementById('tprof');if(!pg)return;TU.add={where,q:'',g:'',on:new Map(),y:scrollY};document.getElementById('tuaddp')?.remove();
  pg.insertAdjacentHTML('afterbegin','<div id="tuaddp" class="tuaddp"></div>');pg.classList.add('tuadding');tuAddDraw();scrollTo(0,0)}
function tuAddClose(){const y=TU.add?.y||0;TU.add=null;document.getElementById('tuaddp')?.remove();document.getElementById('tprof')?.classList.remove('tuadding');tuDraw();scrollTo(0,y)}
let TU_ALL=null;// Everything you can type: sub-genres, genres, decades, Discogs styles and artists Discover can deal.
function tuAll(){if(TU_ALL)return TU_ALL;const m=new Map(),put=x=>{const k=x.l.toLowerCase();if(!m.has(k))m.set(k,x)};
  for(const[g,l]of Object.entries(TSD.subs))for(const[lab,st]of l)put({t:'s',v:g+'|'+lab,l:lab,st});for(const c of crates.filter(c=>c.five))put({t:'g',v:c.id,l:c.name});for(const[k,l]of TS_DEC)put({t:'e',v:k,l});
  const P=typeof fyPool==='function'?[...fyPool('foryou')]:[];for(const a of P)for(const s of fyStyles(a))if(!FY_BROAD.has(s))put({t:'y',v:s,l:tuCap(s),st:[s]});
  for(const a of P)if(a.artist)put({t:'a',v:norm(a.artist),l:a.artist,k:'artist'});return TU_ALL=[...m.values()]}
const tuKind=x=>x.t==='a'?'Artist':x.t==='e'?'Decade':x.t==='g'?'Genre':'Style';
function tuAddDraw(){const A=TU.add,d=document.getElementById('tuaddp');if(!A||!d)return;const q=A.q.trim().toLowerCase(),on=x=>A.on.has(tuId(x)),
    top=TSD.top.filter(id=>crates.some(c=>c.id===id)),G=[...top,...crates.filter(c=>c.five&&!top.includes(c.id)).map(c=>c.id)],gch=id=>({t:'g',v:id,l:tsName(id)}),
    chip=x=>`<button type="button" class="tsc${on(x)?' on':''}" data-tua="${esc(tuId(x))}" aria-pressed="${on(x)}">${esc(x.l)}</button>`;
  if(q.length>=2&&A.aq!==q){A.aq=q;clearTimeout(A.at);A.at=setTimeout(()=>tuArtFind(q),250)}
  const hits=q.length>=2?[...tuAll(),...(A.art?.q===q?A.art.l:[])].filter((x,i,l)=>x.l.toLowerCase().includes(q)&&l.findIndex(y=>tuId(y)===tuId(x))===i).sort((a,b)=>(b.l.toLowerCase()===q)-(a.l.toLowerCase()===q)||(b.l.toLowerCase().startsWith(q))-(a.l.toLowerCase().startsWith(q))||(a.t==='a')-(b.t==='a')).slice(0,12):[];
  TU.pool=new Map([...hits,...G.map(gch),...(A.g?(TSD.subs[A.g]||[]).map(([l,st])=>({t:'s',v:A.g+'|'+l,l,st})):[]),...TS_DEC.map(([v,l])=>({t:'e',v,l})),...A.on.values()].map(x=>[tuId(x),x]));
  // The box you type in is drawn once and never redrawn (Rob, Dec 20: search didn't work on iPhone, where redrawing a box mid-typing drops the keyboard). Only the results and the button change.
  if(!d.querySelector('.tua')){d.innerHTML=`<div class="tua"><div class="tuat"><button type="button" class="lk tuback" data-tua="x">‹ Taste profile</button><span class="tuabar"></span></div><h2>${A.where==='less'?'Add to what you want less of':'Add to what you want more of'}</h2>
    <input class="tuq" type="search" placeholder="Type a style, decade or artist" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"><div class="tuab"></div></div>`;d.querySelector('.tuq').value=A.q}
  d.querySelector('.tuab').innerHTML=q.length>=2?`<div class="tuhits">${hits.length?hits.map(x=>`<button type="button" class="tuhit${on(x)?' on':''}" data-tua="${esc(tuId(x))}" aria-pressed="${on(x)}"><span>${esc(x.l)}</span><small>${tuKind(x)}</small></button>`).join(''):(A.art?.q===q?'<p class="tus">Nothing by that name yet. Try a genre, style or another spelling.</p>':'<p class="tus">Looking…</p>')}</div>`:
    `<h4>Genres</h4><div class="tscs">${G.map(id=>chip(gch(id))).join('')}</div>${A.g?`<div class="tssub"><p><b>${esc(tsName(A.g))}</b>: any in particular?</p><div class="tscs">${(TSD.subs[A.g]||[]).map(([l,st])=>chip({t:'s',v:A.g+'|'+l,l,st})).join('')}</div></div>`:''}
    <h4>Decades</h4><div class="tscs">${TS_DEC.map(([v,l])=>chip({t:'e',v,l})).join('')}</div>`;
  d.querySelector('.tuabar').innerHTML=`<button type="button" class="btn tugo" data-tua="go"${A.on.size?'':' disabled'}>${A.on.size?`Add ${A.on.size}`:'Add'}</button>`}
// Artists by that name on Apple Music (or Spotify, when Apple says no), for the typed search. Only the results redraw, if the words haven't changed.
function tuArtFind(q){const put=l=>{const A=TU.add;if(!A||A.q.trim().toLowerCase()!==q)return;A.art={q,l};tuAddDraw()},
    sp=()=>tuSp(q).then(l=>{const m=new Map();for(const r of l)for(const n of String(r.artist||'').split(', '))if(n&&n.toLowerCase().includes(q)&&!m.has(norm(n)))m.set(norm(n),{t:'a',v:norm(n),l:n});put([...m.values()].slice(0,6))});
  (typeof apple==='function'?apple('search?entity=musicArtist&limit=6&term='+encodeURIComponent(q)):Promise.reject()).then(l=>{const r=(l||[]).filter(r=>r.artistName).map(r=>({t:'a',v:norm(r.artistName),l:r.artistName}));return r.length?put(r):sp()}).catch(sp)}
function tuAddDone(){const A=TU.add;if(!A?.on.size)return;for(const x of A.on.values())tuPut(x,A.where);tuAddClose()}

// Discover's Tune button opens the Taste profile page, with a way back to Discover at the top (Rob, Dec 20: one taste profile, its own page, not a sheet).
function tuOpen(){TU.from='discover';enter('taste');scrollTo(0,0)}
function tuBack(){TU.from='';if(TU.add)tuAddClose();if(TU.at&&history.length===TU.at+1){TU.at=0;return history.back()}TU.at=0;location.href='/discover'}
// Records Discover had lined up are dropped and dealt again with the new taste, whether Discover is on screen or not.
async function tuFeed(){TU.dirty=0;tuPool();await Promise.race([tuArtReady(),new Promise(r=>setTimeout(r,3000))]).catch(()=>{});if(!FD?.l)return;if(!FD.el?.isConnected){fyT=null;for(const x of FD.l.splice(FD.i+1))if(x.a)fl?.done?.delete(x.a.id);return}fyT=null;const drop=FD.l.splice(FD.i+1);for(const x of drop){if(x.a)fl.done?.delete(x.a.id);FD.el.querySelector(`[data-k="${x.k}"]`)?.remove()}fdAdd(fdMore(6))}

document.addEventListener('click',e=>{const b=e.target.closest?.('[data-tu],[data-tum],[data-tua],[data-tuopen]');if(!b)return;
  if(b.hasAttribute('data-tuopen')){e.preventDefault();e.stopPropagation();TU.at=history.length;tuOpen();
    // The taste card's Add your own opens the page with its Add box already up (taste-card.js).
    if(b.dataset.tuopen==='add'){let n=0;const go=()=>document.getElementById('tprof')?tuAddOpen('more'):n++<40&&setTimeout(go,50);go()}return}
  if(b.dataset.tum!==undefined){const x=TU.menu,d=tuDlg('tumenu');if(x){tuPut(x,b.dataset.tum);tuDraw()}return d.close()}
  if(b.dataset.tua!==undefined){e.preventDefault();const A=TU.add,k=b.dataset.tua;if(!A)return;if(k==='x')return tuAddClose();if(k==='go')return tuAddDone();
    const x=TU.pool?.get(k);if(!x)return;if(A.on.has(k))A.on.delete(k);else A.on.set(k,x);if(x.t==='g')A.g=A.on.has(k)?x.v:A.g===x.v?'':A.g;tuAddDraw();if(x.t==='g'&&A.on.has(k))document.querySelector('#tuaddp .tssub')?.scrollIntoView({block:'nearest',behavior:'smooth'});return}
  const k=b.dataset.tu;e.preventDefault();if(k==='back')return tuBack();if(k==='add')return tuAddOpen(b.dataset.v);
  if(k==='near'){const x=TU.list?.get(b.dataset.id);if(x){tuPut(x,'more');tuDraw()}return}if(k==='pick')return tuMenu(b.dataset.id)});
document.addEventListener('input',e=>{if(!e.target.matches?.('#tuaddp .tuq')||!TU.add)return;TU.add.q=e.target.value;tuAddDraw()});
// Artists you asked for more of: their albums are looked up soon after the page opens, so Discover's first cards can include them.
setTimeout(()=>{try{tuPool()}catch{}},1500);
