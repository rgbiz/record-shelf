// Checks Unsaved as a lasting list that's matched to Discogs ahead of time, against a pretend Discogs and a pretend account. Plain Node, no browser.
// Every tap lands at once; each record is found on Discogs in the background and says Ready, or not matched; Submit sends only ready ones,
// one request each; a reload partway through finding loses nothing; time away mid-save is never a failed try and the save carries on by
// itself; and the same list follows you to a second device, where taking one off or switching it reaches the first.
import fs from 'node:fs';import vm from 'node:vm';import {DatabaseSync} from 'node:sqlite';
import {seal,IN} from '../lib/discogs.js';import {usMerge as serverMerge} from '../lib/unsaved.js';
const D=new URL('../',import.meta.url).pathname,read=f=>fs.readFileSync(D+f,'utf8');let bad=0;
const t=(ok,m,x='')=>{if(!ok)bad++;console.log(`${ok?'ok':'FAIL'} ${m}`,ok?'':JSON.stringify(x).slice(0,400))};
const cf=read('js/discover/crate-flip.js').split('\n'),line=s=>cf.find(l=>l.startsWith(s)),block=(a,b)=>{const i=cf.findIndex(l=>l.startsWith(a)),j=cf.findIndex((l,k)=>k>i&&l.startsWith(b));return cf.slice(i,j+1).join('\n')};
const FLIPSRC=[line('const FLIP='),block('const flipMem=','function pileWrite('),line('const pfMissed='),line('const piled=')].join('\n').replace(/,ROUND=.*?;let fl=null;/,';');

// The pretend account: the real functions/api/unsaved.js over an in-memory D1.
const raw=new DatabaseSync(':memory:'),st=(s,a=[])=>({bind:(...b)=>st(s,b),first:async()=>raw.prepare(s).get(...a)??null,all:async()=>({results:raw.prepare(s).all(...a)}),run:async()=>({meta:{changes:Number(raw.prepare(s).run(...a).changes)}})});
const DB={prepare:s=>st(s),batch:async l=>{for(const x of l)await x.run()}},ENV={DB,DISCOGS_KEY:'k',DISCOGS_SECRET:'s',COOKIE_KEY:'c'.repeat(32)};
fs.mkdirSync('/tmp/gg-unsaved',{recursive:true});fs.writeFileSync('/tmp/gg-unsaved/package.json','{"type":"module"}');
for(const f of['functions/api/unsaved.js','lib/unsaved.js','lib/discogs.js'])fs.mkdirSync('/tmp/gg-unsaved/'+f.split('/').slice(0,-1).join('/'),{recursive:true});
fs.writeFileSync('/tmp/gg-unsaved/functions/api/unsaved.js',read('functions/api/unsaved.js'));fs.writeFileSync('/tmp/gg-unsaved/lib/unsaved.js',read('lib/unsaved.js'));fs.writeFileSync('/tmp/gg-unsaved/lib/discogs.js',read('lib/discogs.js'));
const {onRequest}=await import('/tmp/gg-unsaved/functions/api/unsaved.js');process.on('exit',()=>fs.rmSync('/tmp/gg-unsaved',{recursive:true,force:true}));
const cookie=async u=>(await seal(ENV,IN,{t:'x',s:'y',u},3600)).split(';')[0];
const server=async(u,method='GET',body)=>{const h={origin:'https://goinggoldvinyl.com'};if(u)h.cookie=await cookie(u);if(body)h['content-type']='application/json';const r=await onRequest({request:new Request('https://goinggoldvinyl.com/api/unsaved',{method,headers:h,body:body&&JSON.stringify(body)}),env:ENV});return{status:r.status,d:await r.json()}};

