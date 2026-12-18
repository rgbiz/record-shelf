// Pages with their own link card (lib/page-card.js): /unbox, /legends, /grail, /friends, /discover, /crates/<name>, /search?q=<artist>.
// Plain Node, no network: the page is index.html from disk, and Spotify and Apple answer from a stand-in.
import fs from'node:fs';const R=new URL('../',import.meta.url).pathname,O='https://pagecards.goinggoldrecords.pages.dev';
const fn=p=>import('file://'+R+'functions/'+p);
const ART='https://i.scdn.co/image/ab6761610000e5eb0123456789abcdef0123456789abcdef';
globalThis.fetch=async u=>{u=String(u);if(u.includes('/api/token'))return new Response(JSON.stringify({access_token:'t',expires_in:3600}));
  if(u.includes('/search?type=artist'))return new Response(JSON.stringify({artists:{items:/Sade/i.test(decodeURIComponent(u))?[{name:'Sade',images:[{url:ART}]}]:[{name:'Somebody Else',images:[{url:ART}]}]}}));
  return new Response(JSON.stringify({results:[]}))};
const env={SPOTIFY_SECRET:'x',ASSETS:{fetch:async u=>new Response(fs.readFileSync(R+(new URL(u).pathname==='/'?'index.html':new URL(u).pathname.slice(1))))}};
let bad=0;const ck=(k,v,x='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',k,v?'':JSON.stringify(x))};
const get=async(f,path,params={})=>{const r=await(await fn(f)).onRequestGet({request:new Request(O+path),env,params}),h=await r.text();
  const t=k=>((new RegExp(`(?:property|name)="${k}" content="([^"]*)`).exec(h)||[])[1]||'').replace(/&#(\d+);/g,(_,n)=>String.fromCharCode(n));
  return{r,h,t,title:t('og:title'),d:t('og:description'),img:t('og:image'),url:t('og:url'),tw:t('twitter:card'),wh:/og:image:width/.test(h)}};
const sq=f=>{const b=fs.readFileSync(R+'img/'+f);return b.readUInt32BE(16)===1200&&b.readUInt32BE(20)===630};
let p=await get('unbox.js','/unbox');
ck('unbox: html page',p.r.status===200&&/text\/html/.test(p.r.headers.get('content-type')),p.r.status);
ck('unbox: its own title',/^Unbox: snap your shelf/.test(p.title)&&/<title>Unbox: snap your shelf/.test(p.h),p.title);
ck('unbox: says what it does',/photo of your record shelf/.test(p.d)&&p.t('description')===p.d,p.d);
ck('unbox: the site logo, from the address it was opened on',p.img===O+'/img/logo-banner.png?v=1',p.img);
ck('unbox: logo banner, link to /unbox',p.tw==='summary_large_image'&&p.wh&&p.url==='https://goinggoldvinyl.com/unbox'&&/rel="canonical" href="https:\/\/goinggoldvinyl.com\/unbox"/.test(p.h),p.url);
ck('unbox: still the whole site',/<script src="\/js\/hauls\/unbox.js"><\/script>/.test(p.h));
for(const[f,path,img,word]of[['legends.js','/legends','legends-card.png',/135 records every collection needs, five for each of 27 genres/],['grail.js','/grail','grail-card.png',/rare pressings/],['platinum.js','/platinum','grail-card.png',/rare pressings/],['friends.js','/friends','friends-card.png',/Follow your friends/],['discover.js','/discover','discover-card.png',/up to own it, right to want it, left to pass/]]){
  p=await get(f,path);ck(`${path}: own words, site logo`,(word.test(p.d)||word.test(p.title))&&p.img===O+'/img/logo-banner.png?v=1'&&p.tw==='summary_large_image'&&p.url==='https://goinggoldvinyl.com'+(path==='/platinum'?'/grail':path),p)}
ck('the logo banner is 1200x630',sq('logo-banner.png'));
p=await get('crates/[slug].js','/crates/jazz-legends',{slug:'jazz-legends'});
ck('Legends crate: name, its records, the logo',p.title==='Jazz Legends | Going Gold Vinyl'&&/Kind of Blue, A Love Supreme, Time Out and more/.test(p.d)&&p.img===O+'/img/logo-banner.png?v=1'&&p.tw==='summary_large_image'&&p.url==='https://goinggoldvinyl.com/crates/jazz-legends',p);
p=await get('crates/[slug].js','/crates/blue-note-records',{slug:'blue-note-records'});
ck('label run: rule, goes gold, the logo',/^Blue Note run/.test(p.title)&&/Any five records on Blue Note\. Own five and the run goes gold\. Like Blue Train/.test(p.d)&&p.img===O+'/img/logo-banner.png?v=1',p);
p=await get('crates/[slug].js','/crates/rick-rubin',{slug:'rick-rubin'});ck('producer run',/^Rick Rubin \|/.test(p.title),p.title);
p=await get('crates/[slug].js','/crates/scarce-pressings',{slug:'scarce-pressings'});ck('Grail crate: its words, the logo',p.title.startsWith('Scarce pressings')&&p.img===O+'/img/logo-banner.png?v=1',p);
p=await get('crates/[slug].js','/crates/my-own-shelf',{slug:'my-own-shelf'});ck("someone's own crate keeps the site's card",/logo-banner\.png/.test(p.img)&&/Going Gold Vinyl: share/.test(p.title),p.title);
p=await get('crates/[slug].js','/crates/%3Cscript%3E',{slug:'%3Cscript%3E'});ck('nothing unsafe comes through',!/<script>alert|%3Cscript/.test(p.title)&&/logo-banner\.png/.test(p.img),p.title);
p=await get('search.js','/search?q=sade');ck('artist search: name, the logo',p.title==='Records by Sade | Going Gold Vinyl'&&p.img===O+'/img/logo-banner.png?v=1'&&p.tw==='summary_large_image'&&p.url==='https://goinggoldvinyl.com/search?q=sade',p);
p=await get('search.js','/search?q=blue');ck('other search: its words, site picture',p.title==='blue | Going Gold Vinyl'&&/logo-banner\.png/.test(p.img),p);
p=await get('search.js','/search?q=%22%3E%3Cb%3E');ck('search words are made safe',!/"><b>/.test(p.h.split('</head>')[0]),p.title);
p=await get('search.js','/search');ck('empty search: the site as is',/Going Gold Vinyl: share/.test(p.title));
const {SECURITY}=await import('file://'+R+'lib/headers.js');
for(const[f,path,params]of[['legends.js','/legends'],['grail.js','/grail'],['friends.js','/friends'],['discover.js','/discover'],['crates/[slug].js','/crates/jazz-legends',{slug:'jazz-legends'}],['crates/[slug].js','/crates/mine',{slug:'mine'}],['search.js','/search?q=sade'],['search.js','/search']]){const r=(await get(f,path,params)).r;ck(path+': security headers',Object.entries(SECURITY).every(([k,v])=>r.headers.get(k)===v))}
{const oc=await fn('og/cover.js');const go=async q=>oc.onRequestGet({request:new Request(O+'/og/cover.jpg?u='+encodeURIComponent(q))});
  ck('album frame: only real covers',(await go('https://evil.example/x.jpg')).status===400&&(await go('http://i.scdn.co/image/ab67616d0000b273d6dc0df89fb8efb0146f')).status===400);
  globalThis.fetch=async()=>new Response('nope',{status:502});const r=await go('https://i.scdn.co/image/ab67616d0000b273d6dc0df89fb8efb0146f');
  ck('album frame: plain cover when resizing fails',r.status===302&&r.headers.get('location')==='https://i.scdn.co/image/ab67616d0000b273d6dc0df89fb8efb0146f',r.status);
  let asked=null;globalThis.fetch=async(u,o)=>{asked=o;return new Response('jpg',{headers:{'content-type':'image/jpeg','cf-resized':'internal=ok/m q=0 n=10'}})};const r2=await go('https://i.scdn.co/image/ab67616d0000b273d6dc0df89fb8efb0146f');
  ck('album frame: cover padded to 1200x630 in red, logo in the corner',r2.status===200&&asked?.cf?.image?.fit==='pad'&&asked.cf.image.width===1200&&asked.cf.image.height===630&&asked.cf.image.background==='#e8391f'&&/logo-card\.png/.test(asked.cf.image.draw?.[0]?.url),asked)}
console.log(bad?'BAD '+bad:'ALL GOOD');process.exit(bad?1:0)
