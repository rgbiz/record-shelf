// Checks the link back from the AI (/unbox#h=…): what an AI builds with encodeURIComponent reads back as the same list. Runs in plain Node, no browser.
import fs from 'node:fs';
const dir=new URL('.',import.meta.url).pathname,src=fs.readFileSync(dir+'../js/components/ai-box.js','utf8'),i=src.indexOf('const aiDec='),j=src.indexOf('};',i)+1;
const aiDec=new Function('return '+src.slice(i+'const aiDec='.length,j))();
const t=(ok,m)=>console.log(`${ok?'ok':'FAIL'} ${m}`);
const lines=fs.readFileSync(dir+'fixtures/unbox-sample.txt','utf8').replace(/```[\w-]*/g,'').trim().split('\n').slice(1).join('\n');
t(aiDec(encodeURIComponent(lines))===lines,'a link built with encodeURIComponent reads back whole');
t(aiDec('Eminem|Curtain+Call|2005')==='Eminem|Curtain Call|2005','a + reads as a space');
t(aiDec('Sly%20%26%20the%20Family%20Stone|Fresh%7C%E2%80%93')==='Sly & the Family Stone|Fresh|–','&, | and an en dash come back');
t(aiDec('A%20B|50%|C%20D')==='A B|50%|C D','a stray % keeps the rest of the list');
t(aiDec('A|B%0AC|D')==='A|B\nC|D','%0A starts a new record');
