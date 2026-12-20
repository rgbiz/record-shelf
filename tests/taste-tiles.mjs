// Also the decade row above each genre's artists (Rob, Dec 20): a decade swaps the artists not picked, picks keep their spots.
// Checks the artist tiles on the start screen (js/components/taste-start.js) in plain Node, no browser (Rob, Dec 20):
// country shows its hand-picked 9, newest first; an artist with no picture anywhere gives their spot to the next one; and a genre with no
// hand-picked tiles still spreads its 9 over its sub-genres.
import fs from 'node:fs';import vm from 'node:vm';
const dir=new URL('.',import.meta.url).pathname,src=fs.readFileSync(dir+'../js/components/taste-start.js','utf8'),
  S=JSON.parse(fs.readFileSync(dir+'../data/starters.json','utf8')).genres,D=JSON.parse(fs.readFileSync(dir+'../data/start.json','utf8'));
const t=(ok,m,x='')=>console.log(`${ok?'ok':'FAIL'} ${m}`,ok?'':JSON.stringify(x));
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim().replace(/^the /,'');
const noop=()=>{},el={addEventListener:noop};let n=0;
const ctx={console,Math,Date,Object,Set,Map,Array,String,Number,JSON,Promise,URLSearchParams,setTimeout:noop,clearTimeout:noop,location:{search:''},addEventListener:noop,
  drawer:el,box:el,crates:[],norm,SAFE:{get:()=>null,set:noop},get:()=>Promise.resolve(null),$:()=>null,esc:s=>String(s),
  fyPick:x=>({id:'pk-'+(n++),artist:x.artist,title:x.title}),
  fyEra:a=>{const y=+a?.year;return!y?'':y<1970?'60s':y<1980?'70s':y<1990?'80s':y<2000?'90s':y<2010?'00s':y<2020?'10s':'20s'}};let saved=null;ctx.SAFE={get:()=>saved,set:noop};
vm.createContext(ctx);vm.runInContext(src+'\n;this.tsArtists=tsArtists;this.setData=(r,d)=>{TS_RAW=r;TSD=d;TS_SHELF=null};this.shelf=()=>tsShelf();this.setTS=v=>{TS=v};this.tsDecs=tsDecs;this.tsPool=tsPool;',ctx);
ctx.setData(S,D);const names=g=>ctx.tsArtists(g).map(a=>a.artist);
const want=['Morgan Wallen','Zach Bryan','Luke Combs','Jelly Roll','Chris Stapleton','Lainey Wilson','Shania Twain','Carrie Underwood','Dolly Parton'];
t(JSON.stringify(names('country'))===JSON.stringify(want),'country shows its 9 hand-picked artists, newest first',names('country'));
t(!JSON.stringify(S).includes('Garth Brooks'),'Garth Brooks is off the shelf (not on Apple Music or Spotify, so no picture and nothing to play)');
ctx.shelf().country.find(a=>a.artist==='Luke Combs').noTile=1;const c=names('country');
t(c.length===9&&!c.includes('Luke Combs')&&c.slice(0,2).join()==='Morgan Wallen,Zach Bryan','an artist with no picture gives their spot to the next one on the shelf',c);
const h=ctx.tsArtists('hip-hop'),subs=D.subs['hip-hop'].map(([,st])=>st);
t(h.length===9&&new Set(h.map(a=>norm(a.artist))).size===9,'hip-hop (no hand-picked tiles) still shows 9 different artists',h.map(a=>a.artist));
t(subs.filter(st=>h.some(a=>(a.sty||[]).some(s=>st.includes(s)))).length>=Math.min(subs.length,4),'and spreads them over its sub-genres',h.map(a=>a.sty));

// The decade row. Fresh shelf, nothing picked yet.
ctx.setData(S,D);ctx.setTS({a:[],d:{},show:{}});const TSo=()=>vm.runInContext('TS',ctx);
const dec=ctx.tsDecs('country').map(([k])=>k);
t(['60s','70s','80s','90s','00s','10s','20s'].every(k=>dec.includes(k)),'country offers every decade from the \'60s to the 2020s',dec);
t(ctx.tsDecs('classical').length===0,'a genre without 2 decades of 6+ artists shows no decade row (classical)',ctx.tsDecs('classical'));
const mix=ctx.tsArtists('country'),zach=mix.find(a=>a.artist==='Zach Bryan'),dolly=mix.find(a=>a.artist==='Dolly Parton');
TSo().a=[zach.id,dolly.id];TSo().d.country='90s';const n90=ctx.tsArtists('country');
t(n90[1]?.artist==='Zach Bryan'&&n90[8]?.artist==='Dolly Parton','after tapping \'90s, the two picked artists stay in their spots',n90.map(a=>a.artist));
t(n90.filter((a,i)=>i!==1&&i!==8).every(a=>a.year>=1990&&a.year<2000)&&n90.length===9,'and the other 7 are all \'90s country artists',n90.map(a=>a.artist+' '+a.year));
t(new Set(n90.map(a=>a.artist)).size===9,'with no artist twice',n90.map(a=>a.artist));
TSo().d.country=null;const back=ctx.tsArtists('country');
t(back.map(a=>a.artist).join()===mix.map(a=>a.artist).join(),'tapping Mix brings the mix back, picks still in place',back.map(a=>a.artist));
// The records behind the decade: they only join Discover for the decade tapped.
saved={g:['country'],a:[]};const pool0=ctx.tsPool();saved={g:['country'],a:[],d:{country:'90s'}};const pool90=ctx.tsPool();
t(!pool0.some(a=>a.dec),'decade-only records stay out of Discover when no decade was tapped',pool0.filter(a=>a.dec).map(a=>a.artist));
t(pool90.some(a=>a.dec&&a.year>=1990&&a.year<2000)&&!pool90.some(a=>a.dec&&(a.year<1990||a.year>=2000)),'tapping \'90s adds only the \'90s ones',pool90.filter(a=>a.dec).map(a=>a.artist+' '+a.year));
