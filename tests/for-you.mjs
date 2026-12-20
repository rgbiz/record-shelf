// Checks Home's For you picking (js/discover/for-you.js) in plain Node, no browser: who sees what in their first flips,
// that swipes steer it, that passes never come back and a style only eases off after several passes.
import fs from 'node:fs';import vm from 'node:vm';
const dir=new URL('.',import.meta.url).pathname,src=fs.readFileSync(dir+'../js/discover/for-you.js','utf8'),G=JSON.parse(fs.readFileSync(dir+'../data/must-haves.json','utf8'));
const t=(ok,m,x='')=>console.log(`${ok?'ok':'FAIL'} ${m}`,ok?'':JSON.stringify(x));
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim().replace(/^the /,'');
function world({owned=[],wants=[],plays=[],ts=[],shelf=[]}={}){
  const all=new Map(),crates=[];for(const g of G){const five=g.albums.map(a=>({...a,crate:g.id,listed:true,cover:'x'}));five.forEach(a=>all.set(a.id,a));crates.push({id:g.id,name:g.name,five})}
  const mine=[];for(const[id,sty]of owned){const a=all.get(id)||{id,artist:id,title:id,cover:'x'};a.owned=true;a.sty=sty;all.set(id,a);mine.push(a)}for(const id of wants){const a=all.get(id);a.want=true}
  let mem={a:{},g:{},r:{},no:{},seen:[],pile:[],mode:'foryou'};const noop=()=>{};
  const ctx={console,Math,Date,Object,Set,Map,Array,String,Number,JSON,Promise,setTimeout:noop,clearTimeout:noop,crypto:globalThis.crypto,
    all,crates,mine,FINDS:[],RUNS:[],me:'',live:false,TEST:'',PARTY:'',SOON:{friends:true},GRAIL:'Grail',CAT:{crown:'👑 The crown',blueprint:'📐 Blueprint',gateway:'🚪 Gateway',cult:'🕯 Cult',modern:'✨ Modern'},
    BT:{of:'x',l:[]},norm,dg2:()=>plays,taste:()=>[],tasteOK:()=>mine.length+wants.length>=10||plays.length>0,plOK:()=>plays.length>0,
    flipMem:()=>mem,flipKeep:m=>{mem=m},runsOf:()=>[],runName:x=>x.name,gName:g=>crates.find(c=>c.id===g)?.name||'',btWhy:w=>'In '+w[0]+"'s crate",
    fromDigi:d=>{let a=all.get(d.id);if(!a){a={...d,cover:'x'};all.set(d.id,a)}return a},gotIt:a=>!!(a.owned||a.want||mem.pile.some(p=>p.id===a.id)),
    isFlip:()=>true,tsGenres:()=>new Set(ts),tsPicks:()=>({g:ts}),tsPool:()=>shelf,tsCovKeep:()=>{},tuKeep:L=>L,tuLift:()=>0,tuPool:()=>[],tuSlot:()=>false,get:()=>Promise.resolve({}),SAFE:{get:()=>null,set:noop},box:{addEventListener:noop},drawer:{addEventListener:noop},rooms:{flip:noop},addEventListener:noop,document:{}};
  vm.createContext(ctx);vm.runInContext(src+'\n;this.fyNext=fyNext;this.fyMark=fyMark;this.fyStyles=fyStyles;this.fyNo=fyNo;this.fyEra=fyEra;this.fyNewShare=fyNewShare;this.fyShare=fyShare;this.fyHear=fyHear;this.fySkip=fySkip;this.fySkipped=fySkipped;this.fyForgive=fyForgive;this.fyForgiveStep=fyForgiveStep;',ctx);
  ctx.fl={from:'foryou',extra:new Map(),G:a=>a.crate||'',recent:[]};ctx.mem=()=>mem;return ctx}
const deal=(w,n,act)=>{const out=[];for(let i=0;i<n;i++){const m=w.mem(),seen=new Set(m.seen),c=w.fyNext(m,seen,a=>(m.no[norm(a.artist)]||0)>=2);if(!c)break;out.push(c);m.seen.push(c.a.id);if(act)act(c.a,w)}return out};

