// Search and AI tools: robots.txt, sitemap.xml, llms.txt, and the schema.org tags album and profile pages carry.
// Plain Node, no network: the page is index.html from disk and the database is in memory.
import fs from'node:fs';const R=new URL('../',import.meta.url).pathname,fn=p=>import('file://'+R+'functions/'+p);
const LIVE='https://goinggoldvinyl.com',PRE='https://seo.goinggoldrecords.pages.dev';
let bad=0;const ck=(k,v,x='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',k,v?'':JSON.stringify(x).slice(0,400))};
globalThis.fetch=async()=>new Response('{}',{status:404});
const {DatabaseSync}=await import('node:sqlite');const raw=new DatabaseSync(':memory:');raw.exec(fs.readFileSync(R+'schema.sql','utf8'));
const sq=(q,a=[])=>({bind:(...b)=>sq(q,b),first:async()=>raw.prepare(q).get(...a)??null,all:async()=>({results:raw.prepare(q).all(...a)}),run:async()=>({meta:{changes:Number(raw.prepare(q).run(...a).changes)}})}),DB={prepare:q=>sq(q),batch:async l=>{for(const x of l)await x.run()}};
raw.exec("INSERT INTO profiles(name,avatar,private,at) VALUES('rae.digs','https://i.discogs.com/rae.jpg',0,1),('quiet.one','',1,1)");
const ASSETS={fetch:async u=>new Response(fs.readFileSync(R+(new URL(u).pathname==='/'?'index.html':new URL(u).pathname.slice(1))))},env={ASSETS,DB};
const text=async(f,url,params={})=>{const r=await(await fn(f)).onRequestGet({request:new Request(url),env,params});return{r,t:await r.text()}};
const ld=h=>{const m=/<script type="application\/ld\+json" id="ld">([\s\S]*?)<\/script>/.exec(h);return m?JSON.parse(m[1])['@graph']:null};

// robots.txt
let{t}=await text('robots.txt.js',LIVE+'/robots.txt');
ck('robots.txt lets crawlers in and points to the sitemap',/User-agent: \*\nAllow: \//.test(t)&&t.includes('Sitemap: '+LIVE+'/sitemap.xml'),t);
ck('robots.txt keeps them out of the API and personal pages',['/api/','/auth/','/unsaved','/hauls','/settings'].every(p=>t.includes('Disallow: '+p+'\n')),t);
ck('robots.txt never blocks link-card pictures or public pages',!/Disallow: \/(og|u|album|crates|legends|grail)\b/.test(t)&&!/Disallow: \/\n/.test(t),t);
({t}=await text('robots.txt.js',PRE+'/robots.txt'));ck('a preview tells every crawler to stay out',/User-agent: \*\nDisallow: \/\n/.test(t)&&!t.includes('Sitemap'),t);

// sitemap.xml
({t}=await text('sitemap.xml.js',LIVE+'/sitemap.xml'));const locs=[...t.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1].replace(/&amp;/g,'&'));
ck('sitemap is valid-looking XML with the main pages',t.startsWith('<?xml')&&['/','/about','/legends','/grail','/discover','/friends','/unbox'].every(p=>locs.includes(LIVE+p)),locs.slice(0,8));
ck('every address is on goinggoldvinyl.com and listed once',locs.every(l=>l.startsWith(LIVE+'/'))&&new Set(locs).size===locs.length);
ck('public profiles in, private ones out',locs.includes(LIVE+'/u/rae.digs')&&!locs.some(l=>l.includes('quiet.one')),locs.filter(l=>l.includes('/u/')));
const al=await fn('a/[key].js'),albums=locs.filter(l=>l.includes('/album/'));let miss=[];
for(const l of albums){const k=decodeURIComponent(l.split('/album/')[1]);if(!await al.find(env,new URL(l),k))miss.push(k)}
ck(`all ${albums.length} album addresses open their record`,albums.length>300&&!miss.length,miss.slice(0,5));
const legendIds=JSON.parse(fs.readFileSync(R+'data/must-haves.json','utf8')).flatMap(g=>g.albums).map(a=>LIVE+'/album/'+encodeURIComponent(a.id));
ck('every Legend is in it under its own id',legendIds.every(l=>locs.includes(l)));
const cr=await fn('crates/[slug].js'),crates=locs.filter(l=>l.includes('/crates/'));miss=[];
for(const l of crates)if(!await cr.crateCard(env,new URL(l),decodeURIComponent(l.split('/crates/')[1])))miss.push(l);
ck(`all ${crates.length} crate addresses have their own card`,crates.length>50&&!miss.length,miss);
ck('the page opens a run from the short name the sitemap uses',/slug\(r\.name\)===k/.test(fs.readFileSync(R+'js/core/routes.js','utf8')));

