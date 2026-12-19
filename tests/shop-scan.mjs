// Checks shopping mode's barcode handling (js/components/store-scan.js) and pasted links in Search (js/search/paste-link.js). Plain Node, no browser.
// A misread barcode is thrown away, a UPC read with an extra 0 still finds its record on a pretend Discogs, the vinyl copy wins, and the exact
// pressing rides along. Links: Discogs, Spotify and Apple Music say exactly which album; Amazon and eBay give their words; a bare number says so.
import fs from 'node:fs';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const t=(ok,m)=>console.log(`${ok?'ok':'FAIL'} ${m}`);
const scan=read('js/components/store-scan.js'),paste=read('js/search/paste-link.js'),from=read('js/components/album-from.js');
const pick=(src,re)=>src.split('\n').find(l=>re.test(l));
// The barcode check digit.
const gtinOK=new Function(pick(scan,/^const gtinOK=/)+';return gtinOK')();
t(gtinOK('036000291452')&&gtinOK('0036000291452')&&gtinOK('4006381333931')&&gtinOK('96385074'),'real UPC, EAN-13 and EAN-8 barcodes pass the check digit');
t(!gtinOK('036000291453')&&!gtinOK('12345')&&!gtinOK(''),'a misread or short number is thrown away');
// Looking a barcode up on a pretend Discogs.
const dgLine=pick(from,/^const dgArtist=/)+'\n'+pick(from,/^const dgSplit=/);
const look=scan.match(/const BCREG=[\s\S]*?return null\}/)[0],ask='';
const mk=(db,me='rob',test='',mbdb={})=>{const calls=[];const ds=async(op,m)=>{calls.push(m.code);return{results:db[m.code]||[]}};
  const fetch=async u=>{const x=new URL(u,'https://x');if(x.hostname==='musicbrainz.org'){const c=x.searchParams.get('query').replace('barcode:','');calls.push('mb:'+c);return{ok:true,status:200,json:async()=>({releases:mbdb[c]||[]})}}const c=x.searchParams.get('code');calls.push('server:'+c);return{ok:true,json:async()=>({results:db[c]||[]})}};
  return{calls,fn:new Function('ds','TEST','me','fetch','oops',dgLine+'\nconst SHOPDEMO={demo:0};'+ask+'\n'+look+';return shopLook')(ds,test,me,fetch,c=>Error(c))}};
{const w=mk({'045778654220':[{id:1,title:'Refused - The Shape Of Punk To Come',format:['CD','Album'],year:'1998'},{id:2,master_id:31,title:'Refused - The Shape Of Punk To Come',format:['Vinyl','LP','Album'],year:'1998',country:'US',label:['Epitaph'],cover_image:'https://i.discogs.com/x.jpg'}]});
  const r=await w.fn('0045778654220');t(r&&r.rel===2&&r.master===31,'a UPC read with an extra 0 in front still finds the record, and the vinyl copy wins over the CD');
  t(r&&r.artist==='Refused'&&r.title==='The Shape Of Punk To Come','artist and title come from the Discogs name');t(r&&r.pname==='1998 · US · Epitaph','the exact pressing is named for Unsaved');t(w.calls.join()==='0045778654220,045778654220','tries the number as read, then without the extra 0')}

// Test modes on the preview: real lookups through our server, a sample album only when Discogs can't be reached.
{const w=mk({'045778654220':[{id:5,title:'Refused - The Shape Of Punk To Come',format:['Vinyl'],year:'1998'}]},'tester','crates');const r=await w.fn('045778654220');t(r&&r.rel===5&&!r.demo&&w.calls.join()==='mb:045778654220,mb:0045778654220,server:045778654220','test mode tries the free lookup, then our server')}
{const w=mk({},'tester','crates');const f=w.fn;const r=await new Function('f','return f')(f)('1');t(r===null,'test mode with no match says Discogs doesn\'t know it')}

// Signed out: MusicBrainz from the visitor's own browser, and the barcode rides along for Submit.
{const w=mk({},'','',{'602445790067':[{title:'The Shape Of Punk To Come',date:'2010-06-01',country:'US','artist-credit':[{name:'Refused'}],media:[{format:'12" Vinyl'}],'label-info':[{label:{name:'Epitaph'}}]}]});const r=await w.fn('602445790067');t(r&&r.artist==='Refused'&&r.title==='The Shape Of Punk To Come'&&r.year==='2010'&&!r.rel&&r.ubc==='602445790067'&&w.calls.join()==='mb:602445790067','signed out: MusicBrainz names the album, no Discogs pressing yet, barcode kept for Submit')}
{const w=mk({},'','',{'0602445790067':[{title:'X','artist-credit':[{name:'A',joinphrase:' & '},{name:'B'}]}]});const r=await w.fn('602445790067');t(r&&r.artist==='A & B'&&w.calls.join()==='mb:602445790067,mb:0602445790067','signed out: tries the barcode with an extra 0 too, and joins two artists')}

