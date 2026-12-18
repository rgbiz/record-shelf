// Link cards: a profile's own card (drawn by its owner's browser, kept by the friends API, shown by /u/name), and covers for
// album links that have none of their own. Runs on plain Node, with the stand-in database and no network.
import fs from'node:fs';const R=new URL('../',import.meta.url).pathname;
const fr=await import('file://'+R+'functions/api/friends/%5B%5Bpath%5D%5D.js'),pu=await import('file://'+R+'functions/u/%5B%5Bpath%5D%5D.js'),al=await import('file://'+R+'functions/a/%5Bkey%5D.js');
const {seal}=await import('file://'+R+'lib/discogs.js'),{d1}=await import('./api.mjs');
const env={DB:d1(),DISCOGS_KEY:'k',DISCOGS_SECRET:'s',COOKIE_KEY:'test-key',ASSETS:{fetch:async u=>new Response(fs.readFileSync(R+(new URL(u).pathname==='/'?'index.html':new URL(u).pathname.slice(1))))}},O='https://x.test';
let bad=0;const ck=(k,v,x='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',k,v?'':JSON.stringify(x))};
const who=async n=>(await seal(env,'__Host-gg',{u:n,t:'t',s:'s'},600)).split(';')[0];
const api=async(m,p,b,as,type='application/json')=>{const r=await fr.onRequest({request:new Request(O+'/api/friends/'+p,{method:m,headers:{...m!=='GET'&&{origin:O,'content-type':type},...as&&{cookie:await who(as)}},...b!==undefined&&{body:type==='application/json'?JSON.stringify(b):b}}),env});const t=r.headers.get('content-type')||'';return{s:r.status,...t.includes('json')?await r.json():{bytes:new Uint8Array(await r.arrayBuffer()),type:t}}};
const jpeg=(w,h,n=2000)=>{const b=new Uint8Array(n);b.set([0xFF,0xD8,0xFF,0xE0,0,4,0,0,0xFF,0xC0,0,17,8,h>>8,h&255,w>>8,w&255]);return b};
const page=async p=>{const r=await pu.onRequestGet({params:{path:p.split('/')},request:new Request(O+'/u/'+p),env});const h=r.headers.get('content-type')?.includes('html')?await r.text():'',t=k=>(new RegExp(`(?:property|name)="${k}" content="([^"]*)`).exec(h)||[])[1];return{s:r.status,r,h,loc:r.headers.get('location'),img:(s=>{try{const x=new URL(String(s).replace(/&amp;/g,'&'));return x.pathname==='/og/cover.jpg'?x.searchParams.get('u'):s}catch{return s}})(t('og:image')),framed:/\/og\/cover\.jpg\?u=/.test(t('og:image')||''),title:t('og:title'),d:t('og:description'),url:t('og:url'),type:r.headers.get('content-type')}};
const AV='https://i.discogs.com/abc/rs:fill/w:500/pic.jpeg';
ck('reads a JPEG size from its header',JSON.stringify(fr.jpegSize(jpeg(1200,630)))==='{"h":630,"w":1200}'&&fr.jpegSize(new Uint8Array([0x89,0x50,0x4E,0x47]))===null);
// No profile yet: the site's own card, but the name in the title.
let p=await page('Rob');ck('not joined: site card, their shelf in the title',/logo-banner\.png/.test(p.img)&&p.title==='rob&#39;s Discogs shelf'&&p.url==='https://goinggoldvinyl.com/u/rob'&&/<title>rob&#39;s Discogs shelf<\/title>/.test(p.h),p);
ck('not joined: search engines told not to list it',/<meta name="robots" content="noindex">/.test(p.h)&&p.r.headers.get('x-robots-tag')==='noindex');
ck('bad names just get the page',(await page('..%2F..')).s===200);
await api('PUT','me',{avatar:AV},'Rob');
{const j=await page('rob');ck('joined: own title, listed as usual',j.title==='rob on Going Gold Vinyl'&&!/noindex/.test(j.h)&&!j.r.headers.get('x-robots-tag'),j.title)}
let me=await api('GET','me',undefined,'Rob');ck('me says the card is missing',me.card?.v===fr.CARDV&&me.card.ok===false,me.card);
ck('signed out can\'t send a card',(await api('PUT','card?v='+fr.CARDV,jpeg(1200,630),null,'image/jpeg')).s===401);
ck('wrong size refused',(await api('PUT','card?v='+fr.CARDV,jpeg(800,600),'Rob','image/jpeg')).s===400);
ck('not a JPEG refused',(await api('PUT','card?v='+fr.CARDV,new Uint8Array(3000).fill(7),'Rob','image/jpeg')).s===400);
ck('too big refused',(await api('PUT','card?v='+fr.CARDV,jpeg(1200,630,600_000),'Rob','image/jpeg')).s===413);
ck('old design refused',(await api('PUT','card?v=0',jpeg(1200,630),'Rob','image/jpeg')).s===409);
ck('other sites refused',(await fr.onRequest({request:new Request(O+'/api/friends/card?v=1',{method:'PUT',headers:{origin:'https://evil.test',cookie:await who('Rob')},body:jpeg(1200,630)}),env})).status===403);
const J=jpeg(1200,630,4321);ck('card kept',(await api('PUT','card?v='+fr.CARDV,J,'Rob','image/jpeg')).s===200);
me=await api('GET','me',undefined,'Rob');ck('me says the card is ready',me.card.ok===true,me.card);
p=await page('rob');ck('profile link shows the card',/^https:\/\/x\.test\/u\/rob\/card\.jpg\?v=\d+$/.test(p.img)&&/See rob&#39;s records/.test(p.d),p.img);
const img=await page('rob/card.jpg');const got=new Uint8Array(await img.r.arrayBuffer());ck('the card itself',img.type==='image/jpeg'&&got.length===J.length&&got.every((x,i)=>x===J[i]),[img.type,got.length]);
// A new picture makes the card stale until it's drawn again.
await api('PUT','me',{avatar:AV+'?2'},'Rob');p=await page('rob');ck('new picture: site card until redrawn',/logo-banner\.png/.test(p.img),p.img);
ck('stale card image sends the site card',(await page('rob/card.jpg')).loc?.endsWith('/img/logo-banner.png?v=1'));
await api('PUT','card?v='+fr.CARDV,J,'Rob','image/jpeg');ck('redrawn',/card\.jpg/.test((await page('rob')).img));
// Private: no card, no picture, and it's deleted.
await api('PUT','me',{private:true},'Rob');p=await page('rob');ck('private profile: site card and says private',/logo-banner\.png/.test(p.img)&&/private/.test(p.d),p);
ck('private: card gone from the database',!env.DB.raw.prepare('SELECT 1 FROM cards WHERE name=?').get('rob'));
ck('private: can\'t send a card',(await api('PUT','card?v='+fr.CARDV,J,'Rob','image/jpeg')).s===409);
ck('private: card image is the site card',(await page('rob/card.jpg')).loc?.endsWith('/img/logo-banner.png?v=1'));
await api('PUT','me',{private:false},'Rob');
// Pictures through the site: your own, or a public profile's, only from Discogs or Gravatar.
const F=globalThis.fetch;let asked='';globalThis.fetch=async u=>{asked=String(u);return /discogs/.test(asked)?new Response(new Uint8Array([1,2,3]),{headers:{'content-type':'image/jpeg'}}):F(u)};
let a=await api('GET','avatar',undefined,'Rob');ck('your own picture',a.s===200&&a.type==='image/jpeg'&&asked===AV+'?2',[a.s,asked]);
a=await api('GET','avatar/rob');ck('a public profile\'s picture, signed out',a.s===200);
await api('PUT','me',{private:true},'Rob');ck('a private profile\'s picture: no',(await api('GET','avatar/rob')).s===404);ck('your own, even private',(await api('GET','avatar',undefined,'Rob')).s===200);
ck('nobody: no picture',(await api('GET','avatar/nobody')).s===404);
globalThis.fetch=async()=>new Response('<html>',{headers:{'content-type':'text/html'}});await api('PUT','me',{private:false},'Rob');ck('not an image: no',(await api('GET','avatar/rob')).s===404);
ck('deleting the profile deletes the card',(await api('PUT','card?v='+fr.CARDV,J,'Rob','image/jpeg')).s===200&&(await api('DELETE','me',undefined,'Rob')).s===200&&!env.DB.raw.prepare('SELECT 1 FROM cards').get());
// Album links with no cover of their own find one, only on an exact match.
const AP=(artist,title)=>({artistName:artist,collectionName:title,artworkUrl100:'https://is1-ssl.mzstatic.com/image/thumb/X/v4/1/2/3.jpg/100x100bb.jpg'});
let apple=[];globalThis.fetch=async u=>{u=String(u);if(/itunes.*search/.test(u))return new Response(JSON.stringify({results:apple}));if(/api.discogs/.test(u))return new Response(JSON.stringify({title:'Lost Tape',year:1985,artists:[{name:'Demo Band (2)'}]}));return new Response('',{status:500})};
const alb=async k=>{const r=await al.onRequestGet({params:{key:k},request:new Request('https://goinggoldvinyl.com/album/'+k),env}),h=await r.text();return{img:(s=>{try{const x=new URL(String(s).replace(/&amp;/g,'&'));return x.pathname==='/og/cover.jpg'?x.searchParams.get('u'):s}catch{return s}})((/property="og:image" content="([^"]*)/.exec(h)||[])[1]),card:(/name="twitter:card" content="([^"]*)/.exec(h)||[])[1]}};
apple=[AP('Someone Else','Lost Tape'),AP('Demo Band','Lost Tape - EP')];let x=await alb('demo-band-lost-tape-d4455');ck('Discogs record gets a matching cover',/mzstatic.*600x600/.test(x.img)&&x.card==='summary_large_image',x);
apple=[AP('Demo Band','Other Album')];x=await alb('demo-band-lost-tape-d4456');ck('no exact match: site card',/logo-banner\.png/.test(x.img),x);
globalThis.fetch=async u=>/itunes.*search/.test(String(u))?new Response(JSON.stringify({results:[AP('Demo Band','Lost Tape')]})):new Response('',{status:429});
x=await alb('demo-band-lost-tape-d4457');ck('Discogs busy: still matched by the name in the link',/mzstatic/.test(x.img),x);
globalThis.fetch=F;console.log(bad?'BAD '+bad:'ALL GOOD');process.exit(bad?1:0)
