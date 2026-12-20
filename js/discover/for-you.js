// Home: the first tab. It opens straight into one crate you flip, with three chips on top (Rob, Dec 19):
// For you (learns your taste), Collector's edition (every Legend and Grail, mixed) and Borrowed Tastes (friends' records with songs on your playlists).
// No AI and no server doing the picking: a running score for each artist, style, genre and run, worked out in this browser.
//
// What teaches it (Rob, Dec 20): Want it, Own it, Share and listening for 10 seconds push that artist and its styles up, and Not for me is a hard no.
// Moving on counts nothing, unless you flick past in under 2 seconds with nothing tapped and no listen: that's a small no (feed.js fdLand).
// Anywhere else on the site only owning and wanting count.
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
// Which generation a record is from (Rob, Dec 19: his wife lives in the Taylor Swift years, he's in punk and hardcore and some classics). Learned like styles.
const fyEra=a=>{const y=+a?.year;return!y?'':y<1970?'60s':y<1980?'70s':y<1990?'80s':y<2000?'90s':y<2010?'00s':y<2020?'10s':'20s'},FY_ERA={'60s':"the '60s and before",'70s':"the '70s",'80s':"the '80s",'90s':"the '90s",'00s':'the 2000s','10s':'the 2010s','20s':'the 2020s'};
let FYAUTO=0;const isHome=()=>FY_MODES.includes(fl?.from)&&isFlip();
// Who we know enough about to go beyond the Legends, runs and Grails: TASTE_MIN records owned or wanted, or a playlist.
const fyKnown=()=>tasteOK();
// Your taste, rebuilt at most every couple of seconds while a crate deals: what you own, want, have in Unsaved, play from your playlists, and how you've swiped.
let fyT=null;function fyTaste(){if(fyT&&Date.now()-fyT.at<2e3)return fyT;fyForgive();fyForgiveStep();const m=flipMem(),G=fl.G,art=new Map(),sty=new Map(),gen=new Map(),run=new Map(),era=new Map(),add=(mp,k,v)=>{if(k)mp.set(k,(mp.get(k)||0)+v)};
  const take=(a,w)=>{add(art,norm(a.artist),w);for(const s of fyStyles(a))add(sty,s,w*fyW(s));add(gen,G(a),w*.5);add(era,fyEra(a),w*.5);for(const x of runsOf(a))add(run,x.id,w)};
  for(const a of mine)take(a,1);for(const a of all.values())if(a.want&&!a.owned)take(a,.7);for(const p of m.pile){const a=all.get(p.id);if(a&&!a.owned)take(a,p.kind==='have'?1:.7)}
  for(const d of dg2().slice(0,600)){add(art,norm(d.artist),.5);add(era,fyEra(d),.15)}
  for(const[k,v]of Object.entries(m.a||{}))add(art,k,v*.6);for(const[k,v]of Object.entries(m.s||{}))add(sty,k,v);for(const[k,v]of Object.entries(m.g||{}))add(gen,k,v);for(const[k,v]of Object.entries(m.r||{}))add(run,k,v*.5);for(const[k,v]of Object.entries(m.e||{}))add(era,k,v);
  const play=new Set(dg2().map(d=>norm(d.artist)+'|'+norm(d.title))),own=new Map();for(const a of mine)if(!own.has(norm(a.artist)))own.set(norm(a.artist),a);const wnt=new Map();for(const a of all.values())if(a.want&&!a.owned&&!wnt.has(norm(a.artist)))wnt.set(norm(a.artist),a);
  return fyT={at:Date.now(),art,sty,gen,run,era,play,own,wnt}}
// The records a Home crate can deal from.
// Collector's edition: every Legend and every Grail. For you, for someone new: the same plus every run (the starting point while we learn).
// For you, once we know you: also more albums by artists you own or want, your playlist albums and what friends own that's on your playlists.
function fyPool(mode){const p=new Set([...crates.filter(c=>c.five).flatMap(c=>c.five),...FINDS]);if(mode==='collector')return p;for(const x of RUNS)for(const a of x.albums)p.add(a);for(const a of FY_FRESH)p.add(a);if(mode==='foryou'){for(const a of tsPool())p.add(a);for(const a of tuPool())p.add(a);if(typeof tsSims==='function'&&fyKnown())for(const a of tsSims())p.add(a)}
  if(fyKnown()&&fl){for(const id of fl.extra.keys()){const a=all.get(id);if(a)p.add(a)}for(const d of dg2())p.add(fromDigi(d));if(BT.of===me)for(const x of BT.l)p.add(x.a)}return p}