// Someone brand new: ten flips, never the same genre twice in a row, and every card says why it's there.
{const w=world(),l=deal(w,10),g=l.map(c=>c.a.crate);
  t(l.length===10,'a brand-new explorer gets ten records from the Legends',l.length);
  t(g.every((x,i)=>i===0||x!==g[i-1]),'no two flips in a row from the same genre',g);
  t(new Set(g).size>=7,'the first ten spread across at least seven genres',[...new Set(g)]);
  t(l.every(c=>c.why&&c.why!=='undefined'),'every card says why it was dealt',l.map(c=>c.why))}

// Swipes steer it: want two hip-hop records and hip-hop comes up more after.
{let more=0,base=0;for(let r=0;r<30;r++){const w=world(),hip=G.find(g=>/hip/i.test(g.id));const m=w.mem();for(const a of hip.albums.slice(0,2)){m.pile.push({id:a.id,kind:'want'});m.a[norm(a.artist)]=3;m.g[hip.id]=1}more+=deal(w,12).filter(c=>c.a.crate===hip.id).length;base+=deal(world(),12).filter(c=>c.a.crate===hip.id).length}
  t(more>base,'after wanting hip-hop records, hip-hop comes up more often',{more,base})}

// Passed records never come back, even in a fresh deal.
{const w=world(),first=deal(w,5,(a,w)=>w.fyMark(a,'pass')),m=w.mem();m.seen=[];const again=deal(w,40);
  t(!again.some(c=>first.some(f=>f.a.id===c.a.id)),'a record you passed is never dealt again',again.map(c=>c.a.id))}

// A style only eases off after five passes in a row in it; one want starts the count again.
{const w=world(),m=w.mem();m.s={};m.sp={};const a={id:'x',artist:'Y',title:'Z',sty:['Street Punk']};w.fl.from='foryou';
  for(let i=0;i<4;i++)w.fyMark(a,'pass');t(w.mem().sp['street punk']===4,'four passes are only counted, not yet an ease-off',w.mem().sp);
  w.fyMark(a,'want');t(w.mem().sp['street punk']===0&&w.mem().s['street punk']>0,'one want in that style starts the count again and pushes it up',w.mem())}

// Someone we know: their own records' styles steer it, and their playlist albums come in beyond the Legends.
{const own=[...Array(10)].map((_,i)=>['own'+i,['Post-Hardcore','Emo']]),w=world({owned:own,plays:[{id:'p1',artist:'From Autumn to Ashes',title:'Too Bad You\'re Beautiful',sty:['Post-Hardcore','Screamo']}]}),l=deal(w,15);
  t(l.some(c=>c.a.id==='p1'),'a known collector gets albums from their playlists, beyond the Legends',l.map(c=>c.a.id));
  const p=l.find(c=>c.a.id==='p1');t(p&&/playlist/i.test(p.why),'and the card says it came from their playlists',p?.why)}

// Collector's edition sticks to the Legends and Grails, even for someone we know.
{const w=world({plays:[{id:'p1',artist:'A',title:'B'}]});w.fl.from='collector';const l=deal(w,30);
  t(l.every(c=>c.a.listed),"Collector's edition deals only Legends and Grails",l.filter(c=>!c.a.listed).map(c=>c.a.id))}
// A record with no cover never gets dealt in Home.
{const w=world();const bare=w.crates[0].five[0];delete bare.cover;const l=deal(w,60);
  t(!l.some(c=>c.a===bare),'a record with no cover is never dealt')}
// Not for me: that record never comes back, and the artist drops hard (as hard as Own it lifts).
{const w=world(),x=w.crates[1].five[0];w.fyNo(x);const m=w.mem();
  t(!deal(w,80).some(c=>c.a===x),'a record marked Not for me is never dealt again');t(m.a[norm(x.artist)]===-3,'and its artist drops by as much as Own it would lift it',m.a[norm(x.artist)]);
  w.fyNo(x,1);t(!(w.mem().rj||[]).includes(x.id)&&(w.mem().a[norm(x.artist)]||0)===0,'taking it back undoes both')}
