// Checks You & them: which of their records you both own, and which are on your wish list. Runs in plain Node, no browser.
import fs from 'node:fs';
const dir=new URL('.',import.meta.url).pathname,js=fs.readFileSync(dir+'../index.html','utf8').match(/src="\/js\/[^"]+"/g).map(s=>fs.readFileSync(dir+'..'+s.slice(5,-1),'utf8')).join('\n');
const share=js.match(/function yaShare\([\s\S]*?return\{common,wants\}\}/)[0];
const norm=new Function('return '+js.match(/norm=(s=>[^\n]*?trim\(\)\.replace\(\/\^the \/,''\));/)[1])(),
  keys=new Function('norm','return '+js.match(/keys=(a=>\[a\.artist[^\n]*?\);)/)[1].slice(0,-1))(norm),
  yaKeys=new Function('keys','return '+js.match(/yaKeys=(l=>\{[^\n]*?return s\})/)[1])(keys),
  yaShare=new Function('yaKeys','keys','return '+share)(yaKeys,keys);
const t=(ok,m,x='')=>console.log(`${ok?'ok':'FAIL'} ${m}`,ok?'':JSON.stringify(x));
const a=(artist,title,alias)=>({id:artist+title,artist,title,...alias&&{alias}});
const theirs=[a('Miles Davis','Kind of Blue'),a('The Beatles','Abbey Road'),a('Nas','Illmatic'),a('Björk','Homogenic'),a('Prince','Purple Rain'),a('Talking Heads','Remain in Light',{titles:['Remain In Light (Remastered)']})];
const have=[{id:1,artist:'Miles Davis',title:'Kind Of Blue (Deluxe Edition)'},{id:2,artist:'Beatles',title:'Abbey Road'},{id:3,artist:'Someone',title:'Else'},{id:4,artist:'Prince',title:'Purple Rain'}];
const want=[{id:5,artist:'Nas',title:'Illmatic'},{id:6,artist:'Prince',title:'Purple Rain'},{id:7,artist:'Bjork',title:'Homogenic'},{id:8,artist:'Nobody',title:''}];
let s=yaShare(theirs,have,want);const ids=l=>l.map(x=>x.title).join('|');
t(ids(s.common)==='Kind of Blue|Abbey Road|Purple Rain','records you both own, matched the way the shelf matches albums (case, The, deluxe)',ids(s.common));
t(ids(s.wants)==='Illmatic|Homogenic','their records on your wish list, accents ignored',ids(s.wants));
t(!s.wants.some(x=>s.common.includes(x)),'a record you own never counts as wanted too');
s=yaShare(theirs,[{artist:'Talking Heads',title:'Remain In Light (Remastered)'}],[]);t(s.common.length===1,'their album names in other words still match',ids(s.common));
s=yaShare(theirs,[],[]);t(!s.common.length&&!s.wants.length,'nothing in common is fine');
s=yaShare([],have,want);t(!s.common.length,'an empty shelf of theirs gives nothing');
t(!/fetch\(|fapi\(|localStorage|SAFE\.set/.test(share+js.match(/async function yaLoad\(\)[^\n]*/)[0]),'nothing about the comparison is sent or kept');
