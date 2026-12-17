// Says who's signed in, and signs the few Discogs requests this site makes. The visitor's browser sends them.
import {ready,open,IN,sign,say,no,call,Oops} from '../../../lib/discogs.js';
const num=x=>/^\d{1,10}$/.test(String(x))?+x:0,txt=x=>typeof x==='string'?x.trim().slice(0,200):'',NAME=/^[\w.-]{1,40}$/;
// Every request that can be signed, spelled out. Changes only ever touch the signed-in person's own Discogs.
// Looking an album up changes nothing and is counted against the visitor's own address, so it's signed for signed-out visitors too.
const READ=new Set(['find','master','versions','release']);
function plan(b,me){const u=me&&encodeURIComponent(me.u),id=num(b.id),pg=Math.max(1,num(b.page)),q=p=>new URLSearchParams(p);
  switch(b.op){
    case'records':return NAME.test(b.user)&&['GET',`/users/${b.user}/collection/folders/0/releases?`+q({sort:'added',sort_order:'desc',per_page:'100',page:pg})];
    case'wants':return NAME.test(b.user)&&['GET',`/users/${b.user}/wants?`+q({per_page:'100',page:pg})];
    case'find':return txt(b.artist)&&txt(b.title)&&['GET','/database/search?'+q(b.wide?{type:'master',q:txt(b.artist)+' '+txt(b.title),per_page:'10'}:{type:b.release?'release':'master',...b.release&&{format:'Vinyl'},artist:txt(b.artist),release_title:txt(b.title),per_page:'10'})];
    case'catno':return txt(b.catno)&&['GET','/database/search?'+q({type:'release',catno:txt(b.catno).slice(0,40),...txt(b.artist)?{artist:txt(b.artist)}:{},per_page:'10'})];
    case'master':return id&&['GET','/masters/'+id];
    case'versions':return id&&['GET',`/masters/${id}/versions?`+q({format:'Vinyl',per_page:'100',sort:'released',sort_order:'asc'})];
    case'release':return id&&['GET','/releases/'+id];
    case'want':return u&&id&&['PUT',`/users/${u}/wants/${id}`];
    case'unwant':return u&&id&&['DELETE',`/users/${u}/wants/${id}`];
    case'have':return u&&id&&['POST',`/users/${u}/collection/folders/1/releases/${id}`];
    case'unhave':return u&&id&&num(b.instance)&&['DELETE',`/users/${u}/collection/folders/1/releases/${id}/instances/${num(b.instance)}`]}
  return null}
// Covers for the few rare pressings nobody else has a picture of. Discogs wants its photos fresh, so an address is kept for five hours at most.
// Discogs is often busy for our shared address. One busy answer ends the round, and a miss is left alone for ten minutes.
async function art(env,url){const db=env.DB,now=Date.now(),H=36e5,ids=[...new Set((await(await env.ASSETS.fetch(new URL('/data/platinum.json',url))).json()).map(x=>num(x.discogs)).filter(Boolean))].slice(0,40),out={},kept=new Map();
  await db.prepare("DELETE FROM tubes WHERE album LIKE 'art|%' AND (at<? OR vids='' AND at<?)").bind(now-5*H,now-H/6).run();for(const r of(await db.prepare("SELECT album,vids FROM tubes WHERE album LIKE 'art|%'").all()).results)kept.set(r.album,r.vids);
  let busy=false;for(const id of ids){const k='art|'+id;let u=kept.get(k);if(u===undefined&&!busy){u='';try{const x=await Promise.race([call(env,'/releases/'+id),new Promise((_,f)=>setTimeout(()=>f(Error('slow')),4000))]),l=(await x.json()).images||[],i=l.find(i=>i.type==='primary')||l[0];if(/^https:\/\/i\.discogs\.com\//.test(i?.uri||''))u=i.uri}catch(e){busy=e.code!=='none';console.log('art '+id+': '+e.message)}
    await db.prepare('INSERT INTO tubes(album,vids,at) VALUES(?,?,?) ON CONFLICT(album) DO UPDATE SET vids=excluded.vids,at=excluded.at').bind(k,u,now).run()}if(u)out[id]=u}
  return{art:out}}
export async function onRequest(ctx){const{request:q,env}=ctx,u=new URL(q.url),[what='']=u.pathname.replace(/^\/api\/discogs\/?/,'').split('/');if(!ready(env))return no('off',503);const me=await open(env,q,IN);
  try{if(q.method==='GET'&&what==='me')return say({name:me?.u||null});
    if(q.method==='GET'&&what==='art'){const from=q.headers.get('sec-fetch-site');if(from&&from!=='same-origin')return no('origin',403);return say(env.DB?await art(env,u):{art:{}})}
    if(q.method==='POST'&&what==='sign'){if(q.headers.get('origin')!==u.origin)return no('origin',403);const t=await q.text();if(t.length>2000)return no('big',413);let b;try{b=JSON.parse(t)}catch{return no('json')}if(!b||typeof b!=='object')return no('json');if(!me&&!READ.has(b.op))return no('login',401);const p=plan(b,me);return p?say(await sign(env,p[0],p[1],me)):no('name')}
    return no('method',405)
  }catch(e){if(e instanceof Oops)return no(e.code,e.status);console.error('discogs',e.message);return no('discogs',502)}}
