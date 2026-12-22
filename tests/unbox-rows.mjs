// Checks the Unboxing paste-list reader against a sample list an AI gave back. Runs in plain Node, no browser.
import fs from 'node:fs';
const dir=new URL('.',import.meta.url).pathname,html=fs.readFileSync(dir+'../index.html','utf8').match(/src="\/js\/[^"]+"/g).map(s=>fs.readFileSync(dir+'..'+s.slice(5,-1),'utf8')).join('\n'),i=html.indexOf('function unboxRows(');
let d=0,j=i;for(;j<html.length;j++){if(html[j]==='{')d++;else if(html[j]==='}'&&!--d)break}
const unboxRows=new Function('csvRows','return '+html.slice(i,j+1))(()=>[]),rows=unboxRows(fs.readFileSync(dir+'fixtures/unbox-sample.txt','utf8'));
const t=(ok,m)=>console.log(`${ok?'ok':'FAIL'} ${m}`),by=a=>rows.find(r=>r.title===a);
t(rows.length===26,`reads every line (${rows.length})`);
t(rows.filter(r=>r.artist&&r.title).length===25,'25 rows have an artist and an album');
t(rows.at(-1).raw.startsWith('blue spine')&&!rows.at(-1).title,'an unreadable line is kept, not dropped');
t(by('Curtain Call: The Hits')?.master===19951&&!by('Curtain Call: The Hits').why.length,'a basic row keeps its master number and no flag');
t(by('The Best of The Animals')?.master===0,'an empty master number is fine (falls back to artist and album)');
t(rows.some(r=>r.artist==='Bruce Springsteen & The E Street Band'),'an & in the artist stays');
t(!!by('The Wild, the Innocent & the E Street Shuffle'),'&amp; turns back into &');
t(!!by("The Freewheelin' Bob Dylan")&&!!by('Live/1975–85')&&!!by('1967–1970'),'apostrophes and en dashes stay');
t(by('Live/1975–85').info==='5-LP box set'&&!by('Live/1975–85').why.length,'a plain note shows but does not flag');
t(by('Friends (Original Soundtrack Recording)').info==='Cover verified','"Cover verified" does not flag');
t(by('Highway 61 Revisited').why.includes('Verify cover'),'"Verify cover" flags the record');
t(by('The Bob\'s Burgers Music Album').why.includes('Master ID unverified'),'"unverified" flags the record');
const k=by('Trans-Europe Express');t(k.pick&&k.rel===1018316&&k.master===11118,'a picked pressing keeps its release number');
t(by('Devotion').rel===0,'a basic row never keeps a release number');
const p=by('Dummy');t(p.low&&p.why[0]==='Not sure about this one'&&p.why.includes('Check the year')&&p.why.includes('Check the master number')&&p.info==='Spine faded','low confidence, a bad year and a bad master number are all flagged');
const u=unboxRows('artist|album|year|label|catalog_number|discogs_master_id|discogs_release_id|pressing_choice|confidence|notes\n|||||||unidentified|low|Orange spine, maybe a Stax soul comp\nOtis Redding|Otis Blue?||||123|456|unidentified|medium|Spine says Otis, title unclear');
t(u.length===2&&u.every(r=>r.unid&&!r.pick&&!r.rel&&!r.master&&!r.why.length),'"unidentified" rows are kept as needing a match, with no numbers and no flags');
t(u[0].info==='Orange spine, maybe a Stax soul comp'&&u[1].artist==='Otis Redding','an unidentified row keeps the AI\'s guess');
// The one-link prompt asks matched records to fill in only five fields, and a big collection comes back in one go.
const s=unboxRows('Nirvana|Bleach|1989||SP34|22451||||')[0];t(s.artist==='Nirvana'&&s.title==='Bleach'&&s.year===1989&&s.cat==='SP34'&&s.master===22451&&!s.pick&&!s.low&&!s.unid&&!s.why.length,'a short matched line reads with no flags');
const big=Array.from({length:109},(_,n)=>`Band Number ${n}|A Fairly Long Album Title ${n}|1977||CAT-${n}|${100000+n}||||`).join('\n');
t(unboxRows(big).length===109&&unboxRows(big).every(r=>r.master&&!r.why.length),`109 records read back from one list (link is ${Math.round(encodeURIComponent(big).length/1000)}k characters)`);