// One browser: its own storage, the real Unsaved code, background finding and account sync, with Discogs and the clock pretended.
function browser({who='rob',pressings,test=''}={}){const store={},timers=[],calls=[];let now=Date.now(),hidden=false;const vis=[];
  const localStorage={getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}};
  const ctx={console,JSON,Object,Array,Map,Set,Promise,String,Number,Math,Error,URLSearchParams,setInterval:()=>0,
    Date:{now:()=>now},localStorage,TEST:test,PARTY:false,API:true,live:true,me:who,room:'',fl:null,all:new Map(),PAL:[['#000','#fff']],BLACK:{},
    location:{search:''},document:{hidden:false,addEventListener:(e,f)=>vis.push(f),removeEventListener(){}},
    SUB:{run:false,ids:new Set()},pileUI(){},shToast:m=>ctx.toast=m,flipDraw(){},
    setTimeout:(f,ms)=>{timers.push(f);return timers.length},clearTimeout(){},wait:()=>Promise.resolve(),
    oops:c=>Object.assign(Error(c),{code:c}),ds:async()=>({}),byMaster:null,byCat:null,bcPick:null,
    pressings:async a=>{calls.push(a.title);return pressings(a)},
    fetch:async(u,o={})=>{const r=await server(who,o.method||'GET',o.body&&JSON.parse(o.body));return{ok:r.status<300,json:async()=>r.d}}};
  ctx.SAFE={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){v?localStorage.setItem(k,JSON.stringify(v)):localStorage.removeItem(k)}};
  vm.createContext(ctx);vm.runInContext(FLIPSRC+'\n'+read('js/components/pile-find.js')+'\n'+read('js/components/unsaved-sync.js')+';this.X={flipMem,flipKeep,pfReady,pfMissed,pfRun,usPull,usPush,usMerge,piled}',ctx);
  const X=ctx.X;timers.length=0;
  const settle=async()=>{for(let n=0;n<40;n++){await new Promise(r=>setImmediate(r));if(timers.length)timers.shift()();else{await new Promise(r=>setImmediate(r));if(!timers.length)break}}};
  const tap=(id,kind)=>{const m=X.flipMem(),had=m.pile.find(p=>p.id===id);m.pile=m.pile.filter(p=>p.id!==id);if(!had||had.kind!==kind)m.pile.push({id,kind,artist:'Artist '+id,title:'Album '+id});X.flipKeep(m);now+=1000};
  const pile=()=>X.flipMem().pile;
  return{ctx,X,store,calls,tap,pile,settle,tick:ms=>{now+=ms},ids:()=>pile().map(p=>p.id+':'+p.kind).join(' ')}}
// A second session in the same browser keeps what the first stored (that's a reload).
const reloaded=(b,pressings)=>{const n=browser({pressings});Object.assign(n.store,b.store);return n};

const found=a=>[{id:+a.id.replace(/\D/g,'')||1,year:'1977',country:'US',label:'L',cat:'C-1',format:'LP, Album, Red'},{id:900,year:'1980',country:'UK',label:'L',cat:'C-2',format:'LP, Album'}];
const finder=a=>{if(/miss/.test(a.id))throw Object.assign(Error('none'),{code:'none'});return found(a)};

// 1. The two lists join the same way in the browser and on the server.
{const b=browser({pressings:finder});const T=Date.now()-6e4,A={pile:[{id:'a',kind:'have',t0:T+1,t:T+5},{id:'b',kind:'want',t0:T+2,t:T+2}],gone:{c:T+9}},B={pile:[{id:'a',kind:'want',t0:T+1,t:T+7},{id:'c',kind:'have',t0:T+3,t:T+3},{id:'d',kind:'have',t0:T+4,t:T+12}],gone:{b:T+4}};
  const x=b.X.usMerge(A,B),y=serverMerge(A,B);t(JSON.stringify(x)===JSON.stringify(y),'browser and server join lists by the same rule',[x,y]);
  t(x.pile.map(p=>p.id+':'+p.kind).join()==='a:want,d:have','newest change wins, and records that left after their last change stay gone',x.pile);
  const z=b.X.usMerge({pile:[{id:'c',kind:'have',t0:T+3,t:T+20}],gone:{}},{pile:[],gone:{c:T+9}});const old=b.X.usMerge({pile:[],gone:{c:Date.now()-31*864e5}},{pile:[],gone:{}});t(!old.gone.c,'leave-notes older than 30 days are let go');t(z.pile.length===1,'a record added again after it left comes back');}

// 2. Taps land at once, including a double tap (which takes it back off), and a full browser storage says so instead of losing a pick.
{const b=browser({pressings:finder});b.tap('r1','have');b.tap('r2','want');b.tap('r3','have');b.tap('r3','have');
  t(b.ids()==='r1:have r2:want','each tap is in Unsaved straight away; a double tap takes that one back off',b.ids());t(b.X.flipMem().gone.r3>0,'the take-back is remembered, so another device drops it too');
  b.tap('r1','want');t(b.ids()==='r2:want r1:want'||b.ids()==='r1:want r2:want','switching Own to Want keeps it in Unsaved',b.ids());
  const s=b.ctx.localStorage.setItem;b.ctx.localStorage.setItem=()=>{throw Error('full')};b.tap('r9','have');b.ctx.localStorage.setItem=s;t(/storage is full/.test(b.ctx.toast||''),'if the browser can\'t keep a pick, you\'re told');}

