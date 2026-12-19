// Home: the first tab. It opens straight into one crate you flip, with three chips on top (Rob, Dec 19):
// For you (learns your taste), Collector's edition (every Legend and Grail, mixed) and Borrowed Tastes (friends' records with songs on your playlists).
// No AI and no server doing the picking: a running score for each artist, style, genre and run, worked out in this browser.
//
// What teaches it (Rob's one rule): in a Home crate every record counts. Want it and Own it push that artist and its styles up,
// and Pass (or flipping past without marking) pushes the artist down. Anywhere else on the site only owning and wanting count.
// Playing a record, putting it on the turntable or opening its album page counts as a light like, anywhere.
// A style only eases off after FY_EASE passes in a row in that style; one want or own in that style starts the count again.
// A record you pass never comes back in Home, except after FY_BACK days, since taste changes. Flip back in the same sitting and it's still there.
const FY_EASE=5,FY_BACK=180*864e5,FY_MODES=['foryou','collector','friends'];
// Discogs' broad genres (Rock, Electronic...) say much less than its styles (Post-Hardcore, Street Punk...), so they count for less.
// Names are kept in lower case, so Discogs' "Post-Hardcore" and MusicBrainz's "post-hardcore" are the same style.
const FY_BROAD=new Set(['blues','brass & military',"children's",'classical','electronic','folk, world, & country','funk / soul','hip hop','jazz','latin','non-music','pop','reggae','rock','stage & screen','soul','funk','country','folk','metal','punk','dance','instrumental']);
// Styles for the records in our own lists come from data/styles.json once it exists (keyed by album id); your own records bring Discogs' styles with them.
let FY_STY={},fyStyLoad=null;const fyStyGet=()=>fyStyLoad??=get('styles.json').then(x=>{if(x&&typeof x==='object')FY_STY=x}).catch(()=>{});
const fyStyles=a=>{const l=a?.sty?.length?a.sty:FY_STY[a?.id]||[];return[...new Set(l.filter(s=>typeof s==='string'&&s).map(s=>s.toLowerCase().trim()))].slice(0,12)};
const fyW=s=>FY_BROAD.has(s)?.3:1;
let FYAUTO=0;const isHome=()=>FY_MODES.includes(fl?.from)&&isFlip();
// Who we know enough about to go beyond the Legends, runs and Grails: TASTE_MIN records owned or wanted, or a playlist.
const fyKnown=()=>tasteOK();
// Your taste, rebuilt at most every couple of seconds while a crate deals: what you own, want, have in Unsaved, play from your playlists, and how you've swiped.
let fyT=null;function fyTaste(){if(fyT&&Date.now()-fyT.at<2e3)return fyT;const m=flipMem(),G=fl.G,art=new Map(),sty=new Map(),gen=new Map(),run=new Map(),add=(mp,k,v)=>{if(k)mp.set(k,(mp.get(k)||0)+v)};
  const take=(a,w)=>{add(art,norm(a.artist),w);for(const s of fyStyles(a))add(sty,s,w*fyW(s));add(gen,G(a),w*.5);for(const x of runsOf(a))add(run,x.id,w)};
  for(const a of mine)take(a,1);for(const a of all.values())if(a.want&&!a.owned)take(a,.7);for(const p of m.pile){const a=all.get(p.id);if(a&&!a.owned)take(a,p.kind==='have'?1:.7)}
  for(const d of dg2().slice(0,600)){add(art,norm(d.artist),.5)}
  for(const[k,v]of Object.entries(m.a||{}))add(art,k,v*.6);for(const[k,v]of Object.entries(m.s||{}))add(sty,k,v);for(const[k,v]of Object.entries(m.g||{}))add(gen,k,v);for(const[k,v]of Object.entries(m.r||{}))add(run,k,v*.5);
  const play=new Set(dg2().map(d=>norm(d.artist)+'|'+norm(d.title))),own=new Map();for(const a of mine)if(!own.has(norm(a.artist)))own.set(norm(a.artist),a);const wnt=new Map();for(const a of all.values())if(a.want&&!a.owned&&!wnt.has(norm(a.artist)))wnt.set(norm(a.artist),a);
  return fyT={at:Date.now(),art,sty,gen,run,play,own,wnt}}
// The records a Home crate can deal from.
// Collector's edition: every Legend and every Grail. For you, for someone new: the same plus every run (the starting point while we learn).
// For you, once we know you: also more albums by artists you own or want, your playlist albums and what friends own that's on your playlists.
function fyPool(mode){const p=new Set([...crates.filter(c=>c.five).flatMap(c=>c.five),...FINDS]);if(mode==='collector')return p;for(const x of RUNS)for(const a of x.albums)p.add(a);
  if(fyKnown()){for(const id of fl.extra.keys()){const a=all.get(id);if(a)p.add(a)}for(const d of dg2())p.add(fromDigi(d));if(BT.of===me)for(const x of BT.l)p.add(x.a)}return p}
