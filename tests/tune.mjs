// Checks Tune your taste (js/components/tune.js) with For you's picking (js/discover/for-you.js), in plain Node:
// More of a genre shows it a lot more, Less of a genre keeps it out, and a chip can sit in only one list.
import fs from 'node:fs';import vm from 'node:vm';
const dir=new URL('.',import.meta.url).pathname,src=fs.readFileSync(dir+'../js/discover/for-you.js','utf8')+'\n'+fs.readFileSync(dir+'../js/components/tune.js','utf8'),G=JSON.parse(fs.readFileSync(dir+'../data/must-haves.json','utf8'));
const t=(ok,m,x='')=>console.log(`${ok?'ok':'FAIL'} ${m}`,ok?'':JSON.stringify(x));
const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
function world(tune){const all=new Map(),crates=[];for(const g of G){const five=g.albums.map(a=>({...a,crate:g.id,listed:true,cover:'x'}));five.forEach(a=>all.set(a.id,a));crates.push({id:g.id,name:g.name,five})}
  let mem={a:{},g:{},r:{},no:{},seen:[],pile:[],mode:'foryou'},store={'going-gold.tune':tune};const noop=()=>{};
  const ctx={console,Math,Date,Object,Set,Map,Array,String,Number,JSON,Promise,setTimeout:noop,clearTimeout:noop,all,crates,mine:[],FINDS:[],RUNS:[],me:'',live:false,TEST:'',PARTY:'',SOON:{},GRAIL:'Grail',CAT:{crown:'👑 The crown',blueprint:'📐 Blueprint',gateway:'🚪 Gateway',cult:'🕯 Cult',modern:'✨ Modern'},
    BT:{of:'x',l:[]},norm,dg2:()=>[],taste:()=>[],tasteOK:()=>false,plOK:()=>false,flipMem:()=>mem,flipKeep:m=>{mem=m},runsOf:()=>[],runName:x=>x.name,gName:g=>g,btWhy:()=>'',fromDigi:d=>d,gotIt:a=>!!a.owned,
    isFlip:()=>true,tsGenres:()=>new Set(),tsPicks:()=>({}),tsPool:()=>[],tsShelf:()=>({}),tsCovKeep:()=>{},get:()=>Promise.resolve({}),SAFE:{get:k=>store[k]??null,set:(k,v)=>{store[k]=v}},
    box:{addEventListener:noop},drawer:{addEventListener:noop},rooms:{flip:noop},addEventListener:noop,document:{addEventListener:noop},SV:p=>p,esc:s=>s,TSD:null,TS_DEC:[]};
  vm.createContext(ctx);vm.runInContext(src+'\n;this.fyNext=fyNext;this.tuPut=tuPut;this.tuGet=tuGet;',ctx);ctx.fl={from:'foryou',extra:new Map(),G:a=>a.crate||'',recent:[],done:new Set()};ctx.mem=()=>mem;return ctx}
const deal=(w,n)=>{const out=[];for(let i=0;i<n;i++){const m=w.mem(),c=w.fyNext(m,new Set(m.seen),()=>false);if(!c)break;out.push(c);m.seen.push(c.a.id)}return out};
const hip=G.find(g=>/hip/.test(g.id)).id,punk=G.find(g=>g.id==='punk').id;
{let more=0,base=0;for(let r=0;r<30;r++){more+=deal(world({more:[{t:'g',v:hip,l:'Hip-hop'}],less:[]}),15).filter(c=>c.a.crate===hip).length;base+=deal(world(),15).filter(c=>c.a.crate===hip).length}
  t(more>base*1.5,'More of hip-hop shows hip-hop records a lot more',{more,base});t(more/30>=4.5,'close to a third or more of the first 15 are hip-hop (5 is a third; random deals land either side)',more/30)}
{let n=0;for(let r=0;r<20;r++)n+=deal(world({more:[],less:[{t:'g',v:punk,l:'Punk'}]}),30).filter(c=>c.a.crate===punk).length;t(n===0,'Less of punk keeps punk records out',n)}
{const w=world();w.tuPut({t:'g',v:punk,l:'Punk'},'more');w.tuPut({t:'g',v:punk,l:'Punk'},'less');const x=w.tuGet();t(!x.more.length&&x.less.length===1,'a chip sits in one list only',x);
  w.tuPut({t:'g',v:punk,l:'Punk'},'');t(!w.tuGet().less.length,'Remove takes it out of both',w.tuGet())}
// Each chip gets its turn: an artist you add shows up even when your swipes favor other styles.
{const w=world({more:[{t:'g',v:hip,l:'Hip-hop'},{t:'a',v:norm('Nirvana'),l:'Nirvana'}],less:[]}),l=deal(w,12);t(l.some(c=>norm(c.a.artist)===norm('Nirvana')),'an artist you add comes up within 12 records',l.map(c=>c.a.artist))}
// Pop and the '90s both picked: the records Discover leans to are '90s pop, not any '90s record or any pop record.
{const pop=G.find(g=>g.id==='pop').id;let both=0,n=0;for(let r=0;r<20;r++){const l=deal(world({more:[{t:'g',v:pop,l:'Pop'},{t:'e',v:'90s',l:'90s'},{t:'e',v:'00s',l:'2000s'}],less:[]}),15);for(const c of l){n++;if(c.a.crate===pop&&+c.a.year>=1990&&+c.a.year<2010)both++}}
  const avail=G.find(g=>g.id==='pop').albums.filter(a=>a.year>=1990&&a.year<2010).length;t(both>=Math.min(avail,3)*15,'pop from the 90s and 2000s comes up when both are picked',{both,avail})}
