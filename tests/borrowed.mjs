// Checks Borrowed Tastes: which of your playlist albums sit in friends' crates, and who owns each. Runs in plain Node, no browser.
import fs from 'node:fs';
const dir=new URL('.',import.meta.url).pathname,js=fs.readFileSync(dir+'../index.html','utf8').match(/src="\/js\/[^"]+"/g).map(s=>fs.readFileSync(dir+'..'+s.slice(5,-1),'utf8')).join('\n');
const norm=new Function('return '+js.match(/norm=(s=>[^\n]*?trim\(\)\.replace\(\/\^the \/,''\));/)[1])(),
  keys=new Function('norm','return '+js.match(/keys=(a=>\[a\.artist[^\n]*?\);)/)[1].slice(0,-1))(norm),
  btKeys=new Function('keys','return '+js.match(/btKeys=(a=>\[[^\n]*?\]);/)[1])(keys),
  btMatch=new Function('btKeys','return '+js.match(/function btMatch\([\s\S]*?\.sort\(\(x,y\)=>y\.who\.length-x\.who\.length\)\}/)[0])(btKeys),
  btWhy=new Function('return '+js.match(/btWhy=(w=>[^\n]*?);\n/)[1])();
const t=(ok,m,x='')=>console.log(`${ok?'ok':'FAIL'} ${m}`,ok?'':JSON.stringify(x));
const p=(artist,title)=>({id:artist+title,spotify:'sp'+artist+title,artist,title}),r=(artist,title)=>({artist,title});
const plays=[p('Taylor Swift','folklore (deluxe version)'),p('Radiohead','OK Computer OKNOTOK 1997 2017'),p('Nas','Illmatic'),p('Björk','Homogenic'),p('Nobody','Here')];
const shelves=[['sam.digs',[r('Taylor Swift','Folklore'),r('Nas','Illmatic'),r('Prince','Purple Rain'),r('Nas','Illmatic')]],['jo.wax',[r('Bjork','Homogenic'),r('Nas','Illmatic'),r('','')]],['crate.digger',[]]];
const l=btMatch(shelves,plays),ids=l.map(h=>h.d.title).join('|');
t(ids==='Illmatic|folklore (deluxe version)|Homogenic','playlist albums found in friends\' crates, most-owned first, names matched loosely (case, deluxe, accents)',ids);
t(l[0].who.join()==='sam.digs,jo.wax','each friend counted once, even with two copies',l[0].who);
t(!l.some(h=>h.d.artist==='Prince'),'a friend\'s album that\'s on none of your playlists stays out');
t(!btMatch([],plays).length&&!btMatch(shelves,[]).length,'no friends or no playlists gives an empty crate');
t(btWhy(['sam'])==="In sam's crate"&&btWhy(['sam','jo'])==="In sam's and jo's crates"&&btWhy(['a','b','c'])==="In a's crate and 2 more",'each card says whose crate it came from');
const load=js.match(/function btLoad\(\)[\s\S]*?\n\/\/ Tapping/)[0];
t(!/fapi\('(PUT|POST)'|localStorage|SAFE\.set|fetch\(/.test(load),'looking through friends\' crates sends and saves nothing');
t(/const SOON=\{[^}]*friends:true/.test(js),'the crate is switched on');
