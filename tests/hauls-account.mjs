// Checks Hauls following your account (js/components/hauls-sync.js). Runs in plain Node, no browser.
// A new browser takes in the account's finished hauls before it sends anything, so it never wipes them; unfinished saves stay put;
// nothing doubles up; and a list another browser cut short gets put back.
import fs from 'node:fs';
const src=fs.readFileSync(new URL('../js/components/hauls-sync.js',import.meta.url),'utf8');
const cap=fs.readFileSync(new URL('../js/discover/crate-flip.js',import.meta.url),'utf8').match(/haulsCap=(l=>\{.*?\})\s*,haulSave/)[1];
const t=(ok,m)=>console.log(`${ok?'ok':'FAIL'} ${m}`);
function world(local=[],acct=[]){
  const store={hauls:JSON.stringify(local)},puts=[],timers=[],SAFE={get:k=>store[k]?JSON.parse(store[k]):null,set:(k,v)=>{store[k]=JSON.stringify(v)}};
  const env={me:'rob',TEST:'',PARTY:false,API:true,FR:{prof:null,me:null,sent:''},SAFE,HAULK:'hauls',hauls:()=>SAFE.get('hauls')||[],haulsCap:eval(cap),
    haulsOut:()=>env.hauls().filter(h=>h.st==='in'&&h.ps?.length).slice(0,30).map(h=>({id:h.id,at:h.at,src:h.src,cert:[],cs:[],ps:h.ps.map(p=>({id:p.id,artist:p.artist,title:p.title,year:p.year||null,cover:p.cover||'',k:h.kind?.[p.id]==='want'?'want':'have',f:''}))})),
    gets:0,fapi:async(m,p,b)=>{if(m==='GET')env.gets++;if(m==='PUT'){if(b.hv!==2)return{ok:true};puts.push(b.hauls);acct=b.hauls;return{ok:true}}return{name:'rob',hauls:acct}},
    setTimeout:f=>{timers.push(f);return timers.length},clearTimeout(){},pileUI(){},drawer:{open:false},room:'',rooms:{}};
  const names=Object.keys(env),api=new Function(...names,src+';return{haulsPull,haulsFresh,profSync}')(...names.map(k=>env[k]));
  const flush=()=>{while(timers.length)timers.shift()()};
  return{env,api,puts,flush,acct:()=>acct}}
const done=(id,at,ids,x={})=>({id,at,src:'pile',ps:ids.map(i=>({id:i,kind:'have',artist:'A',title:i})),kind:Object.fromEntries(ids.map(i=>[i,'have'])),fail:0,st:'in',seen:true,...x});
const onAcct=(id,at,ids)=>({id,at,src:'pile',cert:[],cs:[],ps:ids.map(i=>({id:i,artist:'A',title:i,year:null,cover:'',k:i.startsWith('w')?'want':'have',f:''}))});

{const w=world([]);w.api.profSync();w.flush();await 0;t(!w.puts.length,'before the account is read, nothing is sent (a new browser can\'t wipe it)')}
{const w=world([],[onAcct('h2',200,['a','wb']),onAcct('h1',100,['c'])]);t(w.api.haulsPull(w.acct()),'the account\'s hauls come in');const L=w.env.hauls();
  t(L.length===2&&L[0].id==='h2'&&L[0].st==='in'&&L[0].kind.wb==='want'&&L[0].kind.a==='have','newest first, finished, shelf and wish list kept apart');
  w.api.profSync();w.flush();await 0;t(!w.puts.length,'nothing new here, so nothing is sent back')}
{const send=done('h9',900,['x'],{st:'send'});const w=world([send,done('h1',100,['c'],{note:'kept'})],[onAcct('h1',100,['c','d']),onAcct('h3',300,['e'])]);w.api.haulsPull(w.acct());const L=w.env.hauls();
  t(L.length===3&&L.filter(h=>h.id==='h1').length===1,'a haul this browser already has isn\'t doubled');
  t(L.find(h=>h.id==='h1').note==='kept','this browser\'s own copy stays as it is');
  t(L[0].id==='h9'&&L[0].st==='send','an unfinished save stays here, untouched');}
{const w=world([done('h1',100,['c']),done('h2',200,['d'])],[]);w.api.haulsPull(w.acct());w.api.profSync();w.flush();await 0;
  t(w.puts.length===1&&w.puts[0].length===2,'an account another browser emptied gets this browser\'s hauls back')}
{const many=Array.from({length:30},(_,i)=>onAcct('a'+i,1000+i,['r'+i]));const w=world([done('h9',5000,['x'],{st:'send'}),done('h0',1,['y'])],many);w.api.haulsPull(w.acct());const L=w.env.hauls();
  t(L.length===31&&L.some(h=>h.id==='h9')&&!L.some(h=>h.id==='h0'),'the newest 30 finished hauls are kept, and an unfinished save is never cut')}
{const w=world([],[onAcct('h5',500,['z'])]);w.api.haulsFresh();w.api.haulsFresh();await 0;await 0;t(w.env.gets===1&&w.env.hauls().some(h=>h.id==='h5'),'opening Hauls picks up a haul made on another device, and reads the account once a minute at most');}
