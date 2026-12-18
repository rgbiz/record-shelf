// Checks how past Discogs adds turn into Activity days. Runs in plain Node, no browser, with made-up records and dates.
import fs from 'node:fs';
const dir=new URL('.',import.meta.url).pathname,html=fs.readFileSync(dir+'../index.html','utf8').match(/src="\/js\/[^"]+"/g).map(s=>fs.readFileSync(dir+'..'+s.slice(5,-1),'utf8')).join('\n'),i=html.indexOf('function pastDays(');
let d=0,j=i;for(;j<html.length;j++){if(html[j]==='{')d++;else if(html[j]==='}'&&!--d)break}
const pastDays=new Function('CATDAY','return '+html.slice(i,j+1))(25),t=(ok,m)=>console.log(`${ok?'ok':'FAIL'} ${m}`);
const NOW=Date.parse('2026-12-18T12:00:00Z'),rec=n=>({id:'a'+n,artist:'Artist '+n,title:'Album '+n,year:1990,cover:n%2?'https://i.discogs.com/x.jpg':'http://bad.test/x.jpg'}),at=(day,h=15)=>new Date(Date.UTC(2025,0,day,h)).toISOString();
// 30 records on Jan 3, 3 on Jan 10 (one a Legend), 2 copies of the same album on Jan 12, 2 wants on Jan 11, 40 wants on Jan 20.
const have=[...Array.from({length:30},(_,n)=>[rec(n),at(3)]),[rec(100),at(10)],[{...rec(101),category:'crown'},at(10,16)],[rec(102),at(10,17)],[rec(103),at(12)],[rec(103),at(12)]],
  want=[[rec(200),at(11)],[rec(201),at(11)],...Array.from({length:40},(_,n)=>[rec(300+n),at(20)])];
let l=pastDays(have,want,[],NOW);const by=id=>l.find(e=>e.id===id),dk=s=>{const x=new Date(s);return x.getFullYear()+'-'+(x.getMonth()+1)+'-'+x.getDate()};
t(l.length===5,`one entry per day and kind (${l.length})`);
const cat=by('dg-have-'+dk(at(3)));t(cat&&cat.cat&&cat.n===30&&cat.ps.length===30&&cat.src==='discogs',`30 adds in one day is a catalog day, not a haul`);
const h=by('dg-have-'+dk(at(10)));t(h&&!h.cat&&h.n===3&&h.ps.every(p=>p.k==='have'),'a small day is a haul of owned records');
t(h.ps.find(p=>p.id==='a101').f==='legend','a Legend keeps its glow');
t(h.at===Date.parse(at(10,17)),'a day is dated by its last add');
t(by('dg-have-'+dk(at(12))).n===1,'two copies of one album on one day count once');
const w=by('dg-want-'+dk(at(11)));t(w&&!w.cat&&w.ps.every(p=>p.k==='want'),'wants stay a wish list update, never a haul');
const wc=by('dg-want-'+dk(at(20)));t(wc&&wc.cat&&wc.n===40,'a big wish list day is a catalog day too');
t(l.every((e,k)=>!k||l[k-1].at>=e.at),'newest first');
t(cat.ps.find(p=>p.id==='a0').cover===''&&cat.ps.find(p=>p.id==='a1').cover.startsWith('https://'),'only https covers are kept');
// Records already in a Going Gold haul from within two days are left out. The same album long before the haul still shows.
l=pastDays([[rec(100),at(10)],[rec(102),at(10)],[rec(102),at(1)]],[],[{at:Date.parse(at(11)),ps:[{id:'a100'}]},{at:Date.parse(at(11)),ps:[{id:'a102'}]}],NOW);
t(l.length===1&&l[0].ps[0].id==='a102'&&l[0].id==='dg-have-'+dk(at(1)),'a record from a Going Gold haul shows only once');
// Big collections: capped at the newest 40 days, and a catalog day keeps at most 60 covers but still counts them all.
l=pastDays(Array.from({length:90},(_,n)=>[rec(n),at(1+n)]),[],[],NOW);t(l.length===40&&l[0].id==='dg-have-'+dk(at(90)),'only the newest 40 days');
l=pastDays(Array.from({length:312},(_,n)=>[rec(n),at(5)]),[],[],NOW);t(l[0].n===312&&l[0].ps.length===60,'a 312-record day shows 60 covers and says 312');
t(pastDays([[rec(1),''],[rec(2),'junk'],[null,at(3)],[rec(3),'2027-06-01T00:00:00Z']],[],[],NOW).length===0,'missing, broken or future dates are skipped');