// A record you passed in Home stays out for FY_BACK days.
const fyPassed=(m,id)=>{const t=m.pt?.[id];return!!t&&Date.now()-t<FY_BACK};
// The next record for a Home crate: whatever's queued (more by an artist you just marked), else the best score, with a little luck.
// About one deal in five is a deliberate surprise from a genre you haven't seen lately, so it never gets stuck.
function fyNext(m,seen,gone){const T=fyTaste(),G=fl.G,mode=fl.from,known=mode==='foryou'&&fyKnown(),recent=fl.recent||(fl.recent=[]),bt=new Map(BT.of===me?BT.l.map(x=>[x.a.id,x.who]):[]);
  const ok=a=>a&&!gotIt(a)&&!seen.has(a.id)&&!fyPassed(m,a.id)&&!gone(a)&&a.cover;// No cover, no deal: Home only shows records with a picture.
  const L=[...fyPool(mode)].filter(ok);if(!L.length)return null;
  if(Math.random()<.2&&recent.length>=3){const fresh=L.filter(a=>!recent.slice(-5).includes(G(a)));if(fresh.length){const a=fresh[Math.floor(Math.random()*fresh.length)],g=G(a);recent.push(g);return{a,why:gName(g)?`Something different: ${gName(g)}`:'Something different'}}}
  let best=null,top=-1e9,why='';for(const a of L){const A=norm(a.artist),g=G(a),st=fyStyles(a),rs=runsOf(a),pl=T.play.has(A+'|'+norm(a.title)),fr=bt.get(a.id);
    let s=(a.category==='crown'?2.5:a.category?2:a.plat?(mode==='collector'?2.5:1.8):a.listed?1.2:1)+Math.random()*1.5;
    s+=1.6*Math.sign(T.art.get(A)||0)*Math.log1p(Math.abs(T.art.get(A)||0));
    let ss=0;for(const x of st){ss+=.8*Math.log1p(Math.max(0,T.sty.get(x)||0))*fyW(x);const n=m.sp?.[x]||0;if(n>=FY_EASE)ss-=.6*(n-FY_EASE+1)*fyW(x)}s+=Math.max(-4,Math.min(4,ss));
    if(!st.length)s+=.6*Math.log1p(Math.max(0,T.gen.get(g)||0));s+=.8*Math.log1p(Math.max(0,...rs.map(x=>T.run.get(x.id)||0),0));
    if(pl)s+=2.5;if(fr)s+=pl?4:1.5;if(known&&fl.extra.has(a.id))s+=1;
    const last=recent[recent.length-1];if(g&&g===last)s-=known?2.5:3.5;else if(g&&recent.slice(-3).includes(g))s-=known?1:1.5;
    if(s>top){top=s;best=a}}
  const a=best,A=norm(a.artist),g=G(a),st=fyStyles(a),pl=T.play.has(A+'|'+norm(a.title)),fr=bt.get(a.id),r=runsOf(a).find(x=>(T.run.get(x.id)||0)>0&&x.albums.some(y=>y.owned)),hs=st.filter(x=>(T.sty.get(x)||0)>.9&&!FY_BROAD.has(x)).sort((x,y)=>T.sty.get(y)-T.sty.get(x))[0];recent.push(g);if(recent.length>12)recent.shift();
  why=fr?`${btWhy(fr)}, and on your playlists`:pl?'From your playlists':T.own.has(A)?`You have ${T.own.get(A).title}, by the same artist`:T.wnt.has(A)?`You want ${T.wnt.get(A).title}, by the same artist`:fl.extra.get(a.id)||(hs?`Because you dig ${hs}`:r?`On ${runName(r)}, like your ${r.albums.find(y=>y.owned).title}`:a.plat?`A ${GRAIL}: ${a.plat.rare}`:a.category&&gName(g)?`${gName(g)} legend: ${CAT[a.category].replace(/^\S+ /,'')}`:a.category?'A legend':runsOf(a)[0]?`On ${runName(runsOf(a)[0])}`:'Worth a look');
  return{a,why}}
// Swipes in a Home crate, on top of what flipMark already does for artists, genres and runs: styles, and when a pass was made.
function fyMark(a,k){if(!FY_MODES.includes(fl?.from))return;const m=flipMem();m.s??={};m.sp??={};m.pt??={};
  if(k==='pass'){m.pt[a.id]=Date.now();for(const s of fyStyles(a))m.sp[s]=(m.sp[s]||0)+1}else{const w=k==='got'?1:.6;for(const s of fyStyles(a)){m.s[s]=(m.s[s]||0)+w*fyW(s);m.sp[s]=0}}
  fyPrune(m);flipKeep(m);fyT=null;fyLog(a,k,'d')}