// Generations: someone brand new sees several eras up front; someone into the 2010s gets more of them.
{const w=world(),l=deal(w,10),e=new Set(l.map(c=>w.fyEra(c.a)));t(e.size>=4,'a brand-new explorer sees at least four generations in the first ten',[...e])}
{const ids=G.flatMap(g=>g.albums).filter(a=>a.year>=2010&&a.year<2020).map(a=>a.id),n=(w,l)=>l.filter(c=>w.fyEra(c.a)==='10s').length;
  let base=0,into=0;for(let i=0;i<5;i++){const w0=world();base+=n(w0,deal(w0,20));const w1=world({wants:ids.slice(0,4)});into+=n(w1,deal(w1,20))}
  t(into>base*1.4,'after wanting a few 2010s records, more 2010s records come up',{base,into})}
// New music: 1 in 4 to start, more for someone who wants new records more often than old ones, less for someone who keeps skipping them.
{const w=world();t(Math.abs(w.fyNewShare({})-.25)<1e-9,'new music starts at 1 in 4',w.fyNewShare({}));
  const fan=w.fyNewShare({fs:{nn:20,nw:8,on:40,ow:4}}),skip=w.fyNewShare({fs:{nn:30,nw:0,on:40,ow:8}});
  t(fan>.45,'someone who wants new records more often gets more of them',fan);t(skip<=.13,'someone who skips new records gets 1 in 8',skip)}
// Sharing counts almost as much as Want it, and only once.
{const w=world(),x=w.crates[2].five[0];w.fyShare(x);w.fyShare(x);const m=w.mem();t(Math.abs((m.a[norm(x.artist)]||0)-1.2)<1e-9,'sharing a record lifts its artist almost as much as Want it, once',m.a[norm(x.artist)]);
  t(!deal(w,60).some(c=>c.a===x),'and the shared record is not dealt again')}

// Listening counts as much as Want it (Rob, Dec 20): same push for the artist and its styles, once per record, and nothing goes into your picks.
{const w=world(),m=w.mem();m.s={};const a={id:'h1',artist:'Hear Me',title:'T',sty:['Emo']};w.fyHear(a);w.fyHear(a);
  const v=w.mem();t(v.a['hear me']===1.5&&Math.abs(v.s['emo']-.6)<1e-9,'a 10-second listen pushes the artist and style up like Want it, once',v);
  t(!v.pile.length,'a listen adds nothing to your picks',v.pile)}
// Moving on without a quick flick counts nothing (Rob, Dec 20): no taste change, and the record can come back later, not this month.
{const w=world(),first=deal(w,3),m=w.mem(),before=JSON.stringify(m.a);for(const c of first)w.fySkip(c.a);m.seen=[];
  t(JSON.stringify(w.mem().a)===before,'a plain skip changes nothing about your taste',w.mem().a);
  const again=deal(w,40);t(!again.some(c=>first.some(f=>f.a.id===c.a.id)),'a skipped record stays out for a while',again.map(c=>c.a.id));
  const m2=w.mem();for(const id in m2.sk)m2.sk[id]-=31*864e5;t(!w.fySkipped(m2,first[0].a.id),'and can come back after 30 days',m2.sk)}

// Old skips are forgiven once (Rob, Dec 20): Home passes from before the 2-second rule give the artist its point back and become free skips.
{const w=world(),m=w.mem(),a=G[0].albums[0],b=G[1].albums[0],A=norm(a.artist),B=norm(b.artist),old=1797731518000-5e3,nw=1797731518000+5e3;
  m.a[A]=-1;m.no[A]=1;m.a[B]=-1;m.no[B]=1;m.pt={[a.id]:old,[b.id]:nw,'apple-123':old};m.sp={rock:3};m.seen=[a.id,b.id];
  w.fyForgive();const v=w.mem();
  t(v.a[A]===0&&v.no[A]===0&&!v.pt[a.id]&&v.sk[a.id]===old&&!v.seen.includes(a.id),'an old skip gives the artist its point back and becomes a free skip',v);
  t(v.a[B]===-1&&v.pt[b.id]===nw,'a skip made after the new rule is left alone',v);
  t(v.fvq.length===1&&v.fvq[0]==='apple-123'&&!Object.keys(v.sp).length,'an artist not known yet waits, and the passes-in-a-row counts start fresh',v);
  w.all.set('apple-123',{id:'apple-123',artist:'New Band'});v.a['new band']=-1;w.fyForgiveStep();t(w.mem().a['new band']===0&&!w.mem().fvq.length,'and is refunded once its artist is known',w.mem());
  const before=JSON.stringify(w.mem());w.fyForgive();t(JSON.stringify(w.mem())===before,'it only ever runs once',w.mem())}

