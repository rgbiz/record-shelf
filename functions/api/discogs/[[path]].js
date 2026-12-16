// Live shelves and one-tap adds. Reads are live or cached for at most 30 minutes, well inside Discogs' six-hour rule.
import {ready,open,IN,call,say,no,row,vinyl,Oops} from '../../../lib/discogs.js';
const plain=s=>String(s).normalize('NFKD').toLowerCase().replace(/ - (single|ep)$/,'').replace(/[([].*?[)\]]/g,' ').replace(/&/g,' and ').replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/^the /,''),num=x=>/^\d{1,10}$/.test(String(x))?+x:0;
// Finds the album, then its vinyl. The main pressing comes first when it's on vinyl, otherwise the earliest one that is.
async function pressings(env,me,artist,title){const ask=async p=>(await(await call(env,'/database/search?'+new URLSearchParams({...p,per_page:'10'}),{me})).json()).results||[],hit=l=>l.find(r=>{const[a,...t]=String(r.title).split(' - ');return plain(a.replace(/\s\(\d+\)$/,'').replace(/\*$/,''))===plain(artist)&&plain(t.join(' - '))===plain(title)});
  let m=hit(await ask({type:'master',artist,release_title:title}))||hit(await ask({type:'master',q:artist+' '+title}));
  if(!m){const r=hit(await ask({type:'release',format:'Vinyl',artist,release_title:title}));if(!r)throw new Oops('none',404);return[{id:r.id,year:r.year||'',country:r.country||'',label:r.label?.[0]||'',cat:r.catno||'',format:(r.format||[]).join(', ')}]}
  const[main,v]=await Promise.all([call(env,'/masters/'+m.id,{me}).then(r=>r.json()),call(env,`/masters/${m.id}/versions?format=Vinyl&per_page=100&sort=released&sort_order=asc`,{me}).then(r=>r.json())]);
  const l=(v.versions||[]).map(x=>({id:x.id,year:String(x.released||'').slice(0,4),country:x.country||'',label:x.label||'',cat:x.catno||'',format:x.format||''}));if(!l.length)throw new Oops('novinyl',404);const i=l.findIndex(x=>x.id===main.main_release);if(i>0)l.unshift(...l.splice(i,1));else if(i<0)l.sort((a,b)=>(a.year||'9999').localeCompare(b.year||'9999'));return l}
export async function onRequest(ctx){const{request:q,env}=ctx,u=new URL(q.url),[what='',name='']=u.pathname.replace(/^\/api\/discogs\/?/,'').split('/');if(!ready(env))return no('off',503);
  const me=await open(env,q,IN);try{
    if(q.method==='GET'){
      if(what==='me')return say({name:me?.u||null});
      if(what==='records'||what==='wants'){const user=decodeURIComponent(name).toLowerCase(),page=Math.max(1,num(u.searchParams.get('page')||1));if(!/^[\w.-]{1,40}$/.test(user))return no('name');const own=me?.u.toLowerCase()===user,key=new Request(`${u.origin}/cache/${what}/${user}/${page}`),store=own?null:globalThis.caches?.default,had=await store?.match(key);if(had){const r=new Response(had.body,had);r.headers.set('cache-control','no-store');return r}
        const d=await(await call(env,`/users/${encodeURIComponent(user)}/${what==='wants'?'wants?':'collection/folders/0/releases?sort=added&sort_order=desc&'}per_page=100&page=${page}`,{me:own?me:null})).json(),l=(what==='wants'?d.wants:d.releases||[]).map(r=>r.basic_information),out={pages:d.pagination?.pages||1,rows:(what==='wants'?l:l.filter(vinyl)).map(row)};
        if(store)ctx.waitUntil?.(store.put(key,say(out,200,{'cache-control':'max-age=1800'})));return say(out)}
      if(what==='pressings'){if(!me)return no('login',401);const a=(u.searchParams.get('artist')||'').slice(0,200),t=(u.searchParams.get('title')||'').slice(0,200);if(!a||!t)return no('name');return say({list:await pressings(env,me,a,t)})}
      return no('method',404)}
    // From here on, a person tapped something. Only their own Discogs, only from this site.
    if(q.headers.get('origin')!==u.origin)return no('origin',403);if(!me)return no('login',401);const id=num(name),who=encodeURIComponent(me.u);if(!id)return no('name');
    if(what==='want'&&/^(PUT|DELETE)$/.test(q.method)){await call(env,`/users/${who}/wants/${id}`,{me,method:q.method==='DELETE'?'DELETE':'PUT'});return say({ok:true})}
    if(what==='have'&&q.method==='POST'){const r=await(await call(env,`/users/${who}/collection/folders/1/releases/${id}`,{me,method:'POST'})).json(),rec=await call(env,'/releases/'+id,{me}).then(r=>r.json()).then(row).catch(()=>null);return say({instance:r.instance_id,record:rec})}
    if(what==='have'&&q.method==='DELETE'){const i=num(u.searchParams.get('instance'));if(!i)return no('name');await call(env,`/users/${who}/collection/folders/1/releases/${id}/instances/${i}`,{me,method:'DELETE'});return say({ok:true})}
    return no('method',405)
  }catch(e){if(e instanceof Oops)return no(e.code,e.status);console.error('discogs',e.message);return no('discogs',502)}}