// A light like: playing it, putting it on the turntable, or opening its album page. Counted once per record per visit.
const fyLiked=new Set();function fyLike(a,how){if(!a?.id||PARTY||fyLiked.has(a.id))return;fyLiked.add(a.id);const m=flipMem(),A=norm(a.artist);m.s??={};m.a[A]=(m.a[A]||0)+.5;for(const s of fyStyles(a))m.s[s]=(m.s[s]||0)+.3*fyW(s);flipKeep(m);fyT=null;fyLog(a,how||'like','o')}
// Old passes drop out of the seen list once they may come back, and the score lists stay small.
function fyPrune(m){const now=Date.now();for(const[id,t]of Object.entries(m.pt||{}))if(now-t>FY_BACK){delete m.pt[id];m.seen=m.seen.filter(x=>x!==id)}const ids=Object.keys(m.pt||{});if(ids.length>3000)for(const id of ids.sort((x,y)=>m.pt[x]-m.pt[y]).slice(0,ids.length-3000))delete m.pt[id]}
// ---------- Swipes saved under an anonymous ID (Rob, Dec 19) ----------
// So that, once enough people have dug, the site can learn "people who want X also want Y". A random ID made in this browser, never your
// Discogs name, never anything else about you. Settings can wipe it. Previews and test modes send nothing.
// The ID itself is the shared one in js/components/anon-id.js.
let fyQ=[],fyTm=0;function fyLog(a,k,where){if(!live||TEST||PARTY||!a?.id)return;fyQ.push([String(a.id).slice(0,160),k,where,Date.now()]);if(fyQ.length>=40)return fySend();clearTimeout(fyTm);fyTm=setTimeout(fySend,8e3)}
function fySend(){clearTimeout(fyTm);if(!fyQ.length)return;const ev=fyQ.splice(0,50);fetch('/api/taste',{method:'POST',keepalive:true,headers:{'content-type':'application/json'},body:JSON.stringify({id:anonId(),ev})}).catch(()=>{});if(fyQ.length)fyTm=setTimeout(fySend,1e3)}
addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')fySend()});
// Wipes what Home has learned in this browser and the swipes saved under its anonymous ID, then starts a fresh ID.
async function fyReset(){const m=flipMem();Object.assign(m,{a:{},g:{},r:{},no:{},s:{},sp:{},pt:{},seen:[]});flipKeep(m);fyT=null;fyQ=[];const id=anonNew();
  if(live&&!TEST&&id)try{await fetch('/api/taste',{method:'DELETE',headers:{'content-type':'application/json'},body:JSON.stringify({id})})}catch{}}
// ---------- The Home crate ----------
const FY_NAME={foryou:'For you',collector:"Collector's edition",friends:'Borrowed Tastes'};
const fyChipsOK=()=>FY_MODES.filter(k=>k!=='friends'||me&&SOON.friends&&!PARTY);
const fyChips=(on,attr='fyc')=>`<div class="crf fyc" role="group" aria-label="Which crate">${fyChipsOK().map(k=>`<button data-${attr}="${k}" aria-pressed="${on===k}">${FY_NAME[k]}</button>`).join('')}</div>`;
// Deal a Home crate and open it on top.
function fyStart(mode){if(!fl)flipRoom();fyStyGet();if(mode==='friends'){fl.pick='friends';const was=box.open;return btOpen().then(()=>{if(BT.st!=='ok'&&was&&box.open&&isHome())box.close()})}
  const m=flipMem();m.mode=mode;flipKeep(m);Object.assign(fl,{pick:'',view:'',from:mode,src:'you',q:[],card:null,deck:null,recent:[]});
  if(mode==='foryou'&&(mine.length||taste().length)&&!fl.warm){fl.warm=1;warmAlley()}
  if(mode==='foryou'&&me&&plOK()&&SOON.friends&&!fl.btw){fl.btw=1;setTimeout(()=>btLoad()?.catch?.(()=>{}),8e3)}
  if(!fl.cov?.[mode]){(fl.cov||={})[mode]=1;setTimeout(()=>fyCov(mode),1500)}
  fl.deck={k:'x',l:flipDeal(12)};if(!fl.deck.l.length){fl.deck=null;fl.last=mode;return flipDraw()}fl.last=mode;flipOpen()}
