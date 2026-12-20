// Checks finding albums on Discogs (js/discogs/match.js) against a pretend Discogs. Runs in plain Node, no browser.
// Streaming names with "(Deluxe Edition)" and the like still find the album, an album page that comes back with no vinyl doesn't sink a record
// Discogs has on vinyl, "(Taylor's Version)" stays its own album, and a name that truly isn't there still says so.
import fs from 'node:fs';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const t=(ok,m)=>console.log(`${ok?'ok':'FAIL'} ${m}`);
const line=(f,re)=>read(f).split('\n').find(l=>re.test(l));
const helpers=line('js/core/records.js',/^const norm=/)+'\n'+line('js/player/catalog.js',/^const bare=/)+'\n'+read('js/core/records.js').match(/^const HUE=[\s\S]*?return BLACK\}$/m)[0]+'\n'+"const BLACK={name:'Standard black',type:'solid',colors:['#141414']};\n";
const byM=read('js/hauls/unbox.js').match(/async function byMaster[\s\S]*?\n(?=async function byCat)/)[0],byC=read('js/hauls/unbox.js').match(/async function byCat[\s\S]*?\}\]\}\n/)[0];
const src=helpers+read('js/discogs/match.js')+'\n'+byM+byC;
const words=s=>String(s).toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu,' ').trim().split(' ').filter(Boolean);
const has=(hay,needle)=>{const h=new Set(words(hay));return words(needle).every(w=>h.has(w))};
// A tiny Discogs: masters with their vinyl versions, and releases. Search needs every word, like the real one.
function world({masters=[],releases=[]}){const calls=[];
  const ds=async(op,m)=>{calls.push({op,...m});
    if(op==='find'){if(/[()[\]:]/.test(m.title+m.artist))return{results:[]};if(m.release){const l=releases.filter(r=>r.vinyl!==false&&(m.wide?has(r.artist+' '+r.title,m.artist+' '+m.title):has(r.artist,m.artist)&&has(r.title,m.title)));return{results:l.map(r=>({id:r.id,title:r.artist+' - '+r.title,year:r.year,country:'US',label:[r.label||'Label'],catno:'X1',format:r.format||['Vinyl','LP'],formats:r.formats||[],community:{have:r.have||0}}))}}
      const l=masters.filter(x=>m.wide?has(x.artist+' '+x.title,m.artist+' '+m.title):has(x.artist,m.artist)&&has(x.title,m.title));return{results:l.map(x=>({id:x.id,title:x.artist+' - '+x.title}))}}
    if(op==='versions'){const x=masters.find(x=>x.id===m.id);if(!x)throw oops('none');return{versions:(x.vinyl||[]).map(v=>({id:v.id,released:v.year,format:'LP, Album',label:'L',country:'US',catno:'C'}))}}
    if(op==='master'){const x=masters.find(x=>x.id===m.id);if(!x)throw oops('none');return{id:x.id,title:x.title,artists:[{name:x.artist}],main_release:x.main}}
    throw oops('discogs')};
  const oops=c=>Object.assign(Error(c),{code:c});
  const api=new Function('ds','oops',src+';return{pressings,discogsLook,byMaster,mxCut,masterOf}')(ds,oops);return{api,calls,ds}}
const code=async p=>{try{await p;return'ok'}catch(e){return e.code}};