// 3. Background finding: found records say Ready with their pressings kept, a miss says so, picked ones aren't searched, and only ready ones can be submitted.
{const b=browser({pressings:finder});b.tap('r1','have');b.tap('miss2','want');const m=b.X.flipMem();m.pile.push({id:'r3',kind:'have',artist:'A',title:'Picked',urel:77,upick:1});b.X.flipKeep(m);
  t(!b.pile().some(b.X.pfReady)||b.pile().filter(b.X.pfReady).length===1,'before finding, only the record you picked yourself is ready');
  await b.X.pfRun();const p=b.pile(),r1=p.find(x=>x.id==='r1'),m2=p.find(x=>x.id==='miss2');
  t(r1.fs==='ok'&&r1.fv.length===2&&b.X.pfReady(r1),'a found record is ready and keeps its pressings',r1);t(m2.fs==='none'&&b.X.pfMissed(m2)&&!b.X.pfReady(m2),'a record Discogs can\'t match says so and isn\'t sent',m2);
  t(!b.calls.includes('Picked'),'a record whose pressing you picked isn\'t searched again');
  t(b.X.piled(r1).pv?.length===2,'Pick a pressing opens with the kept list, no new search');
  const calls=b.calls.length;await b.X.pfRun();t(b.calls.length===calls,'nothing already found is searched again');}

// 4. A slow find, and a reload partway through: what was found stays, the rest is found after the reload, and taps made meanwhile are kept.
{let slow;const gate=new Promise(r=>slow=r);const b=browser({pressings:async a=>{if(a.id==='r2')await gate;return found(a)}});b.tap('r1','have');b.tap('r2','have');
  const run=b.X.pfRun();await new Promise(r=>setTimeout(r,20));b.tap('r3','want');t(b.pile().find(x=>x.id==='r1').fs==='ok'&&!b.pile().find(x=>x.id==='r2').fs,'while one find is slow, the others already found stay ready');
  // Page reloads here, with the slow find never finishing.
  const c=reloaded(b,found);t(c.ids()==='r1:have r2:have r3:want','a reload keeps every record, including one tapped during the slow find',c.ids());await c.X.pfRun();
  t(c.pile().every(c.X.pfReady),'after the reload the rest are found and ready',c.pile());slow();await run;t(c.pile().filter(x=>x.id==='r2').length===1,'a late answer never doubles a record up');}

// 5. While a save runs, finding waits (the save gets Discogs' whole allowance).
{const b=browser({pressings:finder});b.tap('r1','have');b.ctx.SUB.run='h1';await b.X.pfRun();t(!b.pile()[0].fs,'finding waits while a save is running');b.ctx.SUB.run=false;await b.X.pfRun();t(b.pile()[0].fs==='ok','and carries on after');}

// 6. Unsaved follows you to a second device, and changes there reach the first.
{try{raw.exec('DELETE FROM unsaved')}catch{};const phone=browser({pressings:finder}),laptop=browser({pressings:finder});phone.tap('r1','have');phone.tap('r2','want');phone.tap('r3','have');await phone.settle();await phone.X.pfRun();await phone.settle();
  await laptop.X.usPull(true);await laptop.settle();t(laptop.ids()==='r1:have r2:want r3:have','your picks from the phone are on the laptop',laptop.ids());
  t(laptop.pile().every(p=>p.fs==='ok'&&p.fv?.length),'and they arrive ready, with their pressings',laptop.pile());
  laptop.tick(5000);const m=laptop.X.flipMem();m.pile=m.pile.filter(p=>p.id!=='r2');laptop.X.flipKeep(m);laptop.tick(1000);laptop.tap('r1','want');await laptop.settle();
  await phone.X.usPull(true);await phone.settle();t(phone.ids()==='r1:want r3:have','taking one off and switching one on the laptop reaches the phone',phone.ids());
  phone.tick(9000);phone.tap('r2','want');await phone.settle();await laptop.X.usPull(true);await laptop.settle();t(/r2:want/.test(laptop.ids()),'adding it again later brings it back everywhere',laptop.ids());
  const w=await server('rob');t(w.d.pile.length===3,'the account holds the same list',w.d.pile.map(p=>p.id));
  const x=await server('');t(x.status===401,'nobody signed out can read anyone\'s Unsaved');const y=await server('sarah');t(!y.d.pile.length,'and each person only sees their own');}

