// Checks taking records off your wish list or shelf, against a pretend Discogs. Plain Node, no browser.
// Rob, Dec 20: Blue said it was off his wish list, then came back on a refresh. A removal now stays in the browser until Discogs says it's done,
// stays off the page across a reload, takes every copy off the want list, and only comes back when Discogs really says no.
import fs from 'node:fs';import vm from 'node:vm';
const D=new URL('../',import.meta.url).pathname,read=f=>fs.readFileSync(D+f,'utf8');let bad=0;
const t=(ok,m,x='')=>{if(!ok)bad++;console.log(`${ok?'ok':'FAIL'} ${m}`,ok?'':JSON.stringify(x).slice(0,400))};
const SRC=read('js/components/take-off.js');
const norm=s=>String(s).toLowerCase().replace(/[^a-z0-9]/g,'');
// One page load: its own Discogs answers, the shared browser storage, and the clock pretended.
function page(store,{who='rob',answer=()=>({})}={}){const timers=[],calls=[],toasts=[];let undo=null;
  const idx=new Map(),blue={artist:'Joni Mitchell',title:'Blue',want:true,wid:11,wids:[11,12]},deck={artist:'Fleetwood Mac',title:'Rumours',owned:true,rid:5};
  for(const a of[blue,deck])idx.set(norm(a.artist)+'|'+norm(a.title),a);
  const localStorage={getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}};
  const ctx={console,JSON,Object,Array,Map,Set,Promise,String,Number,Math,Error,URLSearchParams,Date,
    TEST:'',PARTY:false,me:who,DROPWAIT:8000,DG:{login:'Sign in again.',discogs:'Discogs had trouble.'},norm,idx,location:{search:''},
    document:{hidden:false,addEventListener(){}},addEventListener(){},
    setTimeout:(f)=>{timers.push(f);return timers.length},clearTimeout(){},wait:()=>Promise.resolve(),
    oops:c=>Object.assign(Error(c),{code:c}),forget(){},settle(){},dropRe(){},pileUI(){},haulsDrop:()=>[],haulsBack(){},
    shToast:m=>toasts.push(m),undoToast:(m,fn)=>{undo=fn},
    ds:async(op,o)=>{calls.push(op+':'+o.id);const r=answer(op,o,calls.length);if(r instanceof Error)throw r;return r}};
  ctx.SAFE={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){v?localStorage.setItem(k,JSON.stringify(v)):localStorage.removeItem(k)}};
  vm.createContext(ctx);vm.runInContext(SRC+';this.X={DQ,dropDo,dropSend,dropLoad,dqRun}',ctx);
  const run=async()=>{for(let n=0;n<50;n++){await new Promise(r=>setTimeout(r,1));const f=timers.shift();if(!f){if(!ctx.X.DQ.busy)break;continue}f()}};
  // Fires only what's queued now, so a try 30 seconds later doesn't run unless asked.
  const once=async()=>{const l=timers.splice(0);for(const f of l)f();for(let n=0;n<50;n++){await new Promise(r=>setTimeout(r,1));if(!ctx.X.DQ.busy)break}};
  const waiting=()=>(JSON.parse(store['going-gold.drops']||'[]')).filter(x=>x.who===who);
  return{ctx,X:ctx.X,calls,toasts,blue,deck,run,once,waiting,undo:()=>undo&&undo(),timers}}
const E=c=>Object.assign(Error(c),{code:c});

// 1. Take Blue off: once the Undo clock runs out, both copies on the want list come off, and nothing is left waiting.
{const s={},p=page(s);p.X.dropDo(p.blue,'want',[],'all',p.blue.wids);
  t(p.blue.want===false,'Blue leaves the wish list at once');t(p.waiting().length===1,'the removal is kept in the browser while the Undo clock runs');
  t(p.calls.length===0,'Discogs hears nothing during the Undo clock');
  await p.run();t(p.calls.join()==='unwant:11,unwant:12','both copies of Blue come off the Discogs want list',p.calls);t(p.waiting().length===0,'nothing is left waiting once Discogs says done')}