// Records with no cover yet look one up on Apple a batch at a time while you flip, so they can join later deals.
function fyCov(mode,n=0){const l=[...fyPool(mode)].filter(a=>!a.cover&&!a.noArt);if(!l.length||n>8)return;Promise.resolve(fill(l.slice(0,24))).then(()=>setTimeout(()=>isHome()&&fyCov(mode,n+1),4e3),()=>{})}
// The Home tab's own page, under the crate: the same chips, how it learns, and Unsaved. Entering Home opens the crate right away.
// Each visit starts on For you; a chip you tap holds for the rest of the visit.
function fyHome(pile){if(FYAUTO){FYAUTO=0;setTimeout(()=>{if(room==='flip'&&fl&&!fl.pick&&!fl.view&&!box.open){fyOpen();if(box.open)flipDraw()}})}const last=FY_MODES.includes(fl.last)&&fl.last!=='friends'?fl.last:'foryou',open=isHome()&&box.open,known=fyKnown();
  const say=known?'It deals from everything: your playlists, more by artists you own, friends\' crates, Legends, runs and Grails. Every swipe sharpens it.':'It starts with the Legends, runs and Grails, one genre at a time, and learns from every swipe. Sign in with Discogs or add a playlist and it knows you from the first flip.';
  body(`<h2 class="sr">Home</h2><div class="flc fyh">${fyChips(open?fl.from:'','fyh')}<p class="note">Swipe left for the ones you want, right for the ones you own, down to pass. It never deals a record you already own or want.</p><p class="note fwhy">${say}</p>${open?'':`<div class="fyg"><button class="btn" data-fyh="${last}">Start flipping ${esc(FY_NAME[last])}</button></div>`}${pile}</div>`)}

// Coming back to Home picks up the crate where you left it; otherwise it deals For you (or the chip you tapped earlier this visit).
function fyOpen(){const o=oneLast,last=FY_MODES.includes(fl.last)&&fl.last!=='friends'?fl.last:'foryou';
  if(o&&o.bin?.c?.flip&&FY_MODES.includes(fl.from)&&o.set?.length&&all.get(o.id)&&!gotIt(all.get(o.id))){bin=o.bin;set=o.set;return show(o.id)}fyStart(last)}
// When a Home crate runs out of records to deal.
function fyEnd(){const n=pileN(),mode=fl.from,other=mode==='foryou'?'collector':'foryou',again=()=>{fl.deck={k:'x',l:flipDeal(12)};if(!fl.deck.l.length){fl.deck=null;return dkSay(`That's everything ${FY_NAME[mode]} has right now`,'You\'ve flipped every record it can deal. Try the other crate, or search for anything.',[...n?[['Review and submit','',openPile]]:[],[`Flip ${FY_NAME[other]}`,n?'o':'',()=>fyStart(other)],['Search','o',()=>{box.close();enter('search')}]])}flipOpen()};
  dkSay(`That's all ${set.length}`,n?`${plural(n,'record')} ${n===1?'is':'are'} unsaved. Nothing goes to Discogs until you submit.`:'Nothing caught your eye this time. Keep going and it keeps learning.',[...n?[['Review and submit','',openPile]]:[],['Keep flipping',n?'o':'',again],[`Flip ${FY_NAME[other]}`,'o',()=>fyStart(other)]])}
// Chips: on the crate itself, and on the Home page below it.
box.addEventListener('click',e=>{const b=e.target.closest('[data-fyc]');if(!b)return;e.stopPropagation();if(b.getAttribute('aria-pressed')==='true')return;fyStart(b.dataset.fyc)},true);
drawer.addEventListener('click',e=>{const b=e.target.closest('[data-fyh]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();if(room!=='flip'){if(!fl)flipRoom();fl.last=b.dataset.fyh;box.close();enter('flip');oneView('browse');return scrollTo({top:0,behavior:'auto'})}fyStart(b.dataset.fyh)},true);
// The For you crate as the first crate in your Library (Rob, Dec 19: it takes the place of the Discover button). A tap opens it in Home.
const fyTile=()=>{const l=crates.filter(c=>c.five).flatMap(c=>c.five).filter(a=>a.cover&&!gotIt(a)),pick=[...Array(4)].map((_,i)=>l[(localDay()*7+i*13)%Math.max(1,l.length)]).filter(Boolean);return crateTile({id:'fy',name:'For you',bg:'#3a2f5c',ink:'#fff'},pick,'Swipe to find your next record').replace('data-c="fy"','data-fyh="foryou"')};
// Entering Home deals its crate straight away (the chip you used last, For you the first time).
{const f=rooms.flip;rooms.flip=function(){FYAUTO=1;try{f()}finally{FYAUTO=0}}}
// Closing the crate leaves Home's own page showing, with a button to start flipping again.
box.addEventListener('close',()=>{if(ONE&&room==='flip'&&fl&&!fl.pick&&!fl.view)setTimeout(()=>{if(!box.open&&room==='flip')flipDraw()})});
// What Home has learned, for the Taste profile: the styles you dig most, and a way to start over.
const fyTop=(n=8)=>Object.entries(flipMem().s||{}).filter(([s,v])=>v>.5&&!FY_BROAD.has(s)).sort((a,b)=>b[1]-a[1]).slice(0,n).map(x=>x[0].replace(/(^|[\s-])\p{L}/gu,c=>c.toUpperCase()));
