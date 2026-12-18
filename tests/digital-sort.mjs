// Checks Digital crates: one crate per playlist, and that albums saved before playlists were tracked get sorted back into their playlist crates.
// Runs in plain Node, no browser: the Digital code is lifted out of the app's js/ files and run against a pretend Spotify.
import fs from 'node:fs';
const dir=new URL('.',import.meta.url).pathname,html=fs.readFileSync(dir+'../index.html','utf8').match(/src="\/js\/[^"]+"/g).map(s=>fs.readFileSync(dir+'..'+s.slice(5,-1),'utf8')).join('\n'),i=html.indexOf('const dgCrates='),j=html.indexOf('rooms.digital=()=>');
const store=new Map(),SAFE={get:k=>store.get(k),set:(k,v)=>store.set(k,JSON.parse(JSON.stringify(v)))};
let saves=0,calls=[],busy=new Set();const answer=new Map();
const fetch=async u=>{const id=/playlist%2F([A-Za-z0-9]{22})/.exec(u)[1];calls.push(id);if(!u.includes('lite=1'))throw new Error('not lite');
  if(busy.has(id)){busy.delete(id);return{ok:false,json:async()=>({error:'busy'})}}return{ok:true,json:async()=>({albums:answer.get(id)})}};
const env={SAFE,DG2:'dg2',DGL:'dgl',dg2:()=>store.get('dg2')||[],dgl:()=>store.get('dgl')||[],fromDigi:d=>({id:d.id}),digiSync:()=>saves++,$:()=>null,plural:(n,w)=>`${n} ${w}${n===1?'':'s'}`,TEST:'',room:'',rooms:{},setTimeout:(f)=>setTimeout(f,1),fetch,all:new Map(),Promise};
const run=new Function(...Object.keys(env),html.slice(i,j)+';return{dgCrates,plBackfill,plNow:()=>plNow,running:()=>plRun}')(...Object.values(env));
const t=(ok,m)=>console.log(`${ok?'ok':'FAIL'} ${m}`);
const P=['playlistAAAAAAAAAAAAAA','playlistBBBBBBBBBBBBBB','playlistCCCCCCCCCCCCCC'];
const alb=n=>({id:'a'+n,artist:'X',title:'T'+n,spotify:('sp'+n).padEnd(22,'0')});
answer.set(P[0],[1,2,3].map(n=>({spotify:alb(n).spotify})));answer.set(P[1],[3,4].map(n=>({spotify:alb(n).spotify})));answer.set(P[2],[5].map(n=>({spotify:alb(n).spotify})));
SAFE.set('dgl',P.map((id,k)=>({id,name:'List '+k,n:2})));SAFE.set('dg2',[1,2,3,4,5].map(alb));
let c=run.dgCrates();t(c.length===1&&c[0].name==='Earlier albums'&&c[0].l.length===5,'before sorting, old untagged albums sit in one Earlier albums crate');
busy.add(P[1]);run.plBackfill();t(!!run.plNow(),'sorting shows progress while it runs');
await run.running();await new Promise(r=>setTimeout(r,10));
c=run.dgCrates();const by=Object.fromEntries(c.map(x=>[x.name,x.l.map(a=>a.id).sort().join(',')]));
t(c.length===3,`after sorting, one crate per playlist (${c.map(x=>x.name).join(' | ')})`);
t(by['List 0']==='a1,a2,a3'&&by['List 1']==='a3,a4'&&by['List 2']==='a5','each album lands in every playlist it is on');
t(!c.some(x=>x.name==='Earlier albums'),'nothing is left in Earlier albums');
t(calls.filter(x=>x===P[1]).length===2,'a busy Spotify answer is tried again');
t(saves>=3,'each sorted playlist is saved to the account as it comes in');
calls=[];run.plBackfill();await run.running();t(!calls.length,'once everything is tagged, nothing is read again');
// A playlist added the normal way after sorting: every album already tagged, so its crate is right away.
SAFE.set('dgl',[{id:P[0],name:'Only one',n:3}]);SAFE.set('dg2',[1,2].map(alb));c=run.dgCrates();t(c.length===1&&c[0].name==='Only one'&&c[0].l.length===2,'with one playlist, untagged albums go in that playlist');