// 7. Saving: a ready record is one request (no search, no extra lookup); leaving the tab mid-save is never a failed try; a stopped save carries on by itself.
{const src=read('js/components/save-bar.js');function world(){const store={},SAFE={get:k=>store[k]?JSON.parse(store[k]):null,set:(k,v)=>{v?store[k]=JSON.stringify(v):delete store[k]}},all=new Map(),log=[],vis=[];let netFails=0,away=false;
    const env={TEST:'',location:{search:''},navigator:{},document:{hidden:false,addEventListener:(e,f)=>vis.push(f),removeEventListener(){},querySelectorAll:()=>[]},addEventListener(){},setInterval:()=>0,clearInterval(){},setTimeout:()=>0,clearTimeout(){},
      SAFE,HAULK:'hauls',hauls:()=>SAFE.get('hauls')||[],haulSave:h=>{const L=env.hauls(),i=L.findIndex(x=>x.id===h.id);if(i>=0)L[i]=h;else L.unshift(h);SAFE.set('hauls',L)},haulsKeep:l=>SAFE.set('hauls',l),
      SUB:{run:false,pct:0,say:'',ids:new Set()},me:'rob',piled:p=>{let a=all.get(p.id);if(!a){a={id:p.id,title:p.title,artist:p.artist,owned:false};all.set(p.id,a)}return a},platIn:a=>a,settle(){},pileUI(){},haulRedraw(){},openPile(){},openHaul(){},flipDraw(){},fl:{},room:'',HV:'',plural:(n,w)=>`${n} ${w}s`,esc:String,signin:()=>'',
      flipMem:()=>({pile:[]}),flipKeep(){},haulCols:()=>({cols:[]}),wait:()=>Promise.resolve(),byMaster:null,byCat:null,pressings:async a=>{log.push('search '+a.title);return found(a)},
      add:async(a,kind,rel,quick)=>{if(netFails>0){netFails--;env.document.hidden=false;a.dg={err:'net'};return}log.push(`${kind} ${rel.id}${quick?' quick':''}`);if(kind==='have')a.owned=true;else a.want=true;a.dg={kind,rel}},ds:async()=>({})};
    const names=Object.keys(env),api=new Function(...names,src+';return{saveRun,saveState,svOpen,SVQ,svAuto}')(...names.map(k=>env[k]));
    return{env,api,log,vis,fail:n=>{netFails=n}}}
  const ps=n=>Array.from({length:n},(_,i)=>({id:'r'+(i+1),kind:i===2?'want':'have',title:'Album '+(i+1),artist:'A',fs:'ok',fv:found({id:'r'+(i+1)})}));
  const haul=x=>({id:'h1',at:1,src:'pile',ps:ps(3),kind:{},fail:0,st:'send',seen:true,who:'rob',...x});
  {const w=world();w.env.haulSave(haul());await w.api.saveRun('h1');t(w.log.join()==='have 1 quick,have 2 quick,want 3 quick','each ready record is one request: no search, no extra lookup',w.log);
    const h=w.env.hauls()[0];t(h.st==='in'&&!h.ps.some(p=>p.fv),'the haul comes in, without the pressing lists')}
  {const w=world();w.env.haulSave(haul());w.api.SVQ.away=Date.now()+5;w.fail(6);await w.api.saveRun('h1');const h=w.env.hauls()[0];
    t(h.st==='in'&&h.ps.length===3,'requests cut off while you were away never count as failed tries, so nothing goes back to Unsaved',h)}
  {const w=world();w.env.haulSave(haul());w.fail(8);await w.api.saveRun('h1');const h=w.env.hauls()[0];t(h.ps.length===1&&h.fail===2,'with you on the page, a connection that keeps failing still gives up after a few tries and sends those back to Unsaved, as before',h)}
  {const w=world();w.env.haulSave(haul({beat:0}));t(w.api.saveState().k==='stalled','a save the page closed on shows as not finished');w.api.svAuto();for(let i=0;i<20;i++)await new Promise(r=>setImmediate(r));
    t(w.env.hauls()[0].st==='in','when you\'re back it carries on and finishes by itself, no Finish saving tap')}
  {const w=world();w.env.haulSave(haul({stop:'login'}));w.api.svAuto();for(let i=0;i<20;i++)await new Promise(r=>setImmediate(r));t(w.env.hauls()[0].st==='send'&&!w.log.length,'one whose Discogs sign-in ran out still waits for you to sign in again')}
}
process.exit(bad?1:0);
