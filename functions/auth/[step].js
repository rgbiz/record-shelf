// Sign in with Discogs (OAuth 1.0a). The server signs each step and the visitor's browser sends it, because Discogs limits requests by
// address and Cloudflare's shared ones are usually used up. The login ends up in one encrypted cookie that scripts can't read.
import {ready,seal,open,drop,IN,TRY,DAYS90,sign,whoIs,whoViaHelper,helperOn,Oops,no,say} from '../../lib/discogs.js';
const back=x=>typeof x==='string'&&/^\/(?![\/\\])[^\s\\]{0,200}$/.test(x)?x:'/',tok=x=>typeof x==='string'&&/^[\w-]{4,100}$/.test(x)?x:'';
const go=(u,to,q={},cookie)=>{const x=new URL(back(to),u);for(const[k,v]of Object.entries(q))x.searchParams.set(k,v);return new Response(null,{status:302,headers:{location:x.href,'cache-control':'no-store','referrer-policy':'no-referrer',...cookie&&{'set-cookie':cookie}}})};
export async function onRequest({request:q,env,params}){const u=new URL(q.url),step=params.step;
  if(q.method==='GET'){if(!ready(env))return go(u,'/',{login:'off'});if(step!=='callback')return go(u,'/',{login:'failed'});
    const t=await open(env,q,TRY);if(!t)return go(u,'/',{login:'expired'},drop(TRY));if(u.searchParams.has('denied'))return go(u,t.to,{login:'no'},drop(TRY));const v=tok(u.searchParams.get('oauth_verifier'));if(!v||u.searchParams.get('oauth_token')!==t.t)return go(u,t.to,{login:'failed'},drop(TRY));
    return go(u,t.to,{login:'finish'},await seal(env,TRY,{t:t.t,s:t.s,to:t.to,v},300))}
  if(q.method!=='POST')return no('method',405);if(q.headers.get('origin')!==u.origin)return no('origin',403);if(step==='out')return say({ok:true},200,{'set-cookie':drop(IN)});if(!ready(env))return no('off',503);
  const raw=await q.text();if(raw.length>2000)return no('big',413);let b;try{b=raw?JSON.parse(raw):{}}catch{return no('json')}if(!b||typeof b!=='object')return no('json');
  if(step==='hello')return say(await sign(env,'GET','/oauth/request_token',null,{oauth_callback:u.origin+'/auth/callback'},true));
  if(step==='keep'){const t=tok(b.t),s=tok(b.s);return t&&s?say({go:'https://www.discogs.com/oauth/authorize?oauth_token='+encodeURIComponent(t)},200,{'set-cookie':await seal(env,TRY,{t,s,to:back(b.back)},600)}):no('failed')}
  // The rest only works right after Discogs sent this same browser back here with a yes.
  const t=await open(env,q,TRY);if(!t?.v)return no('expired',401);
  if(step==='trade')return say(await sign(env,'POST','/oauth/access_token',t,{oauth_verifier:t.v},true));
  const me={t:tok(b.t),s:tok(b.s)};if(!me.t||!me.s)return no('failed');if(step==='who')return say(await sign(env,'GET','/oauth/identity',me,{},true));
  // Whose login this is. With the sign-in helper switched on, Discogs' own answer decides, and a different name from the browser is refused.
  // Without it (until it's set up), the browser's report is used, as before; a page that sends none gets one quick check from here.
  if(step==='done'){let name=/^[\w.-]{1,40}$/.test(b.u||'')?b.u:'';
    try{if(helperOn(env)){const real=await whoViaHelper(env,me);if(name&&name.toLowerCase()!==real.toLowerCase())return no('failed',401);name=real}else if(!name)name=await whoIs(env,me,2)}catch(e){return e instanceof Oops?no(e.code,e.status):no('failed')}
    const h=new Headers({'content-type':'application/json','cache-control':'no-store'});h.append('set-cookie',await seal(env,IN,{...me,u:name},DAYS90));h.append('set-cookie',drop(TRY));return new Response(JSON.stringify({ok:true,name}),{headers:h})}
  return no('method',404)}