// 2. Refresh right after tapping, before the clock ran out: Blue stays off the page, and the next load sends it.
{const s={},p=page(s);p.X.dropDo(p.blue,'want',[],'all',p.blue.wids);
  const q=page(s);q.X.dropLoad();t(q.blue.want===false,'after a refresh Blue is still off the wish list');
  t(q.calls.length===0,'it waits a moment for the page to settle before asking Discogs');await q.run();
  t(q.calls.join()==='unwant:11,unwant:12','the refreshed page takes both copies off Discogs',q.calls);t(q.waiting().length===0,'and nothing is left waiting')}

// 3. The page closed halfway: one copy came off, the other didn't. The next load only sends what's left.
{const s={},p=page(s,{answer:(op,o)=>o.id===12?E('net'):{}});p.X.dropDo(p.blue,'want',[],'all',p.blue.wids);await p.once();
  t(p.waiting()[0]?.wids?.join()==='12','only the copy that didn\'t go through is still waiting',p.waiting());t(p.toasts.length===0,'a dropped connection says nothing and puts nothing back');
  const q=page(s);q.X.dropLoad();await q.run();t(q.calls.join()==='unwant:12','the next visit sends only that copy',q.calls);t(q.waiting().length===0,'then nothing is left')}

// 4. A busy or unreachable Discogs is tried again later, and Blue stays off the page meanwhile.
{const s={},p=page(s,{answer:(op,o,n)=>n<=1?E('net'):{}});p.X.dropDo(p.blue,'want',[],'all',p.blue.wids);await p.once();
  t(p.blue.want===false&&p.waiting().length===1,'after a failed try Blue stays off and the removal waits');
  await p.run();t(p.waiting().length===0,'a later try finishes it',p.calls)}

// 5. Discogs says the record isn't on the want list any more: that counts as done.
{const s={},p=page(s,{answer:()=>E('none')});p.X.dropDo(p.blue,'want',[],'all',p.blue.wids);await p.run();
  t(p.waiting().length===0&&p.toasts.length===0&&p.blue.want===false,'"not on your want list" counts as already off')}

// 6. Discogs really says no (signed out): Blue comes back with a note, and nothing keeps trying.
{const s={},p=page(s,{answer:()=>E('login')});p.X.dropDo(p.blue,'want',[],'all',p.blue.wids);await p.run();
  t(p.blue.want===true,'Blue comes back when Discogs says no');t(/couldn't come off Discogs/.test(p.toasts[0]||''),'with a note saying why',p.toasts);t(p.waiting().length===0,'and nothing keeps trying')}

// 7. Six failed tries in a row: it gives up and puts the record back, rather than hiding it forever.
{const s={},p=page(s,{answer:()=>E('net')});p.X.dropDo(p.blue,'want',[],'all',p.blue.wids);for(let i=0;i<8;i++)await p.run();
  t(p.blue.want===true&&p.waiting().length===0,'gives up after six tries and Blue comes back',{w:p.waiting(),c:p.calls.length})}

// 8. Undo: Discogs hears nothing, and nothing is kept.
{const s={},p=page(s);p.X.dropDo(p.blue,'want',[],'all',p.blue.wids);p.undo();await p.run();
  t(p.blue.want===true&&p.calls.length===0&&p.waiting().length===0,'Undo puts Blue back and sends nothing')}

// 9. Shelf removals get the same care: a refresh keeps the record off the shelf and sends the copy after.
{const s={},p=page(s);p.X.dropDo(p.deck,'have',[{id:5,instance:9,folder:1}],'all');
  const q=page(s);q.X.dropLoad();t(q.deck.owned===false,'a record taken off the shelf stays off after a refresh');await q.run();
  t(q.calls.join()==='unhave:5','the copy comes out of the Discogs collection on the next load',q.calls)}

// 10. Someone else signed in on the same browser: their waiting removals are left alone.
{const s={},p=page(s,{who:'sarah'});p.X.dropDo(p.blue,'want',[],'all',p.blue.wids);
  const q=page(s);q.X.dropLoad();t(q.blue.want===true,'another person\'s removal doesn\'t touch your page');await q.run();
  t(q.calls.length===0&&JSON.parse(s['going-gold.drops']).length===1,'and it stays kept for them',s)}

console.log(bad?`${bad} failed`:'All take-off checks pass');process.exit(bad?1:0);