// The start screen (taste-start.js): picking Country means the first ten records are all country, back to back, and the starter shelf leads.
{const shelf=['Garth Brooks|No Fences','Shania Twain|Come On Over','Chris Stapleton|Traveller'].map((x,i)=>{const[artist,title]=x.split('|');return{id:'pk-c'+i,artist,title,year:1995,cover:'x',fg:'country',start:'country',sty:['country pop']}}),
  w=world({ts:['country'],shelf});w.fl.G=a=>a.crate||a.fg||'';const l=deal(w,10),g=l.map(c=>c.a.crate||c.a.fg);
  t(g.slice(0,8).every(x=>x==='country'),'with Country picked, the 8 country records there are come first, back to back',g);
  t(l.slice(0,3).some(c=>c.a.start),'a starter record is among the first three',l.map(c=>c.a.title))}
// Several genres picked: the first records take turns between them, so none waits until record 7.
{const pk=['country','jazz','metal'],w=world({ts:pk});w.fl.G=a=>a.crate||a.fg||'';const g=deal(w,6).map(c=>c.a.crate||c.a.fg);t(pk.every(x=>g.slice(0,3).includes(x))&&pk.every(x=>g.slice(3,6).includes(x)),'with Country, Jazz and Metal picked, each shows up in the first three and again in the next three',g)}
// An artist tapped on the start screen shows up in the first records.
{const shelf=['Chris Stapleton|Traveller','Garth Brooks|No Fences','Shania Twain|Come On Over','Patsy Cline|Greatest Hits','Merle Haggard|Mama Tried','Waylon Jennings|Dreaming My Dreams','Lainey Wilson|Bell Bottom Country','Zach Bryan|American Heartbreak'].map((x,i)=>{const[artist,title]=x.split('|');return{id:'pk-x'+i,artist,title,year:2000,cover:'x',fg:'country',start:'country',sty:['country']}}),w=world({ts:['country'],shelf});w.fl.G=a=>a.crate||a.fg||'';const tp=w.tsPicks;w.tsPicks=()=>({g:['country'],a:['Chris Stapleton']});
  let hit=0;for(let r=0;r<20;r++){const w2=world({ts:['country'],shelf:shelf.map(x=>({...x}))});w2.fl.G=w.fl.G;w2.tsPicks=w.tsPicks;if(deal(w2,3).some(c=>c.a.artist==='Chris Stapleton'))hit++}t(hit>=18,'an artist tapped on the start screen is almost always in the first three',hit)}
// A tapped artist with many albums (Rob, Dec 20: Britney came up 4 times in 6, and ...Baby One More Time twice):
// no artist twice within 5 records, and one album never twice even when two sources spell it differently.
{const bs=['...Baby One More Time','...Baby One More Time (Digital Deluxe Version)','Oops!... I Did It Again','Circus','Femme Fatale','Blackout','In the Zone'].map((title,i)=>({id:'pk-b'+i,artist:'Britney Spears',title,year:2000+i,cover:'x',fg:'pop',start:'pop',sty:['pop']})),
  others=Array.from({length:12},(_,i)=>({id:'pk-o'+i,artist:'Pop Act '+i,title:'Album '+i,year:2001+i%8,cover:'x',fg:'pop',start:'pop',sty:['pop']}));
  let ok=1,dup=0;for(let r=0;r<10;r++){const w=world({ts:['pop'],shelf:[...bs,...others].map(x=>({...x}))});w.fl.G=a=>a.crate||a.fg||'';w.tsPicks=()=>({g:['pop'],a:['Britney Spears'],ae:['90s','00s']});w.mem().a[norm('Britney Spears')]=2;w.tuLift=a=>a.artist==='Britney Spears'?4:0;if(r%2){w.tuSlot=()=>true;w.tuRound=L=>L.filter(a=>a.artist==='Britney Spears')}
    const l=deal(w,10).map(c=>c.a);for(let i=0;i<l.length;i++)if(l.slice(Math.max(0,i-5),i).some(x=>x.artist===l[i].artist))ok=0;if(l.filter(x=>/baby one more time/i.test(x.title)).length>1)dup++}
  t(ok,'a tapped artist never shows twice within 5 records');t(!dup,'the same album never deals twice, even spelled two ways',dup)}