// llms.txt
({t}=await text('llms.txt.js',LIVE+'/llms.txt'));ck('llms.txt says what the site is and links its pages',t.startsWith('# Going Gold Vinyl\n\n> ')&&t.includes(LIVE+'/legends')&&t.includes('Discogs')&&!/undefined|NaN/.test(t),t.slice(0,300));

// Structured data
const {WEBSITE}=await import('file://'+R+'lib/seo.js'),home=ld(fs.readFileSync(R+'index.html','utf8'));
ck('the home page says it is the Going Gold Vinyl website (same words as lib/seo.js)',JSON.stringify(home?.[0])===JSON.stringify(WEBSITE),home);
let{r,t:h}=await text('a/[key].js',LIVE+'/album/cesaria-evora-miss-perfumado',{key:'cesaria-evora-miss-perfumado'});let g=ld(h),a=g?.find(x=>x['@type']==='MusicAlbum');
ck('an album page says what album it is, by whom, with cover and year',a?.name==='Miss Perfumado'&&a.byArtist?.name==='Cesária Évora'&&a.datePublished==='1992'&&/^https:\/\/i\.scdn\.co\//.test(a.image)&&a.url===LIVE+'/album/cesaria-evora-miss-perfumado'&&g[0]['@type']==='WebSite',g);
ck('only one block of tags, and nothing breaks out of it',(h.match(/application\/ld\+json/g)||[]).length===1&&!/<\/script/i.test(/id="ld">([\s\S]*?)<\/script>/.exec(h)[1]));
({t:h}=await text('a/[key].js',LIVE+'/a/cesaria-evora-miss-perfumado',{key:'cesaria-evora-miss-perfumado'}));
ck('an older /a/ link points search engines to the /album/ address',h.includes('<link rel="canonical" href="'+LIVE+'/album/cesaria-evora-miss-perfumado"'));
({r,t:h}=await text('u/[[path]].js',LIVE+'/u/rae.digs',{path:['rae.digs']}));g=ld(h);const p=g?.find(x=>x['@type']==='ProfilePage');
ck('a public profile says whose it is and can be listed',p?.mainEntity?.name==='rae.digs'&&p.mainEntity.image==='https://i.discogs.com/rae.jpg'&&!/noindex/.test(h)&&!r.headers.get('x-robots-tag'),[p,r.headers.get('x-robots-tag')]);
({r,t:h}=await text('u/[[path]].js',LIVE+'/u/quiet.one',{path:['quiet.one']}));
ck('a private profile is kept out of search and says nothing about its owner',/<meta name="robots" content="noindex">/.test(h)&&r.headers.get('x-robots-tag')==='noindex'&&!ld(h).some(x=>x['@type']==='ProfilePage'));
({r,t:h}=await text('u/[[path]].js',LIVE+'/u/never.joined',{path:['never.joined']}));
ck('someone who never joined stays out of search',/noindex/.test(h)&&r.headers.get('x-robots-tag')==='noindex');

console.log(bad?`${bad} failed`:'all passed');process.exit(bad?1:0);