{const w=world({masters:[{id:10,artist:'Refused',title:'The Shape Of Punk To Come (A Chimerical Bombination In 12 Bursts)',main:102,vinyl:[{id:101,year:'1998'},{id:102,year:'1998'}]}]});
  const l=await w.api.pressings({artist:'Refused',title:'The Shape Of Punk To Come (Deluxe Edition)'});
  t(l[0]?.id===102&&l.length===2,'"(Deluxe Edition)" finds the album and its vinyl, main pressing first');}
{const w=world({masters:[{id:20,artist:'Senses Fail',title:'Still Searching',main:201,vinyl:[{id:201,year:'2006'}]}]});
  const l=await w.api.pressings({artist:'Senses Fail',title:'Still Searching (Deluxe Version)'});t(l[0]?.id===201,'"(Deluxe Version)" finds the album');}
{const w=world({masters:[{id:30,artist:'Blink-182',title:'Enema Of The State',main:0,vinyl:[]},{id:31,artist:'Blink-182',title:'Enema Of The State',main:311,vinyl:[{id:311,year:'1999'},{id:312,year:'2014'}]}]});
  const l=await w.api.pressings({artist:'blink-182',title:'Enema Of The State'});t(l[0]?.id===311,'the first album page has no vinyl: the next matching album with vinyl is used');}
{const w=world({masters:[{id:40,artist:'Blink-182',title:'Enema Of The State',main:0,vinyl:[]}],releases:[{id:402,artist:'Blink-182',title:'Enema Of The State',year:'2014'},{id:401,artist:'Blink-182',title:'Enema Of The State',year:'1999'}]});
  const l=await w.api.pressings({artist:'blink-182',title:'Enema Of The State'});t(l[0]?.id===401&&l.length===2,'no album page with vinyl, but vinyl releases exist: they are used, earliest first');}
{const w=world({masters:[{id:50,artist:'The Beatles',title:'Abbey Road',main:501,vinyl:[{id:501,year:'1969'}]}]});
  const l=await w.api.pressings({artist:'The Beatles',title:'Abbey Road - 2019 Remaster'});t(l[0]?.id===501,'" - 2019 Remaster" finds the album');}
{const w=world({masters:[{id:60,artist:'Taylor Swift',title:'Red',main:601,vinyl:[{id:601,year:'2012'}]},{id:61,artist:'Taylor Swift',title:"Red (Taylor's Version)",main:611,vinyl:[{id:611,year:'2021'}]}]});
  const l=await w.api.pressings({artist:'Taylor Swift',title:"Red (Taylor's Version)"});t(l[0]?.id===611,'"(Taylor\'s Version)" stays its own album, not the 2012 one');}
{const w=world({masters:[{id:70,artist:'Phoebe Bridgers',title:'Punisher',main:701,vinyl:[{id:701,year:'2020'}]}]});
  const l=await w.api.pressings({artist:'Phoebe Bridgers',title:'Punisher'});t(l[0]?.id===701&&w.calls.length===3,'a plain name still takes just 3 Discogs calls');}
{const w=world({masters:[]});t(await code(w.api.pressings({artist:'Nobody',title:'Nothing (Deluxe)'}))==='none','an album Discogs doesn\'t have still says "couldn\'t find"');}
{const w=world({masters:[{id:80,artist:'Some Band',title:'Tape Only',main:0,vinyl:[]}]});t(await code(w.api.pressings({artist:'Some Band',title:'Tape Only'}))==='novinyl','an album with no vinyl anywhere still says so');}
{const w=world({masters:[{id:90,artist:'Some Band',title:'Album',vinyl:[]},{id:91,artist:'Some Band',title:'Album',vinyl:[]},{id:92,artist:'Some Band',title:'Album',vinyl:[]},{id:93,artist:'Some Band',title:'Album',vinyl:[]},{id:94,artist:'Some Band',title:'Album',vinyl:[]}]});
  await code(w.api.pressings({artist:'Some Band',title:'Album'}));t(w.calls.filter(c=>c.op==='versions').length<=4,'a miss opens at most 4 album pages');}
{const w=world({masters:[{id:30,artist:'Blink-182',title:'Dude Ranch',main:301,vinyl:[{id:301,year:'1997'}]},{id:31,artist:'Blink-182',title:'Enema Of The State',main:311,vinyl:[{id:311,year:'1999'}]}]});
  const l=await w.api.byMaster({artist:'blink-182',title:'Enema Of The State',umaster:30});t(l[0]?.id===311,'an AI master number for a different album by the same artist is ignored');}
{const w=world({releases:[{id:1,artist:'Senses Fail',title:'Still Searching',year:'2006'},{id:2,artist:'Senses Fail',title:'Still Searching',year:'2021'},{id:3,artist:'Other',title:'Still Searching',year:'2010'}]});
  const l=await w.api.discogsLook({artist:'Senses Fail',title:'Still Searching (Deluxe Version)'});t(l[0]?.by==='Senses Fail'&&l.some(x=>x.id===2)&&l[0].name==='Still Searching','search results for picking by hand put this artist first');}
{const {api}=world({});t(api.mxCut('The Shape Of Punk To Come (Deluxe Edition)')==='The Shape Of Punk To Come'&&api.mxCut('Hybrid Theory [20th Anniversary Edition]')==='Hybrid Theory'&&api.mxCut("Speak Now (Taylor's Version)")==="Speak Now (Taylor's Version)",'name cleanup takes off editions and keeps real names');}

