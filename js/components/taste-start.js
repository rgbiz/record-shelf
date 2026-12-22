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
  for(const[gid,l]of Object.entries(TS_RAW))TS_SHELF[gid]=l.map(x=>{const a=fyPick({artist:x.artist,title:x.title,date:String(x.year)});if(a.id.startsWith('pk-')&&!a.pick){a.sty=x.sty;a.fg=gid;a.start=gid;a.year=x.year;if(x.tile)a.tile=1;if(x.dec)a.dec=1;if(!a.cover&&/^https:\/\/[\w-]+\.mzstatic\.com\//.test(cv[a.id]||''))a.cover=cv[a.id]}return a});return TS_SHELF}
const tsGenres=()=>new Set(SAFE.get(TSK)?.g||[]);
// What the starter shelf adds to Discover: the genres picked; or, for someone we know nothing about who skipped, every genre.
function tsPool(){if(!TS_RAW){tsData();return[]}const S=tsShelf(),g=tsGenres();if(g.size){const p=SAFE.get(TSK)||{},d=p.d||{},on=new Set(p.a||[]);return[...g].flatMap(id=>(S[id]||[]).filter(a=>!a.dec||d[id]===fyEra(a)||on.has(a.artist))).concat(tsAdded(),tsSims(),tsOwn())}return fyKnown()?[]:Object.values(S).flat().filter(a=>!a.dec)}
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
// The start screen shows until they answer or skip it, or we already know 25 things (tsEnough). Playing or opening a record doesn't count
// (Rob, Dec 22: one play on the turntable was enough to skip it). A shared /discover link shows its record first; the screen waits for next time.
// Signed in with the shelf not read yet, any activity skips it, so a big collection never flashes this screen.
function tsNeed(){if(tsForce)return true;if(SAFE.get(TSK)||tsEnough()||FD?.l.some(x=>x.seed))return false;if(!me||mine.length)return true;const m=flipMem();return!Object.keys(m.a||{}).length&&!Object.keys(m.s||{}).length&&!(m.pile||[]).length}
// Two steps (Rob, Dec 20): genres first (up to 5), then artists. Artists beat sub-genre labels: people know Shania and Stapleton, not "Outlaw" vs
// "Americana", and one artist tap tells us the sub-genre and the era at once. About 9 artists per genre, spread over its sub-genres, from the
// starter shelf, shown as album covers. A genre can hand-pick its tiles (tile in starters.json, newest first for country); those come first. "Add an artist" finds anyone else (Apple's catalog).
const TS_PER=9;
// The decade row (Rob, Dec 20): each genre's artists have a row of decades above them, like a filter. Mix (the default) is the tiles above;
// a decade swaps the artists not picked for that decade's (the starter shelf by year, with the decade-only records, dec in starters.json),
// and the picked ones stay in their spots. A decade chip shows when the genre has 6+ artists from then, and the row only with 2+ decades.
function tsMix(gid,S){const subs=(TSD?.subs[gid]||[]).map(([,st])=>st.map(x=>x.toLowerCase())),used=new Set(),out=[],has=(a,st)=>(a.sty||[]).some(x=>st.includes(String(x).toLowerCase())),take=a=>{used.add(norm(a.artist));out.push(a)},M=S.filter(a=>!a.dec);
  for(const a of M){if(out.length>=TS_PER)break;if(a.tile&&!used.has(norm(a.artist)))take(a)}// Hand-picked tiles first, in list order (country, Rob Dec 20).
  for(let r=0;r<3&&out.length<TS_PER;r++)for(const st of subs){if(out.length>=TS_PER)break;const a=M.find(a=>!used.has(norm(a.artist))&&has(a,st));if(a)take(a)}// One from each sub-genre in turn.
  for(const a of M){if(!used.has(norm(a.artist)))take(a)}return out}
function tsDecs(gid){const by={};for(const a of tsShelf()[gid]||[]){const e=fyEra(a);if(e)(by[e]??=new Set).add(norm(a.artist))}const l=TS_DEC.filter(([k])=>by[k]?.size>=6);return l.length>=2?l:[]}
function tsArtists(gid){const S=(tsShelf()[gid]||[]).filter(a=>!a.noTile||TS?.a?.includes(a.id)),d=TS?.d?.[gid],
    C=d?[...S.filter(a=>a.dec&&fyEra(a)===d),...S.filter(a=>!a.dec&&fyEra(a)===d)]:tsMix(gid,S),prev=(TS?.show?.[gid]||[]).map(id=>S.find(a=>a.id===id)),out=[],used=new Set();
  // Picked artists keep their slots; every other slot takes the next artist for this view.
  for(let i=0;i<TS_PER;i++){const p=prev[i];if(p&&TS.a.includes(p.id)){out[i]=p;used.add(norm(p.artist))}}
  let j=0;for(let i=0;i<TS_PER;i++){if(out[i])continue;while(j<C.length&&used.has(norm(C[j].artist)))j++;if(j<C.length){out[i]=C[j];used.add(norm(C[j].artist))}}
  const l=out.filter(Boolean);if(TS){TS.show??={};TS.show[gid]=l.map(a=>a.id)}return l}
const tsTile=(a,on,k,v)=>`<button type="button" class="tsa${on?' on':''}" data-ts="${k}" data-v="${esc(v)}" aria-pressed="${on}" aria-label="${esc(a.artist)}"><span class="tsai" data-id="${esc(a.id||'')}">${a.cover||a.tileArt?`<img src="${esc(a.cover||a.tileArt)}" alt="" loading="lazy">`:''}</span><span class="tsan">${esc(a.artist)}</span></button>`;
// Covers for the artist tiles (Rob, Dec 20: no tile without a picture). The lookups start the moment a genre is tapped, so the covers are
// usually in before "Next: pick artists". Three at a time from one shared line; a tile still waiting shows a plain grey square, never letters.
// An artist with no cover anywhere (Apple, then our own Spotify search) gives their spot to the next one, whose cover is looked up next.
let tsCQ=[],tsCW=0,tsCRd=0;
function tsTileCovers(){if(!TS)return;for(const a of new Set(TS.g.flatMap(tsArtists)))if(!a.cover&&!a.tileArt&&!a.tried){a.tried=1;tsCQ.push(a)}while(tsCW<3&&tsCQ.length){tsCW++;tsCWork()}}
async function tsCWork(){
  // When Apple can't find that album, the tile takes its cover from our own album search (the record itself keeps looking for its Apple cover).
  // It answers true when the search worked, found or not; false when it couldn't search (busy, or a copy of the site without the keys).
  const art=async a=>{try{const r=await fetch('/api/albums?v=2&q='+encodeURIComponent(a.artist+' '+a.title));if(!r.ok)return false;const d=await r.json(),x=(d?.albums||[]).find(x=>x.cover&&norm(x.artist.split(', ')[0])===norm(a.artist));if(x)a.tileArt=x.cover;return true}catch{return false}};
  while(TS&&tsCQ.length){const a=tsCQ.shift();await fill([a]).catch(()=>{});const ok=a.cover||await art(a)||a.noArt;const c=a.cover||a.tileArt;
    if(c){const el=$(`#ts .tsai[data-id="${CSS.escape(a.id)}"]`);if(el&&!el.querySelector('img'))el.innerHTML=`<img src="${esc(c)}" alt="">`}
    // Neither could search just now (Apple busy, our search busy): the grey square waits and tries again in 15 seconds, up to 3 times.
    else if(!ok&&(a.tries=(a.tries||0)+1)<3)setTimeout(()=>{if(!TS)return;tsCQ.push(a);while(tsCW<3&&tsCQ.length){tsCW++;tsCWork()}},15000);
    else{a.noTile=1;tsTileCovers();if(TS?.step===2)tsCRedraw()}}
  if(!--tsCW)tsCovKeep()}
// One redraw for a run of artists dropped, keeping the scroll spot.
function tsCRedraw(){clearTimeout(tsCRd);tsCRd=setTimeout(()=>{if(TS?.step!==2||room!=='flip')return;const y=$('#ts .tsin')?.scrollTop||0;tsDraw();tsSize();const i=$('#ts .tsin');if(i)i.scrollTop=y},250)}
function tsDraw(){if(!TSD){tsData().then(()=>{if(room==='flip')fdDraw()});return body('<h2 class="sr">Discover</h2><div class="ts"><p class="tsload">One moment</p></div>','fdpage')}
  TS??={step:1,g:[],s:[],a:[],add:[],e:[],d:{},more:false};TS.d??={};const chip=(k,v,label,on,off)=>`<button type="button" class="tsc${on?' on':''}" data-ts="${k}" data-v="${esc(v)}" aria-pressed="${on}"${off?' aria-disabled="true"':''}>${esc(label)}</button>`;
  if(TS.step===2){
    body(`<h2 class="sr">Discover</h2><div class="ts" id="ts"><div class="tsin">
    <h3 class="tsh">Who do you like?</h3><p class="tsp">Tap any you’re into. It tells us your sound and your era.</p>
    ${TS.g.map(id=>{const D=tsDecs(id),on=TS.d[id];return`<section class="tsg"><h4>${esc(tsName(id))}</h4>${D.length?`<div class="tsdr" role="group" aria-label="${esc(tsName(id))} by decade">${[['mix','Mix'],...D].map(([k,l])=>chip('d',id+'|'+k,l,k==='mix'?!on:on===k)).join('')}</div>`:''}<div class="tsas">${tsArtists(id).map(a=>tsTile(a,TS.a.includes(a.id),'a',a.id)).join('')}</div></section>`}).join('')}
    <section class="tsg"><h4>Someone else?</h4>${TS.add.length?`<div class="tsas">${TS.add.map((a,i)=>tsTile(a,true,'rm',i)).join('')}</div>`:''}
      <div class="tsadd"><input id="tsq" type="search" placeholder="Add an artist" autocomplete="off" enterkeyhint="search" aria-label="Add an artist"><div id="tsqr" role="list"></div></div></section>
    </div>
    <div class="tsbar"><button type="button" class="btn tsgo" data-ts="go">Start digging</button><button type="button" class="lk tsskip" data-ts="back">Back to genres</button></div></div>`,'fdpage');return tsTileCovers()}
  const top=TSD.top.filter(id=>crates.some(c=>c.id===id)),rest=crates.filter(c=>c.five&&!top.includes(c.id)).map(c=>c.id),
    full=TS.g.length>=TS_MAX,gch=id=>chip('g',id,tsName(id),TS.g.includes(id),full&&!TS.g.includes(id)),shown=[...top,...(TS.more?rest:TS.g.filter(id=>rest.includes(id)))];
  body(`<h2 class="sr">Discover</h2><div class="ts" id="ts"><div class="tsin">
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
// A decade tapped in a genre's decade row counts +1.5. Swipes then add and take away as usual, so a pick is only a head start.
function tsApply(){const m=flipMem();m.g??={};m.s??={};m.e??={};m.a??={};const add=(o,k,v)=>{if(k)o[k]=(o[k]||0)+v},S=tsShelf(),pk=TS.g.flatMap(g=>S[g]||[]).filter(a=>TS.a.includes(a.id));
  for(const id of TS.g){add(m.g,id,2);for(const[,st]of TSD.subs[id]||[])for(const s of st)add(m.s,s,.4)}
  for(const a of pk){add(m.a,norm(a.artist),2);for(const s of a.sty||[])add(m.s,String(s).toLowerCase(),1.2);add(m.e,fyEra(a),2)}
  for(const a of TS.add){add(m.a,norm(a.artist),2);add(m.e,fyEra(a),2)}
  // A decade tapped in a genre's row counts like a decade pick (+1.5): it tells us the era even with no artist picked.
  const d={};for(const g of TS.g)if(TS.d?.[g])d[g]=TS.d[g];const e=[...new Set(Object.values(d))];for(const x of e)add(m.e,x,1.5);flipKeep(m);
  SAFE.set(TSK,{g:TS.g,s:[],a:pk.map(a=>a.artist),add:TS.add.slice(0,12),e,d,ae:[...new Set([...pk,...TS.add].map(fyEra).filter(Boolean))],at:Date.now()});SAFE.set(TS_SIMK,[]);TS_ADDED=TS_SIMS=null;fyT=null}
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
// Round 2 is now the taste card (taste-card.js, Rob Dec 20: the old chips asked decades again and showed styles that didn't fit the picks).
drawer.addEventListener('click',e=>{const b=e.target.closest?.('[data-ts]');if(!b||!b.closest('#ts')||!TS)return;e.preventDefault();const k=b.dataset.ts,v=b.dataset.v,y=scrollY,box=$('#ts .tsin')?.scrollTop||0;
  if(k==='go')return TS.g.length&&tsDone();if(k==='skip')return tsDone(1);if(k==='more')TS.more=true;
  else if(k==='next'){if(!TS.g.length)return;TS.step=2;tsDraw();tsSize();scrollTo(0,0);return}else if(k==='back'){TS.step=1;tsDraw();tsSize();scrollTo(0,0);return}
  else if(k==='g'){if(TS.g.includes(v))TS.g=TS.g.filter(x=>x!==v);else if(TS.g.length<TS_MAX){TS.g.push(v);tsTileCovers()}else return}
  else if(k==='a'){if(TS.a.includes(v))TS.a=TS.a.filter(x=>x!==v);else{TS.a=[...TS.a,v];const r=TS.g.flatMap(tsArtists).find(x=>x.id===v);if(r)tsSimAsk(r.artist)}}
  else if(k==='add'){const a=TSQ[+v];if(!a)return;TS.add.push(a);TSQ=[];tsSimAsk(a.artist)}else if(k==='rm')TS.add.splice(+v,1);
  else if(k==='d'){const[g,e]=v.split('|');TS.d[g]=e==='mix'||TS.d[g]===e?null:e;tsTileCovers()}
  else if(k==='e')TS.e=TS.e.includes(v)?TS.e.filter(x=>x!==v):[...TS.e,v];
  tsDraw();tsSize();scrollTo(0,y);const i=$('#ts .tsin');if(i)i.scrollTop=box;if(k==='add')$('#tsq')?.focus({preventScroll:true});else $(`#ts [data-ts="${k}"][data-v="${CSS.escape(v||'')}"]`)?.focus({preventScroll:true})});
drawer.addEventListener('keydown',e=>{if(e.target.id==='tsq'&&e.key==='Enter'){e.preventDefault();clearTimeout(tsQT);tsFind(e.target.value.trim())}});
// Fills the space between the top bar and the tab bar, like the feed, so Start digging sits in thumb reach.
function tsSize(){const t=$('#ts');if(!t)return;t.style.setProperty('--tsh',Math.max(420,roomBelow(t)-8)+'px');t.style.height='var(--tsh)'}
addEventListener('resize',()=>$('#ts')&&tsSize());
