// Friends: profiles, one-way follows, private profiles. Runs on plain Node, with the stand-in database.
import{TMP}from'./where.mjs';import fs from'node:fs';const R=new URL('../',import.meta.url).pathname;
fs.mkdirSync(TMP+'lib',{recursive:true});fs.copyFileSync(R+'lib/discogs.js',TMP+'lib/discogs.js');fs.mkdirSync(TMP+'f/a/b',{recursive:true});fs.copyFileSync(R+'functions/api/friends/[[path]].js',TMP+'f/a/b/fr.mjs');fs.writeFileSync(TMP+'lib/package.json','{"type":"module"}');
const {onRequest,avatar,cleanHauls}=await import(TMP+'f/a/b/fr.mjs'),{seal}=await import(TMP+'lib/discogs.js'),{d1}=await import('./api.mjs');
const env={DB:d1(),DISCOGS_KEY:'k',DISCOGS_SECRET:'s',COOKIE_KEY:'test-key'},O='https://x.test';let bad=0;const ck=(k,v,x='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',k,v?'':JSON.stringify(x))};
const who=async n=>(await seal(env,'__Host-gg',{u:n,t:'t',s:'s'},600)).split(';')[0];
const c=async(m,p,b,as,origin=O)=>{const r=await onRequest({request:new Request(O+'/api/friends/'+p,{method:m,headers:{...m!=='GET'&&{origin},...as&&{cookie:await who(as)}},...b!==undefined&&{body:JSON.stringify(b)}}),env});return{s:r.status,...await r.json()}};
ck('signed out can\'t follow',(await c('POST','follow/sam')).s===401);
ck('other sites refused',(await c('POST','follow/sam',undefined,'Rob','https://evil.test')).s===403);
ck('bad names refused',(await c('POST','follow/..%2Fx',undefined,'Rob')).s===400);
ck('can\'t follow yourself',(await c('POST','follow/rob',undefined,'Rob')).s===400);
ck('follow',(await c('POST','follow/Sam',undefined,'Rob')).ok);ck('follow twice is fine',(await c('POST','follow/sam',undefined,'Rob')).ok);
await c('PUT','me',{avatar:'https://i.discogs.com/a.jpg',hauls:[{id:'h1',at:5,src:'unbox',ps:[{id:'x',artist:'A',title:'B',year:1970,cover:'https://evil.test/x.png',k:'want'},{id:'y',artist:'C',title:'D',cover:'https://is1-ssl.mzstatic.com/a.jpg'}]},{id:'empty',ps:[]}],private:false},'Sam');
let m=await c('GET','me',undefined,'Rob');ck('following list has their picture',m.following.length===1&&m.following[0].name==='sam'&&m.following[0].avatar==='https://i.discogs.com/a.jpg',m);
let p=await c('GET','u/sam');ck('anyone can see a public profile',p.s===200&&p.hauls.length===1&&p.followers===1&&!p.following,p);
ck('only safe covers are kept',p.hauls[0].ps[0].cover===''&&p.hauls[0].ps[1].cover.startsWith('https://is1')&&p.hauls[0].ps[0].k==='want'&&p.hauls[0].ps[1].k==='have',p.hauls);
ck('you see that you follow them',(await c('GET','u/sam',undefined,'Rob')).following===true);
ck('only Discogs or Gravatar pictures',avatar('https://secure.gravatar.com/avatar/1')&&avatar('https://i.discogs.com/x/y.jpg')&&!avatar('https://evil.test/a.jpg')&&!avatar('javascript:alert(1)')&&!avatar('https://i.discogs.com.evil.test/a'));
{const r=n=>Array.from({length:n},(_,i)=>({id:'r'+i})),h=cleanHauls([{ps:[{id:'a'}],cert:['4AD','Blue Note'],cs:[r(3),r(5)]}])[0];ck('a certification needs its five records',h.cert.join()==='Blue Note'&&h.cs.length===1&&h.cs[0].length===5)}
ck('hauls are capped',cleanHauls(Array(50).fill({ps:[{id:'a'}]})).length===30&&cleanHauls('x').length===0);
await c('PUT','me',{private:true},'Sam');p=await c('GET','u/sam',undefined,'Rob');ck('a private profile shows only a name and picture',p.private===true&&!p.hauls&&!p.digital&&p.followers===undefined&&p.avatar,p);
ck('you still see that you follow a private profile',p.following===true&&(await c('GET','u/sam')).following===false);
p=await c('GET','u/sam',undefined,'Sam');ck('you always see your own',p.self&&p.hauls.length===1,p);
ck('a picture change keeps private and hauls',(await c('PUT','me',{avatar:'https://i.discogs.com/b.jpg'},'Sam')).ok&&(await c('GET','u/sam',undefined,'Sam')).private&&(await c('GET','u/sam',undefined,'Sam')).hauls.length===1);
ck('someone who never came by still has a profile',(await c('GET','u/newbie')).s===200);
ck('unfollow',(await c('DELETE','follow/sam',undefined,'Rob')).ok&&(await c('GET','me',undefined,'Rob')).following.length===0);
ck('pages on other sites can\'t read profiles',(await onRequest({request:new Request(O+'/api/friends/u/sam',{headers:{'sec-fetch-site':'cross-site'}}),env})).status===403);
process.exit(bad?1:0);