// Brackets of every kind.
const one=(id,title,artist='Band')=>({id,artist,title,main:id*10+1,vinyl:[{id:id*10+1,year:'2000'}]});
for(const nm of['Album (2011 Remaster)','Album [Remastered]','Album (Bonus Track Version)','Album (Mono)','Album (Super Deluxe)','Album (Expanded Edition)','Album - Remastered 2009','Album (Deluxe) [Explicit]']){
  const w=world({masters:[one(1,'Album')]});t((await w.api.pressings({artist:'Band',title:nm}))[0]?.id===11,`"${nm}" finds the album`)}
{const w=world({masters:[one(1,'Album')]});await w.api.pressings({artist:'Band',title:'Album (2011 Remaster)'});t(!w.calls.some(c=>c.op==='find'&&/[()[\]]/.test(c.title)),'no search sent to Discogs has brackets in it');}
{const w=world({masters:[one(1,'Album'),one(2,'Album (Live)')]});t((await w.api.pressings({artist:'Band',title:'Album (Live)'}))[0]?.id===21,'"(Live)" finds the live album, not the studio one');}
{const w=world({masters:[one(1,'Album')]});t(await code(w.api.pressings({artist:'Band',title:'Album (Live)'}))==='none','"(Live)" never saves the studio album when the live one isn\'t there');}
{const w=world({masters:[one(2,'Album (Live)'),one(1,'Album')]});t((await w.api.pressings({artist:'Band',title:'Album'}))[0]?.id===11,'a plain name skips a live album that comes back first');}
{const w=world({masters:[one(61,"Red (Taylor's Version)",'Taylor Swift'),one(60,'Red','Taylor Swift')]});t((await w.api.pressings({artist:'Taylor Swift',title:'Red'}))[0]?.id===601,'"Red" picks the 2012 album even when the re-recording comes back first');}
{const w=world({masters:[one(60,'Red','Taylor Swift'),one(61,"Red (Taylor's Version)",'Taylor Swift')]});t((await w.api.pressings({artist:'Taylor Swift',title:"Red (Taylor’s Version) [Deluxe]"}))[0]?.id===611,'"Red (Taylor’s Version) [Deluxe]" picks the re-recording');}
{const w=world({masters:[one(5,'Album','Artist A')]});t((await w.api.pressings({artist:'Artist A & Artist B',title:'Album'}))[0]?.id===51,'two artists on Spotify, one on Discogs: still found');}
{const w=world({masters:[one(7,'Album: The Story')]});t((await w.api.pressings({artist:'Band',title:'Album'}))[0]?.id===71,'Discogs adds a subtitle after a colon: still found');}
{const w=world({masters:[one(8,'Who? What!')]});t((await w.api.pressings({artist:'Band',title:'Who? What!'}))[0]?.id===81,'question and exclamation marks in a name still search fine');}
{const w=world({masters:[one(60,'Red','Taylor Swift'),one(61,"Red (Taylor's Version)",'Taylor Swift')]});t((await w.api.byMaster({artist:'Taylor Swift',title:"Red (Taylor's Version)",umaster:60}))[0]?.id===611,'an AI master number for "Red" is ignored for "Red (Taylor\'s Version)"');}

// The album page's Pressings and Credits: in the browser (masterOf) and on our server (lib/albums.js), which must pick the same album.
const {masters:srvMasters}=await import('../lib/albums.js');
async function server(wd,artist,title){const w=world(wd),real=globalThis.fetch;
  globalThis.fetch=async u=>{const x=new URL(u),p=x.searchParams,m=p.has('q')?{artist:p.get('q'),title:'',wide:1}:{artist:p.get('artist'),title:p.get('release_title')};return new Response(JSON.stringify(await w.ds('find',m)),{status:200})};
  try{const l=await srvMasters({DISCOGS_KEY:'k',DISCOGS_SECRET:'s'},artist,title),vin=l.find(r=>(wd.masters.find(x=>x.id===r.id)?.vinyl||[]).length);return(vin||l[0])?.id??null}finally{globalThis.fetch=real}}