// One barcode, several pressings: the Japanese copy (named in Japanese) loses to the US one, even when Discogs lists it first.
{const w=mk({'602445790067':[{id:9,title:'テイラー・スウィフト - Midnights = ミッドナイツ',format:['Vinyl','LP'],country:'Japan',year:'2024'},{id:8,title:'Taylor Swift - Midnights',format:['Vinyl','LP'],country:'US',year:'2022'},{id:7,title:'Taylor Swift - Midnights',format:['CD'],country:'US'}]});const r=await w.fn('602445790067');t(r&&r.rel===8&&r.artist==='Taylor Swift','one barcode for US and Japanese pressings: the US vinyl wins, named in English')}
{const w=mk({});t(await w.fn('0045778654220')===null,'a barcode Discogs doesn\'t know says so instead of guessing')}
{const w=mk({'036000291452':[{id:7,title:'Artist - Album',format:['Vinyl']}]},'');const r=await w.fn('036000291452');t(r&&r.rel===7&&w.calls.join()==='mb:036000291452,mb:0036000291452,server:036000291452','signed out and MusicBrainz has nothing: our server is the last try, no sign-in needed')}
{const w=mk({'0720642442524':[{id:9,title:'Nirvana (2) - Nevermind*',format:['Vinyl'],cover_image:'https://s.discogs.com/spacer.gif'}]});const r=await w.fn('720642442524');t(r&&r.artist==='Nirvana'&&r.cover==='','a 12-digit UPC also tries with a 0 in front; Discogs\' number suffixes and blank covers are dropped')}
// Pasted links.
const pasteSrc=[pick(paste,/^const LJUNK=/),pick(paste,/^const linkWords=/),pick(paste,/^const slugOf=/),paste.match(/function pasteOf[\s\S]*?\n  return\{site,words:linkWords\(name\)\}\}/)[0],pick(paste,/^const looksLink=/)].join('\n');
const {pasteOf,looksLink}=new Function(pasteSrc+';return{pasteOf,looksLink}')();
const L=u=>pasteOf(u)||{};
{const x=L('https://www.discogs.com/release/1257133-Refused-The-Shape-Of-Punk-To-Come');t(x.dg==='release'&&x.id===1257133&&x.words==='Refused The Shape Of Punk To Come','Discogs release link: exact record, words kept for signed-out visitors')}
{const x=L('https://www.discogs.com/master/31839-Refused-The-Shape-Of-Punk-To-Come');t(x.dg==='master'&&x.id===31839,'Discogs master link')}
{const x=L('https://www.discogs.com/Refused-The-Shape-Of-Punk-To-Come/release/1257133');t(x.dg==='release'&&x.id===1257133&&/Refused/.test(x.words),'old-style Discogs link')}
{const x=L('https://open.spotify.com/album/4LH4d3cOWNNsVw41Gqt2kv?si=abc');t(x.site==='Spotify'&&x.spotify==='4LH4d3cOWNNsVw41Gqt2kv','Spotify album link')}
{const x=L('https://music.apple.com/us/album/the-shape-of-punk-to-come/1440840473');t(x.apple===1440840473&&x.words==='the shape of punk to come','Apple Music album link')}
{const x=L('https://www.amazon.com/Shape-Punk-Come-Refused/dp/B00000IOHB/ref=sr_1_1?keywords=refused');t(x.site==='Amazon'&&x.words==='Shape Punk Come Refused','Amazon link: words before /dp/, the item code dropped')}
{const x=L('https://www.ebay.com/itm/Refused-The-Shape-Of-Punk-To-Come-Vinyl-LP-NEW-Sealed/284512345678');t(x.site==='eBay'&&x.words==='Refused The Shape Of Punk To Come','eBay link: words after /itm/, shop words like Vinyl, LP, New and Sealed dropped')}
{const x=L('https://www.ebay.com/itm/284512345678');t(x.site==='eBay'&&!x.words,'eBay link with only a number has no words, so the page asks for the name')}
{const x=L('https://a.co/d/3xYzAbc');t(x.site==='Amazon'&&!x.words,'Amazon short link has no words')}
{const x=L('https://www.roughtrade.com/en-us/product/refused/the-shape-of-punk-to-come');t(x.words==='the shape of punk to come','any other shop: the longest dashed part of the link')}
t(looksLink('https://www.ebay.com/itm/1')&&looksLink('www.amazon.com/x/dp/B0')&&!looksLink('refused')&&!looksLink('the shape of punk'),'only links count as links; ordinary searches stay searches');
