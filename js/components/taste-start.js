// The start screen in Discover (Rob, Dec 20): someone new taps a few genres, then artists they like (decades if none), before their first record, so the first records fit.
// Tap first (typing only to add an artist), and Skip is always there. It shows once, to people Discover knows nothing about yet: no playlist, no Discogs records,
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
function tsPool(){if(!TS_RAW){tsData();return[]}const S=tsShelf(),g=tsGenres();if(g.size)return[...g].flatMap(id=>S[id]||[]).concat(tsAdded(),tsSims(),tsOwn());return fyKnown()?[]:Object.values(S).flat()}
// Artists added by search on the start screen: the album that came with each joins the first records (marked tsAdd, so it counts as picked).
let TS_ADDED=null;function tsAdded(){if(TS_ADDED)return TS_ADDED;if(typeof fyPick!=='function')return[];TS_ADDED=(SAFE.get(TSK)?.add||[]).filter(x=>x?.artist&&x.title).map(x=>{const a=fyPick({artist:x.artist,title:x.title,date:String(x.year||'')});if(a.id.startsWith('pk-')&&!a.pick){a.tsAdd=1;a.year=x.year;if(!a.cover&&/^https:\/\/[\w-]+\.mzstatic\.com\//.test(x.cover||''))a.cover=x.cover}return a});return TS_ADDED}
// Similar artists (functions/api/similar.js, Rob Dec 20: the starter shelf alone is far too thin). Each artist tapped or added is looked up the moment
// it's tapped: the artists people who play them also play (ListenBrainz), with up to 3 albums each (Spotify). Those albums join the first records.
const TS_SIMK='going-gold.start-sim',TS_SIMQ=new Map(),tsNap=ms=>new Promise(ok=>setTimeout(ok,ms));let TS_SIMS=null;
// The tapped artists' own albums come from Tune's lookup (tuArt in tune.js), so there's one way to fetch an artist's albums.
const tsOwnOf=n=>typeof tuArt==='function'&&n?tuArt({v:norm(n),l:n}):[];
function tsOwn(){const p=SAFE.get(TSK)||{};return[...(p.a||[]),...(p.add||[]).map(x=>x?.artist)].flatMap(tsOwnOf)}
function tsSimAsk(name){const k=norm(name||'');if(!k)return Promise.resolve([]);tsOwnOf(name);if(TS_SIMQ.has(k))return TS_SIMQ.get(k);
  const p=fetch('/api/similar?a='+encodeURIComponent(name)).then(r=>r.ok?r.json():null).then(d=>(d?.similar||[]).flatMap(x=>(x.albums||[]).filter(a=>a?.spotify&&a.title&&a.artist).map(a=>({spotify:a.spotify,title:a.title,artist:a.artist,year:a.year,of:name,cover:/^https:\/\/i\.scdn\.co\//.test(a.cover||'')?a.cover:''})))).catch(()=>[]);
  TS_SIMQ.set(k,p);p.then(l=>{if(!l.length)TS_SIMQ.delete(k)});return p}
function tsSimKeep(l){if(!l?.length)return;const o=SAFE.get(TS_SIMK)||[],have=new Set(o.map(x=>x.spotify));for(const x of l)if(!have.has(x.spotify)){have.add(x.spotify);o.push(x)}SAFE.set(TS_SIMK,o.slice(-240));TS_SIMS=null}
// People who skip the start screen because they brought enough records or playlist albums (Rob, Dec 20: "will it factor in your Discogs and playlists?"):
// their top 5 artists, from records owned and wanted and playlist albums, get the same similar-artist lookup, once a day. Artists you said Not for me to are left out.
const TS_SEEDK='going-gold.sim-seed';
function tsSeedKnown(){const p=SAFE.get(TS_SEEDK)||{};if(Date.now()-(p.at||0)<864e5)return;const w=new Map(),put=(n,v)=>{const k=norm(n||'');if(!k)return;const o=w.get(k)||{n,v:0};o.v+=v;w.set(k,o)};
  for(const a of mine||[])put(String(a.artist).split(', ')[0],1);for(const a of all.values())if(a.want&&!a.owned)put(String(a.artist).split(', ')[0],.7);
  for(const d of(typeof dg2==='function'?dg2():[]).slice(0,600))put(d.artist,.5);for(const[k,v]of Object.entries(flipMem().a||{}))if(v<0)w.delete(k);
  const top=[...w.values()].sort((a,b)=>b.v-a.v).slice(0,5).map(x=>x.n);if(!top.length)return;SAFE.set(TS_SEEDK,{at:Date.now(),a:top});
  top.forEach((n,i)=>setTimeout(()=>tsSimAsk(n).then(l=>{tsSimKeep(l);fyT=null}),i*1500))}
function tsSims(){if(TS_SIMS)return TS_SIMS;if(typeof stockX!=='function')return[];TS_SIMS=(SAFE.get(TS_SIMK)||[]).filter(x=>x?.spotify&&x.artist&&x.title).map(x=>{const a=stockX(x);a.tsSim=1;if(x.of)a.simOf=x.of;return a});return TS_SIMS}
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
// Two steps (Rob, Dec 20): genres first (up to 5), then artists. Artists beat sub-genre labels: people know Shania and Stapleton, not "Outlaw" vs
// "Americana", and one artist tap tells us the sub-genre and the era at once. About 9 artists per genre, spread over its sub-genres, from the
// starter shelf, shown as album covers. "Add an artist" finds anyone else (Apple's catalog). Decades only show when no artist is picked.
const TS_PER=9;
function tsArtists(gid){const S=(tsShelf()[gid]||[]).filter(a=>!a.noTile||TS?.a?.includes(a.id)),subs=(TSD?.subs[gid]||[]).map(([,st])=>st.map(x=>x.toLowerCase())),used=new Set(),out=[],has=(a,st)=>(a.sty||[]).some(x=>st.includes(String(x).toLowerCase())),take=a=>{used.add(norm(a.artist));out.push(a)};
  for(let r=0;r<3&&out.length<TS_PER;r++)for(const st of subs){if(out.length>=TS_PER)break;const a=S.find(a=>!used.has(norm(a.artist))&&has(a,st));if(a)take(a)}// One from each sub-genre in turn.
  for(const a of S){if(out.length>=TS_PER)break;if(!used.has(norm(a.artist)))take(a)}return out}
const tsIni=n=>esc(String(n).split(/\s+/).filter(w=>/^\p{L}/u.test(w)).slice(0,2).map(w=>w[0]).join('').toUpperCase()||'♪');
const tsTile=(a,on,k,v)=>`<button type="button" class="tsa${on?' on':''}" data-ts="${k}" data-v="${esc(v)}" aria-pressed="${on}" aria-label="${esc(a.artist)}"><span class="tsai" data-id="${esc(a.id||'')}">${a.cover||a.tileArt?`<img src="${esc(a.cover||a.tileArt)}" alt="" loading="lazy">`:`<i>${tsIni(a.artist)}</i>`}</span><span class="tsan">${esc(a.artist)}</span></button>`;
// Covers for the artist tiles: three lookups at a time, each tile updates as its cover arrives.
let tsCovRun=0;function tsTileCovers(){const l=[...new Set(TS.g.flatMap(tsArtists))].filter(a=>!a.cover&&!a.tileArt&&!a.tried);l.forEach(a=>a.tried=1);if(!l.length)return;const me=++tsCovRun;
  const put=a=>{const c=a.cover||a.tileArt;if(!c)return;const el=$(`#ts .tsai[data-id="${CSS.escape(a.id)}"]`);if(el&&!el.querySelector('img'))el.innerHTML=`<img src="${esc(c)}" alt="">`};
  // When Apple can't find that album, the tile takes its cover from our own album search (the record itself keeps looking for its Apple cover).
  const art=async a=>{try{const d=await(await fetch('/api/albums?v=2&q='+encodeURIComponent(a.artist+' '+a.title))).json();const x=(d?.albums||[]).find(x=>x.cover&&norm(x.artist.split(', ')[0])===norm(a.artist));if(x)a.tileArt=x.cover}catch{}};// Our own album search (Spotify) when Apple has nothing or is busy.
  Promise.all([0,1,2].map(async i=>{for(const a of l.filter((_,j)=>j%3===i)){if(me!==tsCovRun||TS?.step!==2)return;await fill([a]).catch(()=>{});if(!a.cover)await art(a);if(!a.cover&&!a.tileArt)a.noTile=1;put(a)}})).then(()=>{tsCovKeep();// An artist with no cover anywhere gives their spot to the next one.
    if(me===tsCovRun&&TS?.step===2&&l.some(a=>a.noTile)){const y=$('#ts .tsin')?.scrollTop||0;tsDraw();tsSize();const i=$('#ts .tsin');if(i)i.scrollTop=y}})}
function tsDraw(){if(!TSD){tsData().then(()=>{if(room==='flip')fdDraw()});return body('<h2 class="sr">Home</h2><div class="ts"><p class="tsload">One moment</p></div>','fdpage')}
  TS??={step:1,g:[],s:[],a:[],add:[],e:[],more:false};const chip=(k,v,label,on,off)=>`<button type="button" class="tsc${on?' on':''}" data-ts="${k}" data-v="${esc(v)}" aria-pressed="${on}"${off?' aria-disabled="true"':''}>${esc(label)}</button>`;
  if(TS.step===2){const picked=TS.a.length+TS.add.length;
    body(`<h2 class="sr">Home</h2><div class="ts" id="ts"><div class="tsin">
    <h3 class="tsh">Who do you like?</h3><p class="tsp">Tap any you’re into. It tells us your sound and your era.</p>
    ${TS.g.map(id=>`<section class="tsg"><h4>${esc(tsName(id))}</h4><div class="tsas">${tsArtists(id).map(a=>tsTile(a,TS.a.includes(a.id),'a',a.id)).join('')}</div></section>`).join('')}
    <section class="tsg"><h4>Someone else?</h4>${TS.add.length?`<div class="tsas">${TS.add.map((a,i)=>tsTile(a,true,'rm',i)).join('')}</div>`:''}
      <div class="tsadd"><input id="tsq" type="search" placeholder="Add an artist" autocomplete="off" enterkeyhint="search" aria-label="Add an artist"><div id="tsqr" role="list"></div></div></section>
    ${picked?'':`<section class="tsg"><h4>Decades <small>no artists you know? pick decades instead</small></h4><div class="tscs">${TS_DEC.map(([k,l])=>chip('e',k,l,TS.e.includes(k))).join('')}</div></section>`}</div>
    <div class="tsbar"><button type="button" class="btn tsgo" data-ts="go">Start digging</button><button type="button" class="lk tsskip" data-ts="back">Back to genres</button></div></div>`,'fdpage');return tsTileCovers()}
  const top=TSD.top.filter(id=>crates.some(c=>c.id===id)),rest=crates.filter(c=>c.five&&!top.includes(c.id)).map(c=>c.id),
    full=TS.g.length>=TS_MAX,gch=id=>chip('g',id,tsName(id),TS.g.includes(id),full&&!TS.g.includes(id)),shown=[...top,...(TS.more?rest:TS.g.filter(id=>rest.includes(id)))];
  body(`<h2 class="sr">Home</h2><div class="ts" id="ts"><div class="tsin">
    <h3 class="tsh">What do you spin?</h3><p class="tsp">Pick your genres, then a few artists, and your first records will fit. Your swipes take it from there.</p>
    <section class="tsg"><h4>Genres <small>${TS.g.length?`${TS.g.length} of ${TS_MAX}`:`pick up to ${TS_MAX}`}</small></h4><div class="tscs">${shown.map(gch).join('')}${TS.more?'':`<button type="button" class="tsc tsmore" data-ts="more">More genres</button>`}</div></section></div>
    <div class="tsbar"><button type="button" class="btn tsgo" data-ts="next"${TS.g.length?'':' disabled'}>${TS.g.length?'Next: pick artists':'Pick a genre to start'}</button><button type="button" class="lk tsskip" data-ts="skip">Skip, show me anything</button></div></div>`,'fdpage')}
// Add an artist: Apple's album search, grouped by artist; each result brings one of their albums (cover, year), which joins the first records.
let tsQT=0,tsQN=0,TSQ=[];
async function tsFind(q){const me=++tsQN,box=$('#tsqr');if(!box)return;if(q.length<2){TSQ=[];box.innerHTML='';return}
  // Artists first (Apple's artist search), so someone with lots of duets, like Jelly Roll, comes up on their own and not only in pairs.
  // Each artist then brings one of their own albums: from an album search by artist name, or from their own album list.
  const t=encodeURIComponent(q),[A,B]=await Promise.all([apple('search?entity=musicArtist&limit=6&term='+t).catch(()=>[]),apple('search?entity=album&attribute=artistTerm&limit=50&term='+t).catch(()=>[])]);if(me!==tsQN)return;
  const w=norm(q).split(' ').filter(Boolean),hit=n=>w.every(x=>norm(n).includes(x)),solo=r=>r&&r.collectionName&&!/ - (Single|EP)$/.test(r.collectionName),have=new Set(TS.add.map(a=>norm(a.artist))),seen=new Set(),names=[];
  for(const x of A||[])if(x.artistName&&hit(x.artistName))names.push({n:x.artistName,id:x.artistId});
  for(const x of B||[])if(x.artistName&&hit(x.artistName))names.push({n:x.artistName});
  const pick=names.filter(x=>{const k=norm(x.n);if(seen.has(k)||have.has(k))return false;seen.add(k);return true}).sort((a,b)=>(/[,&]| x | feat/i.test(a.n)?1:0)-(/[,&]| x | feat/i.test(b.n)?1:0)).slice(0,5);
  const out=await Promise.all(pick.map(async x=>{let r=(B||[]).filter(solo).find(y=>norm(y.artistName)===norm(x.n));
    if(!r&&x.id)try{r=(await apple('lookup?entity=album&limit=15&id='+x.id)).filter(y=>y.wrapperType==='collection').find(solo)}catch{}
    return r&&{artist:x.n,title:r.collectionName,year:+String(r.releaseDate||'').slice(0,4)||0,cover:(r.artworkUrl100||'').replace(/\/\d+x\d+bb\./,'/300x300bb.')}}));if(me!==tsQN)return;
  TSQ=out.filter(Boolean);
  box.innerHTML=TSQ.length?TSQ.map((a,i)=>`<button type="button" class="tsqi" role="listitem" data-ts="add" data-v="${i}">${a.cover?`<img src="${esc(a.cover)}" alt="">`:''}<span><b>${esc(a.artist)}</b><small>${esc(a.title)}</small></span><em>Add</em></button>`).join(''):'<p class="tsqn">No artist found. Try another spelling.</p>';box.scrollIntoView({block:'nearest',behavior:'smooth'})}
drawer.addEventListener('input',e=>{if(e.target.id!=='tsq')return;clearTimeout(tsQT);const q=e.target.value.trim();tsQT=setTimeout(()=>tsFind(q),300)});
// What the picks teach, on the same dials a swipe turns (flipMem: a artist, g genre, s styles, e era). A genre counts like a genre "yes" in the genre mix (+2),
// and leans a little toward all of its sub-genres (+0.4 each), so styled records in it rise too. An artist tapped counts like a Want it on them (+2),
// plus that record's sub-genres (+1.2 each) and its decade (+2: Rob, Dec 20, two taps on '90s and 2000s artists should clearly mean those years).
// An artist added by search counts the same on the artist and decade.
// A decade (shown only with no artists picked) counts +1.5. Swipes then add and take away as usual, so a pick is only a head start.
function tsApply(){const m=flipMem();m.g??={};m.s??={};m.e??={};m.a??={};const add=(o,k,v)=>{if(k)o[k]=(o[k]||0)+v},S=tsShelf(),pk=TS.g.flatMap(tsArtists).filter(a=>TS.a.includes(a.id));
  for(const id of TS.g){add(m.g,id,2);for(const[,st]of TSD.subs[id]||[])for(const s of st)add(m.s,s,.4)}
  for(const a of pk){add(m.a,norm(a.artist),2);for(const s of a.sty||[])add(m.s,String(s).toLowerCase(),1.2);add(m.e,fyEra(a),2)}
  for(const a of TS.add){add(m.a,norm(a.artist),2);add(m.e,fyEra(a),2)}
  const e=pk.length||TS.add.length?[]:TS.e;for(const x of e)add(m.e,x,1.5);flipKeep(m);
  SAFE.set(TSK,{g:TS.g,s:[],a:pk.map(a=>a.artist),add:TS.add.slice(0,12),e,ae:[...new Set([...pk,...TS.add].map(fyEra).filter(Boolean))],at:Date.now()});SAFE.set(TS_SIMK,[]);TS_ADDED=TS_SIMS=null;fyT=null}
const tsPicks=()=>SAFE.get(TSK)||{};
// Start digging looks up the covers of the first starter records for the genres picked (up to 3 seconds), so the first cards are ready.
async function tsDone(skip){if(skip){SAFE.set(TSK,{skip:1,at:Date.now()});const b=$('#ts .tsskip');if(b)b.textContent='Finding records you’ll know'}else{tsApply();const b=$('#ts .tsgo');if(b){b.disabled=true;b.textContent='Finding records you’ll know'}
    // Similar artists' albums: up to 3.5 seconds (the lookups started when each artist was tapped); any that come later still join the deck.
    const p=tsPicks(),nm=[...(p.a||[]),...(p.add||[]).map(x=>x.artist)];await Promise.all([tsReady(),Promise.race([Promise.all([...nm.map(n=>tsSimAsk(n).then(tsSimKeep)),typeof tuArtReady==='function'?tuArtReady():0]),tsNap(3500)])])}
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
  else if(k==='next'){if(!TS.g.length)return;TS.step=2;tsDraw();tsSize();scrollTo(0,0);return}else if(k==='back'){TS.step=1;tsDraw();tsSize();scrollTo(0,0);return}
  else if(k==='g'){if(TS.g.includes(v))TS.g=TS.g.filter(x=>x!==v);else if(TS.g.length<TS_MAX)TS.g.push(v);else return}
  else if(k==='a'){if(TS.a.includes(v))TS.a=TS.a.filter(x=>x!==v);else{TS.a=[...TS.a,v];const r=TS.g.flatMap(tsArtists).find(x=>x.id===v);if(r)tsSimAsk(r.artist)}}
  else if(k==='add'){const a=TSQ[+v];if(!a)return;TS.add.push(a);TSQ=[];tsSimAsk(a.artist)}else if(k==='rm')TS.add.splice(+v,1);
  else if(k==='e')TS.e=TS.e.includes(v)?TS.e.filter(x=>x!==v):[...TS.e,v];
  tsDraw();tsSize();scrollTo(0,y);const i=$('#ts .tsin');if(i)i.scrollTop=box;if(k==='add')$('#tsq')?.focus({preventScroll:true});else $(`#ts [data-ts="${k}"][data-v="${CSS.escape(v||'')}"]`)?.focus({preventScroll:true})});
drawer.addEventListener('keydown',e=>{if(e.target.id==='tsq'&&e.key==='Enter'){e.preventDefault();clearTimeout(tsQT);tsFind(e.target.value.trim())}});
// Fills the space between the top bar and the tab bar, like the feed, so Start digging sits in thumb reach.
function tsSize(){const t=$('#ts');if(!t)return;const bot=[...document.querySelectorAll('nav[aria-label="Browse"],#mini[data-on]')].map(e=>e.getBoundingClientRect()).filter(b=>b.height&&b.top>innerHeight/2).reduce((m,b)=>Math.max(m,innerHeight-b.top),0);t.style.setProperty('--tsh',Math.max(420,innerHeight-t.getBoundingClientRect().top-bot-8)+'px');t.style.height='var(--tsh)'}
addEventListener('resize',()=>$('#ts')&&tsSize());
