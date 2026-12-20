// Says who's signed in, and signs the few Discogs requests this site makes. The visitor's browser sends them.
import {ready,open,IN,sign,say,no,call,Oops} from '../../../lib/discogs.js';
const num=x=>/^\d{1,10}$/.test(String(x))?+x:0,txt=x=>typeof x==='string'?x.trim().slice(0,200):'',NAME=/^[\w.-]{1,40}$/;
// Every request that can be signed, spelled out. Changes only ever touch the signed-in person's own Discogs.
function plan(b,me){const u=me&&encodeURIComponent(me.u),id=num(b.id),pg=Math.max(1,num(b.page)),q=p=>new URLSearchParams(p);
  switch(b.op){
    case'records':return NAME.test(b.user)&&['GET',`/users/${b.user}/collection/folders/0/releases?`+q({sort:'added',sort_order:'desc',per_page:'100',page:pg})];
    case'wants':return NAME.test(b.user)&&['GET',`/users/${b.user}/wants?`+q({per_page:'100',page:pg})];
    case'find':return txt(b.artist)&&txt(b.title)&&['GET','/database/search?'+q({type:b.release?'release':'master',...b.release&&{format:'Vinyl'},...b.wide?{q:txt(b.artist)+' '+txt(b.title)}:{artist:txt(b.artist),release_title:txt(b.title)},per_page:b.release?'20':'10'})];
    case'catno':return txt(b.catno)&&['GET','/database/search?'+q({type:'release',catno:txt(b.catno).slice(0,40),...txt(b.artist)?{artist:txt(b.artist)}:{},per_page:'10'})];
    // A barcode, as a shop's scanner reads it: digits only. A record's UPC can come back with an extra 0 in front (EAN-13); the page tries both.
    case'barcode':{const c=String(b.code||'').replace(/\D/g,'');return/^\d{8,14}$/.test(c)&&['GET','/database/search?'+q({type:'release',barcode:c,per_page:'15'})]}
    case'user':return NAME.test(b.user)&&['GET','/users/'+b.user];
    case'master':return id&&['GET','/masters/'+id];
    case'versions':return id&&['GET',`/masters/${id}/versions?`+q({format:'Vinyl',per_page:'100',sort:'released',sort_order:'asc'})];
    case'release':return id&&['GET','/releases/'+id];
    case'want':return u&&id&&['PUT',`/users/${u}/wants/${id}`];
    case'unwant':return u&&id&&['DELETE',`/users/${u}/wants/${id}`];
    case'have':return u&&id&&['POST',`/users/${u}/collection/folders/1/releases/${id}`];
    // Who this sign-in belongs to, asked only when Discogs turns a save down, to tell a sign-in Discogs stopped accepting from one record it refused.
    case'identity':return u&&['GET','/oauth/identity'];
    case'copies':return u&&id&&['GET',`/users/${u}/collection/releases/${id}`];
    case'unhave':return u&&id&&num(b.instance)&&['DELETE',`/users/${u}/collection/folders/${num(b.folder)||1}/releases/${id}/instances/${num(b.instance)}`]}
  return null}
