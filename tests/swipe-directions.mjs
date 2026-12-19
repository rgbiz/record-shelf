// Checks the four swipes every crate shares (js/components/swipe.js): which way a drag counts as, and what a want or own swipe does
// to a record you already own, want or have waiting in Unsaved. Runs in plain Node, no browser.
import fs from 'node:fs';import vm from 'node:vm';
const dir=new URL('.',import.meta.url).pathname,src=fs.readFileSync(dir+'../js/components/swipe.js','utf8');
const t=(ok,m,x='')=>console.log(`${ok?'ok':'FAIL'} ${m}`,ok?'':JSON.stringify(x));
let pile=[],owned=new Set(),wanted=new Set(),away=false;const said=[],shown=[];
const box={querySelector:()=>({classList:{add(){},remove(){}},set textContent(v){said.push(v)}}),append(){}};
const ctx={box,document:{createElement:()=>({setAttribute(){},classList:{add(){},remove(){}}})},setTimeout:()=>0,clearTimeout(){},
  inPile:a=>pile.find(p=>p.id===a.id)?.kind||'',youOwn:a=>owned.has(a.id),youWant:a=>!owned.has(a.id)&&wanted.has(a.id),elsewhere:()=>away,
  YA:{want:[{id:77,artist:'Nas',title:'Illmatic'}]},keys:a=>[a.artist+'|'+a.title],flipMem:()=>({pile}),flipKeep:m=>{pile=m.pile},keep1:(a,kind)=>({id:a.id,kind,artist:a.artist,title:a.title}),
  set:['a','b','c'],cur:'a',show:id=>shown.push(id),all:new Map(),TEST:'',wait:()=>Promise.resolve(),ds:()=>Promise.resolve()};
vm.createContext(ctx);vm.runInContext(src+';this.SW={swDir,swWhat,swPut,swSide}',ctx);const{swDir,swWhat,swPut,swSide}=ctx.SW;
const rec=(id,extra={})=>({id,artist:'Nas',title:'Illmatic',...extra});

t(swDir(-120,10)==='want','left is want it');t(swDir(120,-10)==='got','right is own it');t(swDir(5,120)==='pass','down is pass');t(swDir(-5,-120)==='undo','up is undo');
t(swDir(40,20)==='','a short drag does nothing');t(swDir(100,130)==='pass','the longer side wins');

let w=swWhat(rec('a'),'got');t(w.go==='mark','own it on a new record goes in Unsaved',w);
w=swWhat(rec('a'),'want');t(w.go==='mark','want it on a new record goes in Unsaved',w);
owned=new Set(['a']);w=swWhat(rec('a'),'got');t(w.go==='on'&&/Already in your crate/.test(w.say),'own it on a record you own flips on with a note',w);
w=swWhat(rec('a'),'want');t(w.go==='stay'&&w.say==='You own this.','want it on a record you own is only a note',w);owned=new Set();
wanted=new Set(['a']);w=swWhat(rec('a'),'want');t(w.go==='on'&&/wish list/.test(w.say),'want it on a record you want flips on with a note',w);
w=swWhat(rec('a'),'got');t(w.go==='mark'&&/comes off your wish list/.test(w.say),'own it on a record you want moves it to Own',w);

pile=[];swPut(rec('a',{wid:55}),'got');t(pile.length===1&&pile[0].kind==='have'&&pile[0].unw===55,'the move keeps your wish-list copy to take off at submit',pile);wanted=new Set();
pile=[{id:'a',kind:'want'}];swPut(rec('a'),'got');t(pile.length===1&&pile[0].kind==='have','own it on an Unsaved want switches it, never adds twice',pile);
pile=[{id:'a',kind:'have'}];w=swWhat(rec('a'),'got');t(w.go==='on','own it twice is a no-op',w);w=swWhat(rec('a'),'want');t(w.go==='stay','want it on an Unsaved own is only a note',w);
away=true;wanted=new Set(['a']);pile=[];swPut(rec('a',{wid:999}),'got');t(pile[0].unw===77,"on a friend's page it's your own wish-list copy that comes off, not theirs",pile);away=false;wanted=new Set();

pile=[];shown.length=0;swSide(rec('a'),'want');t(pile.length===1&&shown[0]==='b','a sideways swipe marks it and flips on',{pile,shown});
owned=new Set(['b']);shown.length=0;swSide(rec('b'),'want');t(!shown.length&&pile.length===1,'a note-only swipe leaves the crate where it is',{pile,shown});
pile=[{id:'c',kind:'want'}];owned=new Set();shown.length=0;swSide(rec('c'),'got');t(pile.length===1&&pile[0].kind==='have'&&shown[0]==='c','the last record stays put after a swipe',{pile,shown});
const nothingRemoved=['want','got'].every(k=>{pile=[{id:'a',kind:'have'},{id:'z',kind:'want'}];swSide(rec('a'),k);return pile.length===2});t(nothingRemoved,'swipes never take a record out of Unsaved');