// Someone who skipped the start screen (enough records): similar artists for their shelf's top artists join the deck (Dec 20).
{let hit=0,flood=0;for(let r=0;r<10;r++){const own=G.flatMap(g=>g.albums.slice(0,1)).slice(0,12).map(a=>[a.id,['rock']]),w=world({owned:own}),sims=Array.from({length:6},(_,i)=>({id:'sp-s'+i,artist:'Sim Act '+i,title:'Sim '+i,year:2010,cover:'x',tsSim:1}));
  w.tsSims=()=>sims;const l=deal(w,20),n=l.filter(c=>c.a.tsSim).length;if(n)hit++;if(n>6)flood++}t(hit>=8,'for someone with plenty of records, similar artists to their shelf show up in the first 20',hit);t(!flood,'and they never take over: at most about 2 in every 8',flood)}
// An album dealt before doesn't come back on a later visit, even from another source with another name (Rob, Dec 20: "sometimes re-showing the same album").
{const sh=[{id:'pk-r1',artist:'Lady Gaga',title:'The Fame',year:2008,cover:'x',fg:'pop',start:'pop',sty:['pop']},{id:'sp-r1',artist:'Lady Gaga',title:'The Fame (Deluxe Edition)',year:2008,cover:'x',fg:'pop',start:'pop',sty:['pop']},...Array.from({length:10},(_,i)=>({id:'pk-q'+i,artist:'Act '+i,title:'LP '+i,year:2005,cover:'x',fg:'pop',start:'pop',sty:['pop']}))];
  let bad=0;for(let r=0;r<10;r++){const w=world({ts:['pop'],shelf:sh.map(x=>({...x}))});w.fl.G=a=>a.crate||a.fg||'';w.tsPicks=()=>({g:['pop'],a:['Lady Gaga']});
    const one=deal(w,6).map(c=>c.a),m=w.mem();m.seen=[];w.fl.ra=[];w.fl.rt=new Set();// a new visit: nothing dealt this visit
    const two=deal(w,6).map(c=>c.a),all=[...one,...two].filter(a=>/the fame/i.test(a.title));if(all.length>1)bad++}
  t(!bad,'an album dealt on one visit never comes back on the next, even spelled another way',bad)}
// Artists tapped from the '90s and 2000s: the first records stay in those decades.
{const yrs=[1975,1985,1999,2004,2008,2016,2022,1972,1996,2006],shelf=yrs.map((y,i)=>({id:'pk-e'+i,artist:'Pop Act '+i,title:'Album '+i,year:y,cover:'x',fg:'pop',start:'pop',sty:['pop']})),w=world({ts:['pop'],shelf});w.fl.G=a=>a.crate||a.fg||'';w.tsPicks=()=>({g:['pop'],a:[],ae:['90s','00s']});
  const l=deal(w,5).map(c=>c.a.year).filter(y=>y>=1990&&y<2010);t(l.length>=4,"with '90s and 2000s artists tapped, at least 4 of the first 5 records are from those years",l)}
// Nobody picked anything: the start screen changes nothing about the spread.
{const w=world({ts:[]}),g=deal(w,10).map(c=>c.a.crate);t(new Set(g).size>=7,'with no picks, the first ten still spread across genres',g)}
