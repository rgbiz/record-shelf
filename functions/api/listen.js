// How to hear an album: its Spotify ID, and the YouTube videos that make it up. YouTube allows 100 searches a day for the whole site,
// so every answer is saved and only new albums are ever searched for.
import {album,plain} from '../../lib/spotify.js';
const DAY=864e5,SEARCHES=95;
const say=(d,s=200)=>new Response(JSON.stringify(d),{status:s,headers:{'content-type':'application/json','cache-control':'no-store','x-content-type-options':'nosniff'}});
const secs=x=>{const m=/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(x||'');return m?(+m[1]||0)*86400+(+m[2]||0)*3600+(+m[3]||0)*60+(+m[4]||0):0};
const yt=async(env,path,p)=>{const r=await fetch(`${env.YOUTUBE_API||'https://www.googleapis.com/youtube/v3'}/${path}?`+new URLSearchParams({...p,key:env.YOUTUBE_KEY}));if(!r.ok)throw Error('youtube '+r.status);return r.json()};
async function spend(db){const day=new Date().toISOString().slice(0,10);const r=await db.prepare('INSERT INTO used(day,n) VALUES(?,1) ON CONFLICT(day) DO UPDATE SET n=n+1 WHERE n<?').bind(day,SEARCHES).run();return r.meta.changes>0}
const JUNK=/\b(cover|covers|karaoke|reaction|review|tribute|lesson|tutorial|8 ?bit|slowed|nightcore|instrumental)\b/i;
// Which videos can actually be played here, in order, with how long each one runs.
async function playable(env,ids){if(!ids.length)return[];const d=await yt(env,'videos',{part:'status,contentDetails,snippet',id:ids.slice(0,50).join(',')}),by=new Map((d.items||[]).map(v=>[v.id,v]));return ids.map(i=>by.get(i)).filter(v=>v&&v.status?.embeddable&&v.status?.privacyStatus!=='private'&&!v.contentDetails?.contentRating?.ytRating).map(v=>({id:v.id,s:secs(v.contentDetails.duration),t:v.snippet?.title||''}))}
const total=l=>l.reduce((n,v)=>n+v.s,0);
// The artist's own audio first, lyric videos and live sets last.
const rank=x=>(/ - topic$/i.test(x.channelTitle)||/^album\b/i.test(x.title)?0:2)+(/lyric|live|remix|demo/i.test(x.title)?3:0);
// Fan lyric videos hide behind innocent playlist names, so a playlist full of them only wins if nothing better turns up.
const wordy=v=>v.filter(x=>/lyric/i.test(x.t)).length>v.length/2;
async function hunt(env,db,artist,title,tracks){const A=plain(artist),T=plain(title),want=tracks.reduce((n,t)=>n+t.ms/1e3,0),q=`${artist} ${title} full album`,near=s=>!want||s>want*.7&&s<want*1.6,ok=x=>plain(x.title).includes(T)&&(plain(x.title).includes(A)||plain(x.channelTitle).includes(A))&&(!JUNK.test(x.title)||JUNK.test(title));
  let spare=null;if(!await spend(db))return null;const lists=((await yt(env,'search',{part:'snippet',type:'playlist',maxResults:'10',q})).items||[]).filter(x=>x.id?.playlistId&&ok(x.snippet)).sort((a,b)=>rank(a.snippet)-rank(b.snippet)).slice(0,4);
  for(const l of lists){const ids=((await yt(env,'playlistItems',{part:'contentDetails',maxResults:'50',playlistId:l.id.playlistId})).items||[]).map(i=>i.contentDetails?.videoId).filter(Boolean),v=await playable(env,ids);if(v.length&&v.length>=ids.length*.7&&near(total(v))){if(!wordy(v))return v;spare??=v}}if(spare)return spare;
  if(!await spend(db))return null;const vids=((await yt(env,'search',{part:'snippet',type:'video',videoDuration:'long',videoEmbeddable:'true',maxResults:'8',q})).items||[]).filter(x=>x.id?.videoId&&ok(x.snippet)).map(x=>x.id.videoId);return(await playable(env,vids)).filter(v=>near(v.s)&&v.s>900).slice(0,1)}
export async function onRequestGet({request:q,env}){const u=new URL(q.url),artist=(u.searchParams.get('artist')||'').trim().slice(0,150),title=(u.searchParams.get('title')||'').trim().slice(0,150),from=q.headers.get('sec-fetch-site');if(!artist||!title)return say({error:'name'},400);if(from&&from!=='same-origin')return say({error:'origin'},403);
  const out={spotify:null,videos:[]};if(env.SPOTIFY_SECRET)try{out.spotify=await album(env,artist,title)}catch(e){console.error(e.message)}
  if(u.searchParams.get('on')!=='youtube'||!env.YOUTUBE_KEY||!env.DB)return say(out);const key=plain(artist)+'|'+plain(title),now=Date.now();
  try{const had=await env.DB.prepare('SELECT vids,at FROM tubes WHERE album=?').bind(key).first(),old=had?JSON.parse(had.vids):null;if(had&&now-had.at<(old.length?28:7)*DAY)out.videos=old;else{
      let v=null;if(old?.length){const p=await playable(env,old.map(x=>x.id));if(p.length>=old.length*.7)v=p}
      // Only real albums get searched for, so made-up names can't use up the day's searches.
      if(!v&&out.spotify)v=await hunt(env,env.DB,artist,title,out.spotify?.tracks||[]);
      if(v){out.videos=v;await env.DB.prepare('INSERT INTO tubes(album,vids,at) VALUES(?,?,?) ON CONFLICT(album) DO UPDATE SET vids=excluded.vids,at=excluded.at').bind(key,JSON.stringify(v),now).run()}else if(old?.length)out.videos=old;else out.later=true}}catch(e){console.error(e.message);out.later=true}
  return say(out)}
