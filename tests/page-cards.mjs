// Pages with their own link card (lib/page-card.js): /unbox. Plain Node, no network: the page is index.html from disk.
import fs from'node:fs';const R=new URL('../',import.meta.url).pathname;
const ub=await import('file://'+R+'functions/unbox.js');
const env={ASSETS:{fetch:async u=>new Response(fs.readFileSync(R+(new URL(u).pathname==='/'?'index.html':new URL(u).pathname.slice(1))))}};
let bad=0;const ck=(k,v,x='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',k,v?'':JSON.stringify(x))};
const r=await ub.onRequestGet({request:new Request('https://pagecards.goinggoldrecords.pages.dev/unbox'),env}),h=await r.text();
const t=k=>((new RegExp(`(?:property|name)="${k}" content="([^"]*)`).exec(h)||[])[1]||'').replace(/&#(\d+);/g,(_,n)=>String.fromCharCode(n));
ck('unbox: html page',r.status===200&&/text\/html/.test(r.headers.get('content-type')),r.status);
ck('unbox: its own title',/^Unbox: snap your shelf/.test(t('og:title'))&&/<title>Unbox: snap your shelf/.test(h),t('og:title'));
ck('unbox: says what it does',/photo of your record shelf/.test(t('og:description'))&&t('description')===t('og:description'),t('og:description'));
ck('unbox: its own picture, from the address it was opened on',t('og:image')==='https://pagecards.goinggoldrecords.pages.dev/img/unbox-card.png?v=1',t('og:image'));
ck('unbox: the picture is there, 1200x630',(()=>{const b=fs.readFileSync(R+'img/unbox-card.png');return b.readUInt32BE(16)===1200&&b.readUInt32BE(20)===630})());
ck('unbox: big card, link to /unbox',t('twitter:card')==='summary_large_image'&&t('og:url')==='https://goinggoldvinyl.com/unbox'&&/rel="canonical" href="https:\/\/goinggoldvinyl.com\/unbox"/.test(h),t('og:url'));
ck('unbox: still the whole site',/<script src="\/js\/hauls\/unbox.js"><\/script>/.test(h));
console.log(bad?'BAD '+bad:'ALL GOOD');process.exit(bad?1:0)
