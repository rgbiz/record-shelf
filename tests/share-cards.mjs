// Share links from a profile (lib/share-cards.js through /u/name/...): spinning now, a haul, the wall, the hunting list.
// Each card is words plus one album cover we already have. Plain Node, the stand-in database, no network.
import fs from'node:fs';const R=new URL('../',import.meta.url).pathname;
const pu=await import('file://'+R+'functions/u/%5B%5Bpath%5D%5D.js'),{d1}=await import('./api.mjs');
globalThis.fetch=async()=>new Response('',{status:500});
const env={DB:d1(),ASSETS:{fetch:async u=>new Response(fs.readFileSync(R+(new URL(u).pathname==='/'?'index.html':new URL(u).pathname.slice(1))))}},O='https://x.test';
let bad=0;const ck=(k,v,x='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',k,v?'':JSON.stringify(x?.h?{...x,h:undefined}:x))};
const page=async p=>{const[path,q='']=p.split('?');const r=await pu.onRequestGet({params:{path:path.split('/')},request:new Request(O+'/u/'+p),env});const h=await r.text(),t=k=>((new RegExp(`(?:property|name)="${k}" content="([^"]*)`).exec(h)||[])[1]||'').replace(/&#(\d+);/g,(_,n)=>String.fromCharCode(n));return{h,img:(s=>{try{const x=new URL(String(s).replace(/&amp;/g,'&'));return x.pathname==='/og/cover.jpg'?x.searchParams.get('u'):s}catch{return s}})(t('og:image')),framed:/\/og\/cover\.jpg\?u=/.test(t('og:image')||''),title:t('og:title'),d:t('og:description'),url:t('og:url'),ty:t('og:type'),sh:/id="shared"/.test(h)}};
const CV='https://i.scdn.co/image/ab67616d0000b273d6dc0df89fb8efb0146f';
env.DB.raw.prepare('INSERT INTO profiles(name,private,hauls,at) VALUES(?,?,?,?)').run('rob',0,JSON.stringify([{id:'h-1',src:'unbox',ps:[{artist:'Cesária Évora',title:'Miss Perfumado',cover:CV+'x',k:'have'},{artist:'A',title:'B',k:'have'},{artist:'C',title:'D',k:'have'},{artist:'E',title:'F',k:'have'}],cert:['Blue Note']}]),1);
env.DB.raw.prepare('INSERT INTO profiles(name,private,hauls,at) VALUES(?,?,?,?)').run('shy',1,'[]',1);
let p=await page('rob/spin/cesaria-evora-miss-perfumado?m=vinyl');
ck('spin: title, turntable, cover, album opens',/^rob is spinning Miss Perfumado by Ces/.test(p.title)&&/^On the turntable/.test(p.d)&&p.img?.startsWith(CV)&&p.ty==='music.album'&&p.sh&&p.url==='https://goinggoldvinyl.com/u/rob/spin/cesaria-evora-miss-perfumado?m=vinyl',p);
p=await page('rob/spin/cesaria-evora-miss-perfumado');ck('spin on Spotify',/^On Spotify/.test(p.d),p.d);
p=await page('rob/spin/not-a-real-record-zz');ck('spin, unknown record: profile card',/rob on Going Gold Vinyl/.test(p.title)&&!p.sh,p.title);
p=await page('rob/haul/h-1');ck('haul: count, first three, more, cert, cover',p.title==='rob unboxed 4 records'&&/1 more/.test(p.d)&&/Certified gold: Blue Note/.test(p.d)&&p.img===CV+'x',p);
p=await page('rob/haul/nope');ck('haul missing: profile card',/rob on Going Gold Vinyl/.test(p.title),p.title);
p=await page('rob/certified?r=blue-note,genre-african,bogus&c=cesaria-evora-miss-perfumado');
ck('wall: plaques named, cover',p.title==="rob's wall: 2 collections certified gold"&&/Blue Note and African Legends/.test(p.d)&&p.img?.startsWith(CV),p);
p=await page('rob/hunting?r=blue-note.3,chess.9');ck('hunting: counts kept under five',p.title==='rob is hunting for 2 collections'&&/Blue Note, 3 of 5/.test(p.d)&&/Chess, 4 of 5/.test(p.d),p);
p=await page('rob/certified');ck('wall with nothing listed still reads well',/rob's wall/.test(p.title),p.title);
p=await page('shy/spin/cesaria-evora-miss-perfumado');ck('private profile: no spin card',!/spinning/.test(p.title)&&!p.sh,p.title);
p=await page('rob/spin/%3Cscript%3E');ck('nothing unsafe comes through',!/<script>[^<]*alert|spinning/.test(p.title||''),p.title);
console.log(bad?'BAD '+bad:'ALL GOOD');process.exit(bad?1:0)