const cases=[
  ['"(Deluxe Edition)"',{masters:[{id:10,artist:'Refused',title:'The Shape Of Punk To Come (A Chimerical Bombination In 12 Bursts)',vinyl:[{id:101}]}]},'Refused','The Shape Of Punk To Come (Deluxe Edition)',10],
  ['"(2011 Remaster)"',{masters:[one(1,'Siamese Dream','The Smashing Pumpkins')]},'The Smashing Pumpkins','Siamese Dream (2011 Remaster)',1],
  ['" - 2019 Remaster"',{masters:[one(1,'Abbey Road','The Beatles')]},'The Beatles','Abbey Road - 2019 Remaster',1],
  ['an album page without vinyl comes first',{masters:[{id:30,artist:'Blink-182',title:'Enema Of The State',vinyl:[]},one(31,'Enema Of The State','Blink-182')]},'blink-182','Enema Of The State',31],
  ['"Red" with the re-recording first',{masters:[one(61,"Red (Taylor's Version)",'Taylor Swift'),one(60,'Red','Taylor Swift')]},'Taylor Swift','Red',60],
  ['"Red (Taylor\'s Version)"',{masters:[one(60,'Red','Taylor Swift'),one(61,"Red (Taylor's Version)",'Taylor Swift')]},'Taylor Swift',"Red (Taylor's Version)",61],
  ['"(Live)" with only the studio album',{masters:[one(1,'Album')]},'Band','Album (Live)',null],
  ['two artists',{masters:[one(5,'Album','Artist A')]},'Artist A & Artist B','Album',5],
  ['a colon subtitle on Discogs',{masters:[one(7,'Album: The Story')]},'Band','Album',7],
  ['not on Discogs',{masters:[]},'Nobody','Nothing (Deluxe)',null]];
for(const[m,wd,artist,title,want]of cases){const b=await world(wd).api.masterOf({artist,title}),sv=await server(wd,artist,title);t(b===want&&sv===want,`album page, ${m}: the browser and our server both pick ${want??'nothing'}`)}
{const w=world({masters:[one(1,'Siamese Dream','The Smashing Pumpkins')]});await w.api.masterOf({artist:'The Smashing Pumpkins',title:'Siamese Dream (2011 Remaster)'});t(!w.calls.some(c=>c.op==='find'&&/[()[\]]/.test(c.title)),'the album page sends no brackets to Discogs either');}

// Dec 20 (Rob: the Norma Jean search found the album but still asked). When every vinyl release Discogs finds for the artist is one album whose name
// only differs by edition words, it's found, with no question. The standard black copy goes first, ahead of colored and numbered ones.
{const w=world({releases:[{id:801,artist:'Norma Jean',title:'Bless The Martyr And Kiss The Child Remastered',year:'2022',format:['Vinyl','LP','Album','Limited Edition','Numbered'],formats:[{name:'Vinyl',qty:'1',text:'Clear w/ Black Splatter'}],have:212},
    {id:802,artist:'Norma Jean',title:'Bless The Martyr And Kiss The Child Remastered',year:'2022',format:['Vinyl','LP','Album','Reissue'],have:1180},{id:803,artist:'Norma Jean',title:'Bless The Martyr And Kiss The Child Remastered',year:'2022',format:['Vinyl','LP','Album','Reissue'],formats:[{name:'Vinyl',qty:'1',text:'Gold'}],have:340}]});
  const l=await w.api.pressings({artist:'Norma Jean',title:'Bless The Martyr And Kiss The Child'});
  t(l.length===3&&l[0].id===802,'one album with edition words on Discogs is found, and the standard black copy comes first');
  t(l.find(v=>v.id===801)?.note==='Clear w/ Black Splatter'&&l.find(v=>v.id===802)?.own===1180,'each pressing keeps its color note and owner count for the picker');}
{const w=world({releases:[{id:811,artist:'Band',title:'Album Live',year:'2001'}]});t(await code(w.api.pressings({artist:'Band',title:'Album'}))==='none','a live album still never stands in for the studio album');}
{const w=world({releases:[{id:821,artist:'Band',title:'Album Remastered',year:'2001'},{id:822,artist:'Band',title:'Album Something Else',year:'2003'}]});t(await code(w.api.pressings({artist:'Band',title:'Album'}))==='none','two different albums in the results still ask');}
