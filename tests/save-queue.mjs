// Checks saving to Discogs (js/components/save-bar.js) against a pretend Discogs. Runs in plain Node, no browser.
// Big batches all land, "slow down" answers wait and carry on, a turned-down record goes back to Unsaved with its reason,
// a sign-in that runs out stops without losing anything, and a save that stopped mid-record checks Discogs before sending again.
import fs from 'node:fs';
const src=fs.readFileSync(new URL('../js/components/save-bar.js',import.meta.url),'utf8');
const t=(ok,m)=>console.log(`${ok?'ok':'FAIL'} ${m}`);
function world({fail={},busyFirst=0,loginAt=-1,already=[]}={}){
  const store={},SAFE={get:k=>store[k]?JSON.parse(store[k]):null,set:(k,v)=>{v?store[k]=JSON.stringify(v):delete store[k]}},HAULK='hauls',all=new Map(),log=[],posted=new Map();let busy=busyFirst,calls=0;
  const piled=p=>{let a=all.get(p.id);if(!a){a={id:p.id,title:p.title,artist:p.artist,owned:false};all.set(p.id,a)}return a};
  const pile={pile:[]};
  const env={TEST:'',location:{search:''},navigator:{},document:{addEventListener(){},querySelectorAll:()=>[]},addEventListener(){},setInterval:()=>0,clearInterval(){},setTimeout:()=>0,clearTimeout(){},
    SAFE,HAULK,hauls:()=>SAFE.get(HAULK)||[],haulSave:h=>{const L=env.hauls(),i=L.findIndex(x=>x.id===h.id);if(i>=0)L[i]=h;else L.unshift(h);SAFE.set(HAULK,L)},haulsKeep:l=>SAFE.set(HAULK,l),
    SUB:{run:false,pct:0,say:''},me:'rob',piled,platIn:a=>a,settle(){},pileUI(){},haulRedraw(){},openPile(){},openHaul(){},flipDraw(){},fl:{},room:'',HV:'',plural:(n,w)=>`${n} ${w}${n===1?'':'s'}`,esc:s=>String(s),signin:()=>'/auth/start',
    flipMem:()=>pile,flipKeep(){},haulCols:()=>({cols:[]}),wait:()=>Promise.resolve(),byMaster:null,byCat:null,
    pressings:async a=>{calls++;if(busy>0){busy--;throw Object.assign(Error('busy'),{code:'busy'})}if(fail[a.title])throw Object.assign(Error(fail[a.title]),{code:fail[a.title]});return[{id:1000+ +a.id.slice(1),format:'Vinyl, LP'}]},
    add:async(a,kind,rel)=>{calls++;if(log.length===loginAt){a.dg={err:'login'};return}log.push(rel.id);posted.set(rel.id,(posted.get(rel.id)||0)+1);if(kind==='have')a.owned=true;else a.want=true;a.dg={kind,rel}},
    ds:async(op,m)=>{calls++;if(op==='copies')return{releases:posted.get(m.id)||already.includes(m.id)?[{instance_id:9}]:[]};return{}}};
  const names=Object.keys(env),api=new Function(...names,src+';return{saveRun,saveBack,saveState,svCount,svOpen}')(...names.map(k=>env[k]));
  return{env,api,store,log,posted,pile,calls:()=>calls}}
const recs=n=>Array.from({length:n},(_,i)=>({id:'r'+i,kind:i%5===4?'want':'have',title:'Album '+i,artist:'Taylor Swift'}));
const haul=(ps,x={})=>({id:'h1',at:1,src:'pile',ps,kind:Object.fromEntries(ps.map(p=>[p.id,p.kind])),fail:0,st:'send',seen:true,who:'rob',...x});

{const w=world();w.env.haulSave(haul(recs(40)));await w.api.saveRun('h1');const h=w.env.hauls()[0];
  t(h.st==='in'&&h.ps.length===40&&w.log.length===40,'a batch of 40 all goes to Discogs and the haul comes in');
  t(!w.env.SUB.run&&w.api.saveState()?.k==='done','the bar says it finished');}
{const w=world({busyFirst:3});w.env.haulSave(haul(recs(6)));await w.api.saveRun('h1');const h=w.env.hauls()[0];
  t(h.st==='in'&&h.ps.length===6&&w.log.length===6,'"slow down" answers wait and carry on: all 6 land');}
{const w=world({fail:{'Album 2':'novinyl'}});w.env.haulSave(haul(recs(6)));await w.api.saveRun('h1');const h=w.env.hauls()[0];
  t(h.ps.length===5&&h.fail===1,'one turned down: 5 in the haul');
  t(w.pile.pile.length===1&&w.pile.pile[0].id==='r2'&&w.pile.pile[0].err==='novinyl'&&!('s'in w.pile.pile[0]),'the turned-down one is back in Unsaved with its reason');
  const s=w.api.saveState();t(s.k==='done'&&s.bad.length===1&&s.ok===5,'the bar names what didn\'t save');}
{const w=world({fail:{'Album 0':'none','Album 1':'none'}});w.env.haulSave(haul(recs(2)));await w.api.saveRun('h1');
  t(!w.env.hauls().length&&w.pile.pile.length===2,'nothing saved: no haul is left behind pretending, both are back in Unsaved');}
{const w=world({loginAt:3});w.env.haulSave(haul(recs(6)));await w.api.saveRun('h1');const h=w.env.hauls()[0];
  t(h.st==='send'&&w.api.svCount(h).left===3&&w.api.saveState().k==='login','the sign-in ran out: it stops, keeps the 3 left, and asks to sign in');}
{// The page closed right after Discogs got record 2 but before it was marked: finishing checks Discogs first and doesn't add it twice.
  const w=world({already:[1002]}),ps=recs(5);ps[0].s=ps[1].s='ok';ps[2].s='go';ps[2].rel=1002;w.env.haulSave(haul(ps,{beat:Date.now()-60000}));
  t(w.api.saveState().k==='stalled','a save that stopped asks to finish (it never restarts by itself)');
  await w.api.saveRun('h1');const h=w.env.hauls()[0];t(h.st==='in'&&h.ps.length===5,'finishing completes it');
  t(!w.log.includes(1002)&&w.log.length===2,'the record Discogs already had is not sent again');}
{const w=world(),ps=recs(4);ps[0].s='ok';w.env.haulSave(haul(ps,{beat:Date.now()-60000}));w.api.saveBack('h1');const h=w.env.hauls()[0];
  t(h.st==='in'&&h.ps.length===1&&w.pile.pile.length===3&&w.log.length===0,'Put back in Unsaved: the 3 unsent return, the 1 saved stays a haul, nothing is sent');}
{const w=world();w.env.haulSave(haul(recs(3),{beat:Date.now()}));t(w.api.saveState().k==='other','another tab saving right now shows as that, not as stopped');}
{const w=world();w.env.haulSave(haul(recs(3),{who:'someone'}));t(w.api.saveState().k==='login','a save made by a different Discogs account waits for that account');await w.api.saveRun('h1');t(w.log.length===0,'and nothing is sent from the wrong account');}
