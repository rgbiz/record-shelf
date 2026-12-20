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
  fyPick:x=>({id:'pk-'+(n++),artist:x.artist,title:x.title})};
vm.createContext(ctx);vm.runInContext(src+'\n;this.tsArtists=tsArtists;this.setData=(r,d)=>{TS_RAW=r;TSD=d;TS_SHELF=null};this.shelf=()=>tsShelf();',ctx);
ctx.setData(S,D);const names=g=>ctx.tsArtists(g).map(a=>a.artist);
const want=['Morgan Wallen','Zach Bryan','Luke Combs','Jelly Roll','Chris Stapleton','Lainey Wilson','Shania Twain','Carrie Underwood','Dolly Parton'];
t(JSON.stringify(names('country'))===JSON.stringify(want),'country shows its 9 hand-picked artists, newest first',names('country'));
t(!JSON.stringify(S).includes('Garth Brooks'),'Garth Brooks is off the shelf (not on Apple Music or Spotify, so no picture and nothing to play)');
ctx.shelf().country.find(a=>a.artist==='Luke Combs').noTile=1;const c=names('country');
t(c.length===9&&!c.includes('Luke Combs')&&c.slice(0,2).join()==='Morgan Wallen,Zach Bryan','an artist with no picture gives their spot to the next one on the shelf',c);
const h=ctx.tsArtists('hip-hop'),subs=D.subs['hip-hop'].map(([,st])=>st);
t(h.length===9&&new Set(h.map(a=>norm(a.artist))).size===9,'hip-hop (no hand-picked tiles) still shows 9 different artists',h.map(a=>a.artist));
t(subs.filter(st=>h.some(a=>(a.sty||[]).some(s=>st.includes(s)))).length>=Math.min(subs.length,4),'and spreads them over its sub-genres',h.map(a=>a.sty));
