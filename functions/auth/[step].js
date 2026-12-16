// Sign in with Discogs (OAuth 1.0a). The login ends up in one encrypted cookie that scripts can't read. No accounts database.
import {ready,seal,open,drop,IN,TRY,DAYS90,oauth,call,no,say} from '../../lib/discogs.js';
const back=x=>typeof x==='string'&&/^\/(?![\/\\])[^\s\\]{0,200}$/.test(x)?x:'/';
const go=(to,cookies=[])=>{const h=new Headers({location:to,'cache-control':'no-store','referrer-policy':'no-referrer'});for(const c of cookies)h.append('set-cookie',c);return new Response(null,{status:302,headers:h})};
const home=(q,to,why)=>{const u=new URL(back(to),q.url);if(why)u.searchParams.set('login',why);return u.href};
export async function onRequest({request:q,env,params}){const u=new URL(q.url),step=params.step;
  if(step==='out'){if(q.method!=='POST'||q.headers.get('origin')!==u.origin)return no('origin',403);return say({ok:true},200,{'set-cookie':drop(IN)})}
  if(q.method!=='GET')return no('method',405);if(!ready(env))return go(home(q,'/','off'));
  if(step==='start'){const to=back(u.searchParams.get('back'));try{const d=new URLSearchParams(await(await call(env,'/oauth/request_token',{auth:oauth(env,{oauth_callback:u.origin+'/auth/callback'}),form:true})).text()),t=d.get('oauth_token'),s=d.get('oauth_token_secret');if(!t||!s)throw 0;return go('https://www.discogs.com/oauth/authorize?oauth_token='+encodeURIComponent(t),[await seal(env,TRY,{t,s,to},600)])}catch{return go(home(q,to,'failed'))}}
  if(step==='callback'){const t=await open(env,q,TRY);if(!t)return go(home(q,'/','expired'),[drop(TRY)]);if(u.searchParams.has('denied'))return go(home(q,t.to,'no'),[drop(TRY)]);if(u.searchParams.get('oauth_token')!==t.t||!u.searchParams.get('oauth_verifier'))return go(home(q,t.to,'failed'),[drop(TRY)]);
    try{const d=new URLSearchParams(await(await call(env,'/oauth/access_token',{method:'POST',auth:oauth(env,{oauth_token:t.t,oauth_verifier:u.searchParams.get('oauth_verifier')},t.s),form:true})).text()),me={t:d.get('oauth_token'),s:d.get('oauth_token_secret')};if(!me.t||!me.s)throw 0;me.u=(await(await call(env,'/oauth/identity',{me})).json()).username;if(!me.u)throw 0;return go(home(q,t.to),[await seal(env,IN,me,DAYS90),drop(TRY)])}catch{return go(home(q,t.to,'failed'),[drop(TRY)])}}
  return no('method',404)}
