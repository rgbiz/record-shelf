// Your Digital library: albums from Spotify playlists you pasted, the playlist links themselves, records you saved to Digital, and the genres you picked for the Legends mix.
// Kept under your Discogs name so it follows you to any device. Friends see it on your profile unless you make it private. It's only album names and covers Spotify shows anyone, never Discogs data.
// Signed-out visitors keep theirs in the browser, and it joins the account the first time they sign in.
import {open,IN,ready,say,no} from '../../lib/discogs.js';
const MAX=900_000,t=(x,n)=>typeof x==='string'?x.slice(0,n):'',img=x=>/^https:\/\/[\w.-]+\.(scdn\.co|spotifycdn\.com|mzstatic\.com|discogs\.com)\/[^\s"'()<>\\]{1,400}$/.test(x||'')?x:'',sid=x=>/^[A-Za-z0-9]{22}$/.test(x||'')?x:'';
const alb=l=>(Array.isArray(l)?l:[]).slice(0,2000).filter(a=>a&&typeof a==='object'&&t(a.id,120)).map(a=>({id:t(a.id,120),artist:t(a.artist,200),title:t(a.title,200),year:+a.year||null,spotify:sid(a.spotify),cover:img(a.cover),...Array.isArray(a.genres)&&{genres:a.genres.slice(0,8).map(g=>t(g,40))},...Array.isArray(a.pls)&&{pls:a.pls.slice(0,20).filter(sid)}}));
const lnk=l=>(Array.isArray(l)?l:[]).slice(0,60).filter(x=>x&&sid(x.id)).map(x=>({id:x.id,name:t(x.name,120),n:+x.n||0}));
export async function onRequest({request:q,env}){const db=env.DB,u=new URL(q.url);if(!db||!ready(env))return no('off',503);
  if(q.headers.get('origin')!==u.origin&&q.headers.get('sec-fetch-site')!=='same-origin')return no('origin',403);
  const me=(await open(env,q,IN))?.u?.toLowerCase();if(!me)return no('login',401);
  if(q.method==='GET'){const r=await db.prepare('SELECT data FROM digital WHERE name=?').bind(me).first();return say(r?JSON.parse(r.data):{albums:null})}
  if(q.method==='PUT'){const x=await q.text();if(x.length>MAX*2)return no('big',413);let b;try{b=JSON.parse(x)}catch{return no('json')}
    const data=JSON.stringify({albums:alb(b?.albums),crates:alb(b?.crates),links:lnk(b?.links),genres:(Array.isArray(b?.genres)?b.genres:[]).slice(0,40).map(g=>t(g,40)).filter(g=>/^[\w-]+$/.test(g))});if(data.length>MAX)return no('big',413);
    await db.prepare('INSERT INTO digital(name,data,at) VALUES(?,?,?) ON CONFLICT(name) DO UPDATE SET data=excluded.data,at=excluded.at').bind(me,data,Date.now()).run();return say({ok:true})}
  if(q.method==='DELETE'){await db.prepare('DELETE FROM digital WHERE name=?').bind(me).run();return say({ok:true})}
  return no('method',405)}
