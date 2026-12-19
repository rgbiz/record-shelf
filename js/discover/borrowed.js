// Borrowed Tastes: a Discover crate of albums your friends own that have songs on your Spotify playlists, minus anything you own or want.
// Your browser reads the crates of the friends you follow from Discogs, the same way their profiles do. They stay in this tab for ten minutes,
// nothing is sent anywhere, and nothing changes on Discogs.
const BT={of:'',st:'',l:[],at:0,skip:0,n:0},BTF=12,BTP=3;// at most 12 friends, and the newest 3 pages of each one's crate
// An album's names, plus the same names with anything in brackets dropped, so "Folklore (Deluxe Version)" still meets "folklore".
const btKeys=a=>[...keys(a),...keys({...a,title:String(a.title||'').replace(/\s*[([][^)\]]*[)\]]/g,'')})];
// Your playlist albums that sit in friends' crates, each with the friends who own it. The most-owned come first.
function btMatch(shelves,plays){const by=new Map();for(const d of plays||[])if(d?.artist&&d?.title)for(const k of btKeys(d))if(!by.has(k))by.set(k,d);
  const hit=new Map();for(const[n,rows]of shelves)for(const r of rows||[]){if(!r?.artist||!r?.title)continue;const d=btKeys(r).map(k=>by.get(k)).find(Boolean);if(!d)continue;
    const id=d.spotify||d.id,h=hit.get(id)||{d,who:[]};if(!h.who.includes(n))h.who.push(n);hit.set(id,h)}
  return[...hit.values()].sort((x,y)=>y.who.length-x.who.length)}
const btWhy=w=>w.length===1?`In ${w[0]}'s crate`:w.length===2?`In ${w[0]}'s and ${w[1]}'s crates`:`In ${w[0]}'s crate and ${w.length-1} more`;
// Previews only: made-up friends own some of the sample playlists' albums, so the crate can be tried without Discogs.
const btFake=n=>{const L=[...all.values()].filter(a=>a.listed&&a.spotify),o=n.length%5;return[...L.slice(56+o,72+o),...L.slice(200,210)].map(a=>({artist:a.artist,title:a.title}))};
async function btShelf(n){const k='going-gold.bt.'+n;try{const c=JSON.parse(sessionStorage.getItem(k));if(c&&Date.now()-c.at<6e5)return c.rows}catch{}
  let l=[];if(TEST)l=btFake(n);else{let p=1,pages=1;do{const d=await shelfPage('records',n,p);pages=d.pages;l.push(...d.rows.map(r=>({artist:r.artist,title:r.title})))}while(++p<=Math.min(pages,BTP))}
  try{sessionStorage.setItem(k,JSON.stringify({at:Date.now(),rows:l}))}catch{}return l}
// One friend at a time, so Discogs isn't asked too much at once. A friend whose Discogs crate is private is skipped and counted.
function btLoad(){if(BT.of===me&&BT.st==='busy')return BT.run;if(BT.of===me&&/^(ok|none|nofriends)$/.test(BT.st)&&Date.now()-BT.at<6e5)return Promise.resolve();
  Object.assign(BT,{of:me,st:'busy',l:[],skip:0,n:0});
  return BT.run=(async()=>{try{if(!me){BT.st='out';return}if(!FR.me)FR.me=await fapi('GET','me');const fs=(FR.me.following||[]).filter(f=>f?.name&&!f.private).map(f=>f.name).slice(0,BTF);BT.n=fs.length;
      if(!fs.length){BT.st='nofriends';return}
      const sh=[];for(const n of fs){try{sh.push([n,await btShelf(n)])}catch(e){if(e?.code==='login'||e?.code==='busy'){if(!sh.length)throw e;break}BT.skip++}}
      const l=btMatch(sh,dg2()).map(h=>({a:fromDigi(h.d),who:h.who})).filter(x=>!gotIt(x.a)).sort(()=>Math.random()-.5).sort((x,y)=>y.who.length-x.who.length);
      BT.l=l;BT.st=l.length?'ok':'none'}catch(e){BT.st='err';BT.err=e?.code||'discogs'}finally{BT.at=Date.now()}})()}
// Tapping the crate: look through friends' crates, then deal what turned up like any other Discover crate.
async function btOpen(){fl.pick='friends';flipDraw();await btLoad();if(fl.pick!=='friends'||room!=='flip')return;if(BT.st!=='ok')return flipDraw();
  const m=flipMem();m.mode='friends';flipKeep(m);fl.pick='';fl.from='friends';fl.src='you';fl.q=[];fl.card=null;fl.deck={k:'x',l:flipDeal(12)};
  if(!fl.deck.l.length){fl.deck=null;fl.from='';fl.pick='friends';BT.st='done';return flipDraw()}flipOpen()}
// What the crate shows while it looks, or when there's nothing to deal.
function btHome(pile){const st=BT.of===me?BT.st:'',hd=t=>`<h2 class="sr">Discover: Borrowed Tastes</h2><div class="flc"><button class="lk fbk" data-fx="back">‹ Discover</button><h3 class="fq">${t}</h3><div class="flock">`,mix='<button class="btn o" data-fx="pick:mix">Flip the Legends mix instead</button>',
    skip=BT.skip?`<p class="fine">${plural(BT.skip,'friend')} ${BT.skip>1?'keep their crates':'keeps a crate'} private on Discogs, so ${BT.skip>1?'they\'re':'it\'s'} not in here.</p>`:'',end=`</div>${pile}</div>`;
  if(!st||st==='busy')return body(hd('Looking through your friends\' crates…')+`<p>Checking which albums from your playlists your friends own on vinyl.</p>`+end);
  if(st==='out')return body(hd('Borrowed Tastes needs friends')+`<p>Connect Discogs and follow a few friends. Then this crate deals albums from their crates that have songs on your playlists.</p><a class="btn" href="${esc(signin())}">Connect Discogs</a>${mix}`+end);
  if(st==='nofriends')return body(hd('Follow a few friends first')+`<p>This crate deals albums from your friends' crates that have songs on your playlists. Follow someone and it fills in.</p><button class="btn" data-fx="tofriends">Find friends</button>${mix}`+end);
  if(st==='err')return body(hd('Couldn\'t look through their crates')+`<p>${esc(DG[BT.err]||DG.discogs)}</p><button class="btn" data-fx="btagain">Try again</button>${mix}`+end);
  return body(hd(st==='done'?'You\'ve been through them all':'Nothing in common yet')+`<p>${st==='done'?'Every album your friends own from your playlists is in Unsaved or already passed on.':`None of the albums on your playlists are in the crates of the ${plural(BT.n,'friend')} you follow, or you already own or want them.`} Add another playlist or follow more friends to fill it.</p>${skip}<button class="btn" data-fx="tofriends">Find friends</button>${mix}`+end)}