// New and popular (Rob, Dec 19): Apple Music's most played albums from the last three years, with no genre taking over (functions/api/fresh.js).
// Mixed in for everyone, so the feed isn't all classics, and new artists you've never heard get a look. Loaded once a visit.
let FY_FRESH=[],fyFreshAt=0;
// Apple's genre charts (punk, metal, alternative and more) are read by the page itself, because Apple turns away our server for these.
// Same rules as the server: last three years, one album per artist, no holiday, kids' or sleep albums.
const FY_GCH=[20,21,1006,1153,1004,7,15,11,2,24,6,14,18,12],FY_JUNK=/\b(sleep|rain sounds|white noise|lullab\w*|christmas|xmas|merry|holiday|karaoke|relaxing|meditation|tour|in concert|unplugged|live (at|from|in|on))\b/i,
  FY_NOPE=/^(holiday|christmas|children's music|fitness & workout|spoken word|comedy|karaoke|instrumental)$/i;
// Apple's genre names, matched to the site's genres, so a new punk record counts with the punk you own and want.
const FY_AG={punk:'punk',metal:'metal','hard rock':'metal',alternative:'indie','indie rock':'indie',rock:'classic-rock',electronic:'techno',dance:'house',house:'house','r&b/soul':'soul',soul:'soul','hip-hop/rap':'hip-hop','hip-hop':'hip-hop',rap:'hip-hop',jazz:'jazz',blues:'blues',reggae:'reggae',country:'country',pop:'pop','k-pop':'pop',latin:'latin','singer/songwriter':'folk',folk:'folk',soundtrack:'stage-screen',afrobeats:'african','african':'african',ambient:'ambient',classical:'classical'};
function fyFreshAdd(l,chart){const cut=Date.now()-3*365*864e5,who=new Set(FY_FRESH.map(a=>norm(a.artist)));
  for(const x of l){if(!x?.collectionId||!x.artworkUrl100||!x.collectionName||!x.artistName)continue;const g=String(x.primaryGenreName||'').toLowerCase(),A=norm(String(x.artistName).split(/ & |, | feat\. /)[0]);
    if(!(Date.parse(x.releaseDate||'')>cut)||FY_NOPE.test(g)||FY_JUNK.test(x.collectionName)||A==='various artists'||who.has(A))continue;who.add(A);
    const a=stock(x);if(a.owned)continue;a.fresh=chart||1;if(FY_AG[g])a.fg=FY_AG[g];FY_FRESH.push(a)}}
// How much new music you get (Rob, Dec 19: "what if that's what the person likes"): it starts at 1 in 4 and follows how you treat new records
// compared with older ones. Want or own new music more often than old and it climbs toward 3 in 5; keep skipping it and it falls to 1 in 8.
// A listen of 10 seconds or opening the album counts half. Kept in this browser with the rest of what Home learns.
function fyNewShare(m){const f=m.fs||{},rn=((f.nw||0)+1)/((f.nn||0)+4),ro=((f.ow||0)+1)/((f.on||0)+4);return Math.max(1/8,Math.min(3/5,.25*rn/ro))}
function fyNewCount(m,a,seen,win){m.fs??={};const k=a.fresh?'n':'o';if(seen)m.fs[k+'n']=(m.fs[k+'n']||0)+1;if(win)m.fs[k+'w']=(m.fs[k+'w']||0)+win}
// Records Apple has no preview for sink: Home moves them further down when it finds out (fdSink in feed.js) and scores them lower next time.
const FY_NP='going-gold.noprev',FY_NOPREV=new Set(SAFE.get(FY_NP)||[]);function fyNoPrev(a){if(!a?.id||FY_NOPREV.has(a.id))return;FY_NOPREV.add(a.id);SAFE.set(FY_NP,[...FY_NOPREV].slice(-500))}
// Critics' new-album picks (Rob, Dec 19): Pitchfork's latest reviews and Bandcamp's Album of the Day (functions/api/picks.js).
// They come as artist and title only; the cover lookup (fyCov) finds each one on Apple Music, and one it can't find never shows.
function fyPick(x){const k=norm(x.artist)+'|'+bare(x.title),had=idx.get(k);if(had)return had;let h=0;const id='pk-'+k;if(all.has(id))return all.get(id);for(const ch of id)h=(h*31+ch.charCodeAt(0))>>>0;
  const c=PAL[h%PAL.length],a={id,artist:x.artist,title:x.title,year:+String(x.date).slice(0,4)||new Date().getFullYear(),bg:c[0],ink:c[1],owned:false,spotify:'',cover:'',pressing:BLACK,shop:true};all.set(id,a);return a}
function fyPicksGet(){fetch('/api/picks').then(r=>r.ok?r.json():null).then(d=>{if(!d?.albums?.length)return;const who=new Set(FY_FRESH.map(a=>norm(a.artist)));
  const l=[];for(const x of d.albums){if(!x?.artist||!x?.title||who.has(norm(x.artist)))continue;const a=fyPick(x);if(a.owned)continue;who.add(norm(x.artist));a.fresh=a.fresh||'critic';a.pick=x.src==='bandcamp'?'bandcamp':'pitchfork';FY_FRESH.push(a);l.push(a)}
  // Their covers are looked up first, a batch now and the rest a little later, so Apple isn't asked too much at once.
  Promise.resolve(fill(l.slice(0,24))).then(()=>setTimeout(()=>fill(l.slice(24)),8e3),()=>{})}).catch(()=>{})}
function fyFreshGet(){if(PARTY||fyFreshAt)return;fyFreshAt=1;fyPicksGet();
  fetch('/api/fresh').then(r=>r.ok?r.json():null).then(d=>{if(d?.albums?.length)fyFreshAdd(d.albums)}).catch(()=>{fyFreshAt=0});
  Promise.all(FY_GCH.map(g=>fetch(`https://itunes.apple.com/us/rss/topalbums/limit=25/genre=${g}/json`).then(r=>r.ok?r.json():null).catch(()=>null))).then(ds=>{
    const L=ds.map(d=>[].concat(d?.feed?.entry||[]).map(x=>{const v=y=>y?.label,img=[].concat(x?.['im:image']||[]).pop();
      return{collectionId:+x?.id?.attributes?.['im:id']||0,collectionName:v(x?.['im:name']),artistName:v(x?.['im:artist']),releaseDate:v(x?.['im:releaseDate']),primaryGenreName:x?.category?.attributes?.label||'',artworkUrl100:/^https:\/\/[\w-]+\.mzstatic\.com\//.test(v(img)||'')?v(img).replace(/\/\d+x\d+bb\./,'/100x100bb.'):''}}));
    // Each genre's best few go in before any genre's tenth.
    const most=Math.max(0,...L.map(x=>x.length)),flat=[];for(let i=0;i<most;i++)for(const x of L)if(x[i])flat.push(x[i]);fyFreshAdd(flat,'genre')})}
// A record you passed in Home stays out for FY_BACK days.
const fyPassed=(m,id)=>{const t=m.pt?.[id];return!!t&&Date.now()-t<FY_BACK};
// A record you simply moved on from (no flick, no mark) counts nothing, and can come back after FY_SKIP days.
const FY_SKIP=30*864e5,fySkipped=(m,id)=>{const t=m.sk?.[id];return!!t&&Date.now()-t<FY_SKIP};
function fySkip(a){if(!a?.id)return;const m=flipMem();m.sk??={};m.sk[a.id]=Date.now();const ids=Object.keys(m.sk);if(ids.length>2000)for(const id of ids.sort((x,y)=>m.sk[x]-m.sk[y]).slice(0,ids.length-2000))delete m.sk[id];flipKeep(m);fyLog(a,'skip','d')}
// The next record for a Home crate: whatever's queued (more by an artist you just marked), else the best score, with a little luck.
// About one deal in five is a deliberate surprise from a genre you haven't seen lately, so it never gets stuck.
// Tune (js/components/tune.js): Less of keeps matching records out of the pool (tuKeep), More of lifts matching records (tuLift).
// Albums already dealt, kept in this browser for 30 days (Rob, Dec 20: "it's sometimes re-showing the same album"): by artist and title, so the same album from
// two sources, or after leaving Discover and coming back, or after a reload, never shows twice. Start over clears it with the rest of your taste.
const FY_DK=30*864e5,fyDealt=(m,a)=>{const t=m.dk?.[fyKey(a)];return!!t&&Date.now()-t<FY_DK};
function fyDealtAdd(m,a){m.dk??={};m.dk[fyKey(a)]=Date.now();const k=Object.keys(m.dk);if(k.length>1500)for(const x of k.sort((p,q)=>m.dk[p]-m.dk[q]).slice(0,k.length-1500))delete m.dk[x];flipKeep(m)}
// One album, however a source spells its title: the artist plus the title without anything in brackets.
const fyKey=a=>norm(String(a.artist).split(', ')[0])+'|'+norm(String(a.title).replace(/\s*[([][^)\]]*[)\]]/g,'').replace(/ - (single|ep)$/i,''));
function fyNext(m,seen,gone){const T=fyTaste(),G=fl.G,mode=fl.from,known=mode==='foryou'&&fyKnown(),recent=fl.recent||(fl.recent=[]),bt=new Map(BT.of===me?BT.l.map(x=>[x.a.id,x.who]):[]);
  const rj=new Set(m.rj||[]),ok=a=>a&&!gotIt(a)&&!rj.has(a.id)&&!seen.has(a.id)&&!fyPassed(m,a.id)&&!fySkipped(m,a.id)&&!gone(a)&&a.cover&&!fyDealt(m,a);// No cover, no deal: Home only shows records with a picture. And an album dealt before doesn't come back for 30 days.
  const L0=tuKeep([...fyPool(mode)].filter(ok));if(!L0.length)return null;const eras=fl.eras||(fl.eras=[]),eraNew=[...T.era.values()].reduce((x,v)=>x+Math.abs(v),0)<3&&!(tsPicks().e?.length||tsPicks().a?.length||tsPicks().add?.length);
  // Picks from the start screen (taste-start.js): the first 10 records come only from the genres picked, when there are enough, and no surprises yet.
  const TSG=mode==='foryou'?tsGenres():new Set(),early=TSG.size>0&&(fl.dn=(fl.dn||0)+1)<=(tsPicks().a?.length||tsPicks().add?.length?15:10),inG=a=>TSG.has(G(a))||TSG.has(a.start)||!!a.tsAdd||!!a.tsSim||tuLift(a)>0,TSE=early?new Set(tsPicks().ae||[]):new Set(),TSA=early?new Set([...(tsPicks().a||[]),...(tsPicks().add||[]).map(x=>x?.artist)].filter(Boolean).map(norm)):new Set(),Le=early?L0.filter(inG):[],L=Le.length?Le:L0;
  // New music gets its own slot (Rob, Dec 19: a good mix of new and old): about every 4th record comes from the new albums (Apple's charts and the critics' picks),
  // the one that best fits your taste. How often follows you (fyNewShare). Otherwise they compete with everything else.
  fl.dacc=(fl.dacc||0)+fyNewShare(m);const slot=fl.dacc>=1;if(slot)fl.dacc-=1;const NW=slot?L0.filter(a=>a.fresh):[],NWg=TSG.size?NW.filter(inG):[],NEW=early||NWg.length>1?NWg:NW,TUN=!NEW.length&&mode==='foryou'&&tuSlot()?tuRound(L).filter(a=>!(fl.ra||[]).slice(-5).includes(norm(a.artist))):[],// A Tune turn skips the artist you just saw (Dec 20: a More of Britney chip dealt only Britney).
    P=NEW.length?NEW:TUN.length?TUN:L;
  if(!NEW.length&&!early&&Math.random()<.2&&recent.length>=3){const fresh=L.filter(a=>!recent.slice(-5).includes(G(a)));if(fresh.length){const a=fresh[Math.floor(Math.random()*fresh.length)],g=G(a);recent.push(g);return{a,why:gName(g)?`Something different: ${gName(g)}`:'Something different'}}}
  let best=null,top=-1e9,why='';for(const a of P){const A=norm(a.artist),g=G(a),st=fyStyles(a),rs=runsOf(a),pl=T.play.has(A+'|'+norm(a.title)),fr=bt.get(a.id);
    let s=(a.category==='crown'?2.5:a.category?2:a.plat?(mode==='collector'?2.5:1.8):a.fresh?1.7:a.listed?1.2:1)+Math.random()*1.5;if(a.fresh&&!T.art.has(A))s+=.3;if(FY_NOPREV.has(a.id))s-=2.5;
    s+=1.6*Math.sign(T.art.get(A)||0)*Math.log1p(Math.abs(T.art.get(A)||0));
    let ss=0;for(const x of st){const v=T.sty.get(x)||0;ss+=.8*Math.sign(v)*Math.log1p(Math.abs(v))*fyW(x);const n=m.sp?.[x]||0;if(n>=FY_EASE)ss-=.6*(n-FY_EASE+1)*fyW(x)}s+=Math.max(-4,Math.min(4,ss));
    s+=(st.length?.5:.6)*Math.log1p(Math.max(0,T.gen.get(g)||0));if(a.start&&TSG.has(a.start))s+=2;else if(a.start&&!TSG.size&&!known)s+=1.2;// Genre counts on every record (Dec 20), and the starter shelf leads for the genres picked.s+=.8*Math.log1p(Math.max(0,...rs.map(x=>T.run.get(x.id)||0),0));
    {const e=fyEra(a),v=T.era.get(e)||0,n=m.ep?.[e]||0;if(e){s+=1.2*Math.sign(v)*Math.log1p(Math.abs(v));if(n>=FY_EASE)s-=.5*(n-FY_EASE+1);
      if(eraNew){if(e===eras[eras.length-1])s-=1;else if(!eras.slice(-5).includes(e))s+=.6}}}// While we don't know your generation yet, the first records spread across them.
    s+=tuLift(a);if(pl)s+=2.5;if(fr)s+=pl?4:1.5;if(known&&fl.extra.has(a.id))s+=1;
    if(TSA.has(A))s+=2.5;else if(early&&a.tsSim)s+=1.5;else if(known&&a.tsSim&&!T.art.has(A)&&(fl.rs||[]).slice(-8).filter(Boolean).length<2)s+=3.5+.8*Math.log1p(Math.max(0,a.simOf?T.art.get(norm(a.simOf))||0:0));// Artists like the ones on your shelf and playlists get a look, about 2 in every 8 records at most (Dec 20).
    if(TSE.size&&!TSA.has(A)){const e=fyEra(a);if(e&&!TSE.has(e))s-=2}// The decades of the artists tapped lead the first records (Rob, Dec 20: Britney and Gaga should mean '90s and 2000s pop).
    // Artists tapped or added on the start screen show up in the first 10, and so do artists like them (Dec 20).
    if((fl.ra||[]).slice(-5).includes(A))s-=20;// The same artist again within 5 records only if nothing else fits (Dec 20; -4 lost to a tapped artist's boosts, Rob saw Britney 4 times in 6).
    if(early&&TSG.size>1&&(fl.rp||[]).slice(1-TSG.size).includes(TSG.has(a.start)?a.start:g))s-=2.5;// With several genres picked, the first records take turns between them (Dec 20).
    const last=recent[recent.length-1],pk=TSG.has(g);if(g&&g===last)s-=pk?(early?0:.8):known?2.5:3.5;else if(g&&recent.slice(-3).includes(g))s-=pk?(early?0:.3):known?1:1.5;
    if(s>top){top=s;best=a}}
  const a=best,A=norm(a.artist),g=G(a),st=fyStyles(a),pl=T.play.has(A+'|'+norm(a.title)),fr=bt.get(a.id),r=runsOf(a).find(x=>(T.run.get(x.id)||0)>0&&x.albums.some(y=>y.owned)),hs=st.filter(x=>(T.sty.get(x)||0)>.9&&!FY_BROAD.has(x)).sort((x,y)=>T.sty.get(y)-T.sty.get(x))[0];recent.push(g);if(recent.length>12)recent.shift();(fl.ra||=[]).push(A);(fl.rs||=[]).push(a.tsSim?1:0);if(fl.rs.length>12)fl.rs.shift();fyDealtAdd(m,a);if(fl.ra.length>12)fl.ra.shift();(fl.rp||=[]).push(TSG.has(a.start)?a.start:g);if(fl.rp.length>12)fl.rp.shift();eras.push(fyEra(a));if(eras.length>12)eras.shift();const ea=fyEra(a),he=ea&&(T.era.get(ea)||0)>=2;
  why=fr?`${btWhy(fr)}, and on your playlists`:pl?'From your playlists':T.own.has(A)?`You have ${T.own.get(A).title}, by the same artist`:T.wnt.has(A)?`You want ${T.wnt.get(A).title}, by the same artist`:a.simOf&&norm(a.simOf)!==A?`People who play ${a.simOf} play this too`:fl.extra.get(a.id)||(hs?`Because you dig ${hs}`:a.pick==='bandcamp'?'Bandcamp’s Album of the Day':a.pick==='pitchfork'?'New, and just reviewed by Pitchfork':a.fresh==='genre'&&a.genre?`New in ${a.genre} on Apple Music`:a.fresh?'New and popular on Apple Music':he&&!a.category&&!a.plat?`More from ${FY_ERA[ea]}`:r?`On ${runName(r)}, like your ${r.albums.find(y=>y.owned).title}`:a.plat?`A ${GRAIL}: ${a.plat.rare}`:a.category&&gName(g)?`${gName(g)} legend: ${CAT[a.category].replace(/^\S+ /,'')}`:a.category?'A legend':runsOf(a)[0]?`On ${runName(runsOf(a)[0])}`:'Worth a look');
  return{a,why}}
// Swipes in a Home crate, on top of what flipMark already does for artists, genres and runs: styles, and when a pass was made.
// A skip after you listened (10s with sound) or opened the album means "like it, just not this record on vinyl" (Rob, Dec 19):
// it only hides that record for a while, and counts nothing against its style or era. The artist never drops on a skip.
function fyMark(a,k){if(!FY_MODES.includes(fl?.from))return;const m=flipMem();m.s??={};m.sp??={};m.pt??={};
  const e=fyEra(a);m.e??={};m.ep??={};
  if(k==='pass'){m.pt[a.id]=Date.now();if(!fyLiked.has(a.id)){for(const s of fyStyles(a))m.sp[s]=(m.sp[s]||0)+1;if(e)m.ep[e]=(m.ep[e]||0)+1}}else{const w=k==='got'?1:.6;for(const s of fyStyles(a)){m.s[s]=(m.s[s]||0)+w*fyW(s);m.sp[s]=0}if(e){m.e[e]=(m.e[e]||0)+w;m.ep[e]=0}}
  fyNewCount(m,a,1,k==='pass'?0:1);fyPrune(m);flipKeep(m);fyT=null;fyLog(a,k,'d')}
// Not for me (Rob, Dec 19): a hard no, as strong as Own it is a yes. The artist and the record's styles drop, and that record never comes back.
function fyNo(a,undo){const m=flipMem(),A=norm(a.artist),d=undo?-1:1;m.s??={};m.rj??=[];m.a[A]=(m.a[A]||0)-3*d;for(const x of fyStyles(a))m.s[x]=(m.s[x]||0)-d*fyW(x);{const e=fyEra(a);if(e){m.e??={};m.e[e]=(m.e[e]||0)-d*.5}}
  if(undo){m.rj=m.rj.filter(x=>x!==a.id);m.seen=m.seen.filter(x=>x!==a.id)}else{m.rj.push(a.id);if(m.rj.length>3000)m.rj.shift();m.seen.push(a.id);fyLog(a,'reject','d')}flipKeep(m);fyT=null}
// A light like: playing it, putting it on the turntable, or opening its album page. Counted once per record per visit.
const fyLiked=new Set();function fyLike(a,how){if(!a?.id||PARTY||fyLiked.has(a.id))return;fyLiked.add(a.id);const m=flipMem(),A=norm(a.artist);m.s??={};m.a[A]=(m.a[A]||0)+.5;for(const s of fyStyles(a))m.s[s]=(m.s[s]||0)+.3*fyW(s);{const e=fyEra(a);if(e){m.e??={};m.e[e]=(m.e[e]||0)+.3}}fyNewCount(m,a,0,.5);flipKeep(m);fyT=null;fyLog(a,how||'like','o')}
// Listening counts as much as Want it (Rob, Dec 20: "listening to a song for a little is as powerful a signal as wanting it"):
// 10 seconds of a Home preview with the sound on. It teaches taste the same as Want it, once per record per visit, but adds nothing to your picks.
const fyHeard=new Set();function fyHear(a){if(!a?.id||PARTY||fyHeard.has(a.id))return;fyHeard.add(a.id);fyLiked.add(a.id);const m=flipMem(),A=norm(a.artist),g=fl?.G?.(a);m.s??={};m.sp??={};
  m.a[A]=(m.a[A]||0)+1.5;if(g)m.g[g]=(m.g[g]||0)+.5;for(const x of runsOf(a))m.r[x.id]=(m.r[x.id]||0)+1;for(const s of fyStyles(a)){m.s[s]=(m.s[s]||0)+.6*fyW(s);m.sp[s]=0}
  {const e=fyEra(a);if(e){m.e??={};m.e[e]=(m.e[e]||0)+.6;m.ep??={};m.ep[e]=0}}fyNewCount(m,a,0,1);m.ny=(m.ny||0)+1;flipKeep(m);fyT=null;fyLog(a,'hear','o')}
// Sharing a record is a strong yes (Rob, Dec 19: "almost as high as want and own"): it counts nearly as much as Want it, once per record,
// it doesn't go into Unsaved, and moving on after a share isn't a skip.
const fyShared=new Set();function fyShare(a){if(!a?.id||PARTY||fyShared.has(a.id))return;fyShared.add(a.id);const m=flipMem(),A=norm(a.artist),g=fl?.G?.(a);m.s??={};
  m.a[A]=(m.a[A]||0)+1.2;if(g)m.g[g]=(m.g[g]||0)+.4;for(const x of runsOf(a))m.r[x.id]=(m.r[x.id]||0)+.8;for(const s of fyStyles(a))m.s[s]=(m.s[s]||0)+.5*fyW(s);
  {const e=fyEra(a);if(e){m.e??={};m.e[e]=(m.e[e]||0)+.5;m.ep??={};m.ep[e]=0}}if(!m.seen.includes(a.id))m.seen.push(a.id);fyNewCount(m,a,1,.8);m.ny=(m.ny||0)+1;flipKeep(m);fyT=null;fyLog(a,'share','o')}
// Forgiving the old skips (Rob, Dec 20): before the 2-second rule went live (FY_CUT), every swipe on in Home counted as a pass.
// The browser kept no timing for those, so once, every Home pass from before then is forgiven: the artist gets its point back,
// the "passes in a row" counts start fresh, and the record moves to the free-skip list, so it can come back 30 days after that skip.
// A record's artist isn't always known yet when this runs (new-music cards load later), so those wait in m.fvq and are refunded once seen, for up to 14 days.
const FY_CUT=1797731518000;
function fyForgive(){const m=flipMem();if(!m||m.fvd)return;m.fvd=Date.now();m.fvq=[];m.sk??={};
  for(const[id,t]of Object.entries(m.pt||{}))if(t<FY_CUT){m.fvq.push(id);delete m.pt[id];m.sk[id]=t;m.seen=(m.seen||[]).filter(x=>x!==id)}
  m.sp={};m.ep={};flipKeep(m);fyT=null;fyForgiveStep()}
function fyForgiveStep(){const m=flipMem();if(!m?.fvq?.length)return;if(Date.now()-m.fvd>14*864e5){m.fvq=[];return flipKeep(m)}
  const left=[];for(const id of m.fvq){const a=all.get(id),A=a?norm(a.artist):id.startsWith('pk-')?id.slice(3).split('|')[0]:'';
    if(!A){left.push(id);continue}m.a[A]=(m.a[A]||0)+1;if(m.no?.[A]>0)m.no[A]=Math.max(0,m.no[A]-1)}
  if(left.length!==m.fvq.length){m.fvq=left;flipKeep(m);fyT=null}}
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
async function fyReset(){const m=flipMem();Object.assign(m,{a:{},g:{},r:{},no:{},s:{},sp:{},pt:{},sk:{},seen:[]});flipKeep(m);fyT=null;fyQ=[];const id=anonNew();
  if(live&&!TEST&&id)try{await fetch('/api/taste',{method:'DELETE',headers:{'content-type':'application/json'},body:JSON.stringify({id})})}catch{}}
// ---------- The Home crate ----------
const FY_NAME={foryou:'For you',collector:"Collector's edition",friends:'Borrowed Tastes'};
const fyChipsOK=()=>FY_MODES.filter(k=>k!=='friends'||me&&SOON.friends&&!PARTY);
const fyChips=(on,attr='fyc')=>`<div class="crf fyc" role="group" aria-label="Which crate">${fyChipsOK().map(k=>`<button data-${attr}="${k}" aria-pressed="${on===k}">${FY_NAME[k]}</button>`).join('')}</div>`;
// Deal a Home crate and open it on top.
// Home's crates now open as the full-screen feed (js/discover/feed.js).
function fyStart(){return fdStart('foryou')}
// Records with no cover yet look one up on Apple a batch at a time while you flip, so they can join later deals.
function fyCov(mode,n=0){const l=[...fyPool(mode)].filter(a=>!a.cover&&!a.noArt);if(!l.length||n>8)return;Promise.resolve(fill(l.slice(0,24))).then(()=>{tsCovKeep();setTimeout(()=>isHome()&&fyCov(mode,n+1),4e3)},()=>{})}
// The Home tab's own page, under the crate: the same chips, how it learns, and Unsaved. Entering Home opens the crate right away.
// Each visit starts on For you; a chip you tap holds for the rest of the visit.
function fyHome(){fdDraw()}

// Coming back to Home picks up the crate where you left it; otherwise it deals For you (or the chip you tapped earlier this visit).
function fyOpen(){fdDraw()}
// When a Home crate runs out of records to deal.
function fyEnd(){const n=pileN(),mode=fl.from,other=mode==='foryou'?'collector':'foryou',again=()=>{fl.deck={k:'x',l:flipDeal(12)};if(!fl.deck.l.length){fl.deck=null;return dkSay(`That's everything ${FY_NAME[mode]} has right now`,'You\'ve flipped every record it can deal. Try the other crate, or search for anything.',[...n?[['Review and submit','',openPile]]:[],[`Flip ${FY_NAME[other]}`,n?'o':'',()=>fyStart(other)],['Search','o',()=>{box.close();enter('search')}]])}flipOpen()};
  dkSay(`That's all ${set.length}`,n?`${plural(n,'record')} ${n===1?'is':'are'} unsaved. Nothing goes to Discogs until you submit.`:'Nothing caught your eye this time. Keep going and it keeps learning.',[...n?[['Review and submit','',openPile]]:[],['Keep flipping',n?'o':'',again],[`Flip ${FY_NAME[other]}`,'o',()=>fyStart(other)]])}
// Chips: on the crate itself, and on the Home page below it.
box.addEventListener('click',e=>{const b=e.target.closest('[data-fyc]');if(!b)return;e.stopPropagation();if(b.getAttribute('aria-pressed')==='true')return;fyStart(b.dataset.fyc)},true);
drawer.addEventListener('click',e=>{const b=e.target.closest('[data-fyh]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();if(room!=='flip'){if(!fl)flipRoom();fl.last=b.dataset.fyh;box.close();enter('flip');oneView('browse');return scrollTo({top:0,behavior:'auto'})}fyStart(b.dataset.fyh)},true);
// The For you crate as the first crate in your Library (Rob, Dec 19: it takes the place of the Discover button). A tap opens it in Home.
const fyTile=()=>{const l=crates.filter(c=>c.five).flatMap(c=>c.five).filter(a=>a.cover&&!gotIt(a)),pick=[...Array(4)].map((_,i)=>l[(localDay()*7+i*13)%Math.max(1,l.length)]).filter(Boolean);return crateTile({id:'fy',name:'For you',bg:'#3a2f5c',ink:'#fff'},pick,'Swipe to find your next record').replace('data-c="fy"','data-fyh="foryou"')};
// Closing the crate leaves Home's own page showing, with a button to start flipping again.
box.addEventListener('close',()=>{if(ONE&&room==='flip'&&fl&&!fl.pick&&!fl.view)setTimeout(()=>{if(!box.open&&room==='flip')flipDraw()})});
// What Home has learned, for the Taste profile: the styles you dig most, and a way to start over.
const fyTop=(n=8)=>Object.entries(flipMem().s||{}).filter(([s,v])=>v>.5&&!FY_BROAD.has(s)).sort((a,b)=>b[1]-a[1]).slice(0,n).map(x=>x[0].replace(/(^|[\s-])\p{L}/gu,c=>c.toUpperCase()));