// Covers for the few rare pressings nobody else has a picture of. Discogs wants its photos fresh, so an address is kept for five hours at most.
// Discogs is often busy for our shared address. One busy answer ends the round, and a miss is left alone for ten minutes.
async function art(env,url){const db=env.DB,now=Date.now(),H=36e5,ids=[...new Set((await(await env.ASSETS.fetch(new URL('/data/platinum.json',url))).json()).map(x=>num(x.discogs)).filter(Boolean))].slice(0,40),out={},kept=new Map();
  await db.prepare("DELETE FROM tubes WHERE album LIKE 'art|%' AND (at<? OR vids='' AND at<?)").bind(now-5*H,now-H/6).run();for(const r of(await db.prepare("SELECT album,vids FROM tubes WHERE album LIKE 'art|%'").all()).results)kept.set(r.album,r.vids);
  let busy=false;for(const id of ids){const k='art|'+id;let u=kept.get(k);if(u===undefined&&!busy){u='';try{const x=await Promise.race([call(env,'/releases/'+id),new Promise((_,f)=>setTimeout(()=>f(Error('slow')),4000))]),l=(await x.json()).images||[],i=l.find(i=>i.type==='primary')||l[0];if(/^https:\/\/i\.discogs\.com\//.test(i?.uri||''))u=i.uri}catch(e){busy=e.code!=='none';console.log('art '+id+': '+e.message)}
    await db.prepare('INSERT INTO tubes(album,vids,at) VALUES(?,?,?) ON CONFLICT(album) DO UPDATE SET vids=excluded.vids,at=excluded.at').bind(k,u,now).run()}if(u)out[id]=u}
  return{art:out}}
// Discogs owner counts for Grail pressings. Discogs blocks this server, so a signed-in visitor's browser counts and the site keeps one number per Grail album, with its date, for everyone.
// Only albums in data/platinum.json are kept, and a count is replaced at most once an hour.
const MAXOWN=200000;
async function owners(env,url,b,me){const db=env.DB,keys=new Set((await(await env.ASSETS.fetch(new URL('/data/platinum.json',url))).json()).map(x=>x.artist+'|'+x.title));
  if(!b){const out={};for(const r of(await db.prepare("SELECT album,vids,at FROM tubes WHERE album LIKE 'own|%'").all()).results){const k=r.album.slice(4);if(keys.has(k))out[k]={n:+r.vids||0,at:r.at}}return{owners:out}}
  const k=typeof b.key==='string'?b.key:'',n=Number(b.n);if(!keys.has(k)||!Number.isInteger(n)||n<0||n>MAXOWN)return null;const now=Date.now(),put=(key,v)=>db.prepare('INSERT INTO tubes(album,vids,at) VALUES(?,?,?) ON CONFLICT(album) DO UPDATE SET vids=excluded.vids,at=excluded.at').bind(key,v,now).run();
  // Owner counts only creep up or down. A count close to the kept one replaces it (at most once an hour). One far off is held back until a
  // second signed-in person counts about the same, so one made-up number can't stick, and a wrong first number can still be put right.
  const had=await db.prepare('SELECT vids,at FROM tubes WHERE album=?').bind('own|'+k).first(),old=had?+had.vids||0:null,close=x=>old===null||x<=old*1.5+50&&x>=old*.5-50;
  if(close(n)){if(old===null||had.at<now-36e5)await put('own|'+k,String(n));await db.prepare('DELETE FROM tubes WHERE album=?').bind('ownp|'+k).run();return{ok:true}}
  let p=null;try{p=JSON.parse((await db.prepare('SELECT vids FROM tubes WHERE album=? AND at>?').bind('ownp|'+k,now-7*864e5).first())?.vids||'null')}catch{}
  if(p&&p.u!==me&&Math.abs(p.n-n)<=Math.max(5,n*.1)){await put('own|'+k,String(n));await db.prepare('DELETE FROM tubes WHERE album=?').bind('ownp|'+k).run();return{ok:true}}
  await put('ownp|'+k,JSON.stringify({n,u:me}));return{ok:true,held:true}}
export async function onRequest(ctx){const{request:q,env}=ctx,u=new URL(q.url),[what='']=u.pathname.replace(/^\/api\/discogs\/?/,'').split('/');if(!ready(env))return no('off',503);const me=await open(env,q,IN);
  try{if(q.method==='GET'&&what==='me')return say({name:me?.u||null});
    if(q.method==='GET'&&what==='art'){const from=q.headers.get('sec-fetch-site');if(from&&from!=='same-origin')return no('origin',403);return say(env.DB?await art(env,u):{art:{}})}
    if(q.method==='GET'&&what==='owners'){const from=q.headers.get('sec-fetch-site');if(from&&from!=='same-origin')return no('origin',403);return say(env.DB?await owners(env,u):{owners:{}})}
    if(q.method==='POST'&&what==='owners'){if(q.headers.get('origin')!==u.origin)return no('origin',403);const t=await q.text();if(t.length>500)return no('big',413);let b;try{b=JSON.parse(t)}catch{return no('json')}if(!b||typeof b!=='object')return no('json');if(!me)return no('login',401);if(!env.DB)return no('off',503);const r=await owners(env,u,b,me.u.toLowerCase());return r?say(r):no('name')}
    if(q.method==='POST'&&what==='sign'){if(q.headers.get('origin')!==u.origin)return no('origin',403);const t=await q.text();if(t.length>2000)return no('big',413);let b;try{b=JSON.parse(t)}catch{return no('json')}if(!b||typeof b!=='object')return no('json');if(!me)return no('login',401);const p=plan(b,me);return p?say(await sign(env,p[0],p[1],me)):no('name')}
    return no('method',405)
  }catch(e){if(e instanceof Oops)return no(e.code,e.status);console.error('discogs',e.message);return no('discogs',502)}}
