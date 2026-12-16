// Says who's signed in, and signs the few Discogs requests this site makes. The visitor's browser sends them.
import {ready,open,IN,call,sign,say,no,row,vinyl,Oops} from '../../../lib/discogs.js';
const num=x=>/^\d{1,10}$/.test(String(x))?+x:0,txt=x=>typeof x==='string'?x.trim().slice(0,200):'',NAME=/^[\w.-]{1,40}$/;
// Every request that can be signed, spelled out. Changes only ever touch the signed-in person's own Discogs.
function plan(b,me){const u=me&&encodeURIComponent(me.u),id=num(b.id),pg=Math.max(1,num(b.page)),q=p=>new URLSearchParams(p);
  switch(b.op){
    case'records':return NAME.test(b.user)&&['GET',`/users/${b.user}/collection/folders/0/releases?`+q({sort:'added',sort_order:'desc',per_page:'100',page:pg})];
    case'wants':return NAME.test(b.user)&&['GET',`/users/${b.user}/wants?`+q({per_page:'100',page:pg})];
    case'find':return txt(b.artist)&&txt(b.title)&&['GET','/database/search?'+q(b.wide?{type:'master',q:txt(b.artist)+' '+txt(b.title),per_page:'10'}:{type:b.release?'release':'master',...b.release&&{format:'Vinyl'},artist:txt(b.artist),release_title:txt(b.title),per_page:'10'})];
    case'master':return id&&['GET','/masters/'+id];
    case'versions':return id&&['GET',`/masters/${id}/versions?`+q({format:'Vinyl',per_page:'100',sort:'released',sort_order:'asc'})];
    case'release':return id&&['GET','/releases/'+id];
    case'want':return u&&id&&['PUT',`/users/${u}/wants/${id}`];
    case'unwant':return u&&id&&['DELETE',`/users/${u}/wants/${id}`];
    case'have':return u&&id&&['POST',`/users/${u}/collection/folders/1/releases/${id}`];
    case'unhave':return u&&id&&num(b.instance)&&['DELETE',`/users/${u}/collection/folders/1/releases/${id}/instances/${num(b.instance)}`]}
  return null}
export async function onRequest(ctx){const{request:q,env}=ctx,u=new URL(q.url),[what='',name='']=u.pathname.replace(/^\/api\/discogs\/?/,'').split('/');if(!ready(env))return no('off',503);const me=await open(env,q,IN);
  try{if(q.method==='GET'&&what==='me')return say({name:me?.u||null});
    if(q.method==='POST'&&what==='sign'){if(q.headers.get('origin')!==u.origin)return no('origin',403);const t=await q.text();if(t.length>2000)return no('big',413);let b;try{b=JSON.parse(t)}catch{return no('json')}if(!b||typeof b!=='object')return no('json');if(!me&&!/^(records|wants)$/.test(b.op))return no('login',401);const p=plan(b,me);return p?say(await sign(env,p[0],p[1],me)):no('name')}
    // A shared shelf for someone who isn't signed in: tried from here, and kept for at most 30 minutes.
    if(q.method==='GET'&&/^(records|wants)$/.test(what)){const user=decodeURIComponent(name).toLowerCase(),page=Math.max(1,num(u.searchParams.get('page')||1));if(!NAME.test(user))return no('name');const key=new Request(`${u.origin}/cache/${what}/${user}/${page}`),store=globalThis.caches?.default,had=await store?.match(key);if(had){const r=new Response(had.body,had);r.headers.set('cache-control','no-store');return r}
      const d=await(await call(env,plan({op:what,user,page},null)[1])).json(),l=(d.wants||d.releases||[]).map(r=>r.basic_information),out={pages:d.pagination?.pages||1,rows:(what==='wants'?l:l.filter(vinyl)).map(row)};if(store)ctx.waitUntil?.(store.put(key,say(out,200,{'cache-control':'max-age=1800'})));return say(out)}
    return no('method',405)
  }catch(e){if(e instanceof Oops)return no(e.code,e.status);console.error('discogs',e.message);return no('discogs',502)}}
