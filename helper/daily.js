// The daily Discogs check. Vercel runs it once a day (helper/vercel.json). Discogs turns Cloudflare away, so this reads Discogs from here:
// for each Going Gold member the site names, it reads their public Discogs collection (newest 100 adds) and their wish list, the same
// pages anyone can see signed out, and sends them to the site, which saves them as that member's past Discogs days (functions/api/daily).
// So a friend's Discogs adds reach their followers' Activity within a day, even if that friend never opens Going Gold.
// Discogs no longer answers signed-out reads from here, so it uses its own Discogs app keys (DAILY_DISCOGS_KEY and DAILY_DISCOGS_SECRET,
// a separate app from the site's sign-in one). App keys read only what anyone can see: a private collection still says no (403), and
// they can't sign in as anyone or change anything on Discogs. It goes slowly (one Discogs page every 1.5 seconds, under Discogs' limit
// of 60 a minute) and stops after four minutes; whoever's left goes first tomorrow.
// The site starts at most one run every 20 hours, so calling this address again does nothing. No packages; IDENTITY_KEY seals each request.
import {seal} from './identity.js';
const DG='https://api.discogs.com/users/',UA='GoingGoldDaily/1.0 +https://goinggoldvinyl.com',NAME=/^[\w.-]{1,40}$/,PACE=+(globalThis.process?.env?.DAILY_PACE||1500),BUDGET=24e4,WANTPAGES=5;
const wait=ms=>new Promise(f=>setTimeout(f,ms)),json=(d,status=200)=>new Response(JSON.stringify(d,null,1),{status,headers:{'content-type':'application/json','cache-control':'no-store'}});
// Only what the site uses from each item, so the request stays small.
const slim=x=>{const b=x?.basic_information||{};return{date_added:x?.date_added,basic_information:{id:b.id,title:b.title,year:b.year,cover_image:b.cover_image,artists:(b.artists||[]).map(a=>({name:a.name,anv:a.anv,join:a.join})),formats:(b.formats||[]).map(f=>({name:f.name,text:f.text,descriptions:f.descriptions})),labels:(b.labels||[]).slice(0,1).map(l=>({name:l.name,catno:l.catno}))}}};
let last=0,AUTH='';async function page(url){for(let n=0;n<3;n++){const gap=last+PACE-Date.now();if(gap>0)await wait(gap);last=Date.now();
  let r;try{r=await fetch(url,{headers:{'User-Agent':UA,...AUTH&&{Authorization:AUTH}}})}catch{continue}
  if(r.status===429){await wait(2e4);continue}if(r.status>=500)continue;return{status:r.status,d:r.ok?await r.json().catch(()=>null):null}}return{status:0,d:null}}
// One member: their newest 100 collection items, and their whole wish list when it's five pages or less.
export async function readOne(name){const rec=await page(`${DG}${name}/collection/folders/0/releases?sort=added&sort_order=desc&per_page=100&page=1`);
  if(rec.status!==200||!rec.d)return{name,status:rec.status||502};
  const wants=[];let pages=1,ok=true;for(let p=1;p<=Math.min(pages,WANTPAGES);p++){const w=await page(`${DG}${name}/wants?per_page=100&page=${p}`);if(w.status!==200||!w.d){ok=false;break}pages=w.d.pagination?.pages||1;wants.push(...(w.d.wants||[]).map(slim))}
  return{name,status:200,records:(rec.d.releases||[]).map(slim),moreRecords:(rec.d.pagination?.pages||1)>1,...ok&&{wants,moreWants:pages>WANTPAGES}}}
const post=async(site,key,path,b)=>{const body=JSON.stringify({...b,ts:Date.now()});const r=await fetch(site+'/api/daily/'+path,{method:'POST',headers:{'content-type':'application/json','x-gg-sig':await seal(key,body)},body});return{status:r.status,d:await r.json().catch(()=>null)}};
export async function daily(req,key,env,site='https://goinggoldvinyl.com',dk={}){const u=new URL(req.url),t0=Date.now();
  if(!dk.key||!dk.secret)return json({error:'Discogs app keys are missing: add DAILY_DISCOGS_KEY and DAILY_DISCOGS_SECRET (see README.md).'},503);AUTH=`Discogs key=${dk.key}, secret=${dk.secret}`;
  // A look without saving anything, on preview copies of the helper only: ?dry=name1,name2 shows what Discogs gives for them.
  if(env!=='production'&&u.searchParams.has('dry')){const names=u.searchParams.get('dry').split(',').map(s=>s.trim().toLowerCase()).filter(n=>NAME.test(n)).slice(0,3),out=[];for(const n of names)out.push(await readOne(n));return json({dry:true,read:out})}
  if(req.method!=='GET')return json({error:'method'},405);if(!key||key.length<24)return json({error:'IDENTITY_KEY is missing'},503);
  const who=await post(site,key,'who',{});if(who.status!==200)return json({error:'site',status:who.status},502);
  const names=(who.d?.names||[]).filter(n=>NAME.test(n)),done={checked:0,saved:0,private:0,skipped:0,left:0};if(who.d?.again)return json({again:true,note:'Already ran in the last 20 hours.'});
  for(const n of names){if(Date.now()-t0>BUDGET){done.left++;continue}const r=await readOne(n);done.checked++;
    if(r.status===200||r.status===403){const s=await post(site,key,'days',r);if(s.status===200&&s.d?.private)done.private++;else if(s.status===200&&!s.d?.skipped)done.saved++;else done.skipped++}else done.skipped++}
  return json(done)}
