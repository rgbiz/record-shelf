// How to hear an album: its Spotify ID, and for a Needle Drop the YouTube videos that make it up. Apple's free catalog is asked first for the songs,
// and Spotify only when the visitor wants its player. Spotify blocks sites that look albums up in bulk, so it's only ever asked about one album.
// YouTube YouTube allows 100 searches a day for the whole site,
// so every answer is saved and only new albums are ever searched for.
import {album,byId,plain} from '../../lib/spotify.js';
import {call} from '../../lib/discogs.js';
const DAY=864e5,SEARCHES=95;
const say=(d,s=200)=>new Response(JSON.stringify(d),{status:s,headers:{'content-type':'application/json','cache-control':'no-store','x-content-type-options':'nosniff'}});
const secs=x=>{const m=/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(x||'');return m?(+m[1]||0)*86400+(+m[2]||0)*3600+(+m[3]||0)*60+(+m[4]||0):0};
const yt=async(env,path,p)=>{const r=await fetch(`${env.YOUTUBE_API||'https://www.googleapis.com/youtube/v3'}/${path}?`+new URLSearchParams({...p,key:env.YOUTUBE_KEY}));if(!r.ok)throw Error('youtube '+r.status);return r.json()};
async function spend(db){const day=new Date().toISOString().slice(0,10);const r=await db.prepare('INSERT INTO used(day,n) VALUES(?,1) ON CONFLICT(day) DO UPDATE SET n=n+1 WHERE n<?').bind(day,SEARCHES).run();return r.meta.changes>0}
const JUNK=/\b(cover|covers|karaoke|reaction|review|tribute|lesson|tutorial|8 ?bit|slowed|nightcore|instrumental)\b/i;
// The videos behind some IDs, in order, with how long each runs. Ones that can't play on other sites stay in, marked off, so the track list is whole.
async function lookUp(env,ids){if(!ids.length)return[];const l=ids.slice(0,150),by=new Map();for(let i=0;i<l.length;i+=50)for(const v of(await yt(env,'videos',{part:'status,contentDetails,snippet',id:l.slice(i,i+50).join(',')})).items||[])by.set(v.id,v);
  return l.map(i=>by.get(i)).filter(v=>v&&v.status?.privacyStatus!=='private').map(v=>({id:v.id,s:secs(v.contentDetails.duration),t:v.snippet?.title||'',by:v.snippet?.channelTitle||'',...(!v.status?.embeddable||v.contentDetails?.contentRating?.ytRating)&&{off:1}}))}
const on=v=>v.filter(x=>!x.off),total=l=>l.reduce((n,v)=>n+v.s,0),tidy=v=>v.map(({by,...x})=>x),topic=x=>/ - topic$/i.test(x||'');
// YouTube hands a playlist over 50 songs at a time, so long albums take more than one ask.
const listOf=async(env,id)=>{const l=[];let more='';do{const d=await yt(env,'playlistItems',{part:'contentDetails',maxResults:'50',playlistId:id,...more&&{pageToken:more}});l.push(...(d.items||[]).map(i=>i.contentDetails?.videoId).filter(Boolean));more=d.nextPageToken}while(more&&l.length<150);return lookUp(env,l)};
// YouTube Music's own album playlists start with OLAK5uy_. After those, the artist's own channel, then anyone's, with lyric videos and live sets last.
const official=x=>/^OLAK5uy_/.test(x.id.playlistId)||/^album - /i.test(x.snippet.title);
const rank=x=>(official(x)?0:topic(x.snippet.channelTitle)?1:3)+(/lyric|live|remix|demo/i.test(x.snippet.title)?4:0);
// Fan lyric videos hide behind innocent playlist names, so a playlist full of them only wins if nothing better turns up.
const wordy=v=>v.filter(x=>/lyric/i.test(x.t)).length>v.length/2;
// Discogs lists videos for many albums. If they cover every song with the label's own audio, no search is needed. It often says it's busy, and then this just moves on.
async function fromDiscogs(env,artist,title){if(!env.DISCOGS_KEY)return null;try{const soon=p=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(Error('slow')),2500))]),get=async p=>(await soon(call(env,p))).json(),hit=(await get('/database/search?'+new URLSearchParams({type:'master',per_page:'1',artist,release_title:title}))).results?.[0];if(!hit?.id)return null;
  const m=await get('/masters/'+hit.id),list=(m.videos||[]).map(v=>/[?&]list=(OLAK5uy_[\w-]+)/.exec(v.uri)?.[1]).find(Boolean);if(list)return{list,v:tidy(await listOf(env,list))};
  const songs=(m.tracklist||[]).filter(t=>t.type_==='track').map(t=>plain(t.title)),v=(await lookUp(env,(m.videos||[]).map(v=>/[?&]v=([\w-]{11})/.exec(v.uri)?.[1]).filter(Boolean))).filter(x=>topic(x.by)),got=songs.map(t=>v.find(x=>plain(x.t)===t));return songs.length&&got.every(Boolean)?{v:tidy(got)}:null}catch(e){console.log('discogs videos: '+e.message);return null}}
// Right artist isn't enough, above all when an album is named after the band. At least half the album's songs have to be there.
export const right=(v,tracks)=>{const w=tracks.map(t=>plain(t.name)).filter(Boolean),h=v.map(x=>plain(x.t));return!w.length||w.filter(n=>h.some(x=>x===n||x.includes(n)||x.length>3&&n.includes(x))).length>=w.length/2};
async function hunt(env,db,artist,title,tracks){const A=plain(artist),T=plain(title),want=tracks.reduce((n,t)=>n+t.ms/1e3,0),near=s=>!want||s>want*.7&&s<want*1.6,has=(x,w)=>plain(x||'').includes(w),ok=x=>has(x.title,T)&&(has(x.title,A)||has(x.channelTitle,A))&&(!JUNK.test(x.title)||JUNK.test(title));
  const d=await fromDiscogs(env,artist,title);if(d?.v.length&&near(total(d.v))&&right(d.v,tracks))return d;
  // A single is one video, not a playlist.
  const single=tracks.length<=4&&tracks.some(t=>plain(t.name)===T),song=async()=>{const ms=tracks.find(t=>plain(t.name)===T)?.ms||tracks[0]?.ms||0;if(!await spend(db))return null;const ids=((await yt(env,'search',{part:'snippet',type:'video',videoEmbeddable:'true',maxResults:'10',q:`${artist} ${title}`})).items||[]).filter(x=>x.id?.videoId).map(x=>x.id.videoId),v=on(await lookUp(env,ids)).filter(x=>(plain(x.t)===T||plain(x.t).includes(T))&&(has(x.by,A)||has(x.t,A))&&!JUNK.test(x.t)&&(ms?Math.abs(x.s-ms/1e3)<25:x.s>90&&x.s<600)).sort((a,b)=>topic(b.by)-topic(a.by));return v.length?{v:tidy(v.slice(0,1))}:null};
  if(single)return await song()||{v:[]};
  const seen=new Set();let spare=null;for(const q of[`${artist} ${title} full album`,`Album - ${title} ${artist}`]){if(!await spend(db))return spare;
    const lists=((await yt(env,'search',{part:'snippet',type:'playlist',maxResults:'15',q})).items||[]).filter(x=>x.id?.playlistId&&!seen.has(x.id.playlistId)&&seen.add(x.id.playlistId)&&(ok(x.snippet)||official(x)&&has(x.snippet.title,T))).sort((a,b)=>rank(a)-rank(b)).slice(0,4);
    for(const l of lists){const v=await listOf(env,l.id.playlistId),mine=official(l)||topic(l.snippet.channelTitle);if(on(v).length<Math.max(1,v.length*.5)||!near(total(v))||!right(v,tracks)||official(l)&&!v.some(x=>has(x.by,A)))continue;const got={list:l.id.playlistId,v:tidy(v)};if(mine||v.every(x=>topic(x.by)))return got;if(!spare||wordy(spare.v)&&!wordy(v))spare=got}}
  if(!tracks.length&&!spare){const x=await song();if(x)return x}if(!await spend(db))return spare;
  // One video with the whole album on it. It beats a playlist a fan put together, as long as it runs about as long as the album does.
  const vids=((await yt(env,'search',{part:'snippet',type:'video',videoDuration:want&&want<1200?'medium':'long',videoEmbeddable:'true',maxResults:'8',q:`${artist} ${title} full album`})).items||[]).filter(x=>x.id?.videoId&&ok(x.snippet)&&(A!==T||want||/full album/i.test(x.snippet.title))).map(x=>x.id.videoId),whole=on(await lookUp(env,vids)).filter(v=>near(v.s)&&v.s>(want?want*.8:900));
  return whole.length?{full:1,v:tidy(whole.slice(0,1))}:spare||{v:[]}}
// Records the site itself lists still deserve a look on YouTube when Spotify doesn't carry them, or isn't answering.
const listed=async(env,q,artist,title)=>{for(const f of['must-haves','platinum','runs'])try{const G=await(await env.ASSETS.fetch(new URL(`/data/${f}.json`,q.url))).json();if(G.some(g=>(g.albums||[g]).some(a=>{const h=a.hear||a;return h.artist===artist&&h.title===title})))return true}catch{}return false};
// Apple's song list for one album, by the ID the visitor's browser found. Free, no key. Kept a week, like Spotify's answers.
async function onApple(env,id,artist){const db=env.DB,key='apple|'+id,now=Date.now();let had=null;try{had=await db?.prepare('SELECT vids,at FROM tubes WHERE album=?').bind(key).first()}catch{}
  if(had&&now-had.at<7*DAY)return JSON.parse(had.vids);let l=null;try{const r=await fetch(`${env.APPLE_API||'https://itunes.apple.com'}/lookup?`+new URLSearchParams({id,entity:'song',limit:'200',country:'US'}));if(r.ok)l=(await r.json()).results||[]}catch{}
  if(!l)return had?JSON.parse(had.vids):null;const c=l.find(x=>x.wrapperType==='collection'),A=plain(artist);
  // The ID comes from the browser, so it has to be this artist's album, not anything Apple sells.
  if(!c||!plain(c.artistName||'').includes(A)&&!A.includes(plain(c.artistName||'')))return null;
  const x={tracks:l.filter(t=>t.wrapperType==='track'&&t.kind==='song').sort((a,b)=>(a.discNumber-b.discNumber)||(a.trackNumber-b.trackNumber)).map(t=>({name:t.trackName,ms:t.trackTimeMillis||0}))};if(!x.tracks.length)return null;
  try{await db?.prepare('INSERT INTO tubes(album,vids,at) VALUES(?,?,?) ON CONFLICT(album) DO UPDATE SET vids=excluded.vids,at=excluded.at').bind(key,JSON.stringify(x),now).run()}catch{}return x}
// Spotify only answers so many questions, so each answer is kept for a week (a miss for a day, since a looser match may find it later). If it won't answer, last week's answer still does. With none, that's "busy", never "not there".
async function onSpotify(env,artist,title,id){const db=env.DB,key='spotify3|'+(id||plain(artist)+'|'+plain(title)),now=Date.now();let had=null;try{had=await db?.prepare('SELECT vids,at FROM tubes WHERE album=?').bind(key).first()}catch{}
  const old=had?JSON.parse(had.vids):null;if(had&&now-had.at<(old?7*DAY:DAY))return old;let x;try{x=id?await byId(env,id):await album(env,artist,title)}catch(e){if(old)return old;throw e}try{await db?.prepare('INSERT INTO tubes(album,vids,at) VALUES(?,?,?) ON CONFLICT(album) DO UPDATE SET vids=excluded.vids,at=excluded.at').bind(key,JSON.stringify(x),now).run()}catch{}return x}
export async function onRequestGet({request:q,env}){const u=new URL(q.url),artist=(u.searchParams.get('artist')||'').trim().slice(0,150),title=(u.searchParams.get('title')||'').trim().slice(0,150),from=q.headers.get('sec-fetch-site');if(!artist||!title)return say({error:'name'},400);if(from&&from!=='same-origin')return say({error:'origin'},403);
  const out={spotify:null,videos:[]},tube=u.searchParams.get('on')==='youtube',ap=/^\d{1,12}$/.test(u.searchParams.get('apple')||'')?u.searchParams.get('apple'):'';
  // A Needle Drop's YouTube lookups only need the song list, so Apple's is enough and Spotify isn't asked at all.
  // An album page asks for Apple's list (by an ID its browser found) only when Spotify had none, so on=songs skips Spotify and YouTube both.
  if(u.searchParams.get('on')==='songs'){const x=ap?await onApple(env,ap,artist):null;return say(x?{songs:x.tracks}:{songs:[]})}
  const apple=tube&&ap?await onApple(env,ap,artist):null;if(apple)out.songs=apple.tracks;
  if(env.SPOTIFY_SECRET&&!apple)try{out.spotify=await onSpotify(env,artist,title,/^[A-Za-z0-9]{22}$/.test(u.searchParams.get('id')||'')?u.searchParams.get('id'):'')}catch(e){console.error(e.message);out.busy=true}else if(!apple)out.nokey=true
  if(!tube||!env.YOUTUBE_KEY||!env.DB)return say(out);const key=plain(artist)+'|'+plain(title),now=Date.now();
  // Saved answers are {list,full,v}. The playlist is only ever searched for once: after a month its songs are read again by ID, as YouTube asks.
  try{const had=await env.DB.prepare('SELECT vids,at FROM tubes WHERE album=?').bind(key).first(),kept=had?JSON.parse(had.vids):null,old=Array.isArray(kept)?null:kept,give=x=>{out.videos=x.v;if(x.list)out.list=x.list;if(x.full&&x.v.length)out.full=true};
    const songs=apple?.tracks||out.spotify?.tracks||[],fine=old&&(!old.v.length||old.full||right(old.v,songs));
    if(fine&&now-had.at<(old.v.length?28:1)*DAY)give(old);else{let x=null;
      if(fine&&old.v.length){const v=tidy(old.list?await listOf(env,old.list):await lookUp(env,old.v.map(x=>x.id)));if(on(v).length>=old.v.length*.5)x={...old,v}}
      // Only real albums get searched for, so made-up names can't use up the day's searches.
      // With no song list to check against, a self-titled album can't be told from the band's others, so it waits.
      if(!x&&!(out.busy&&plain(artist)===plain(title))&&(songs.length||out.spotify||await listed(env,q,artist,title)))x=await hunt(env,env.DB,artist,title,songs);
      if(x){give(x);await env.DB.prepare('INSERT INTO tubes(album,vids,at) VALUES(?,?,?) ON CONFLICT(album) DO UPDATE SET vids=excluded.vids,at=excluded.at').bind(key,JSON.stringify(x),now).run()}else if(fine&&old.v.length)give(old);else if(out.busy)out.wait=true;else out.later=true}}catch(e){console.error(e.message);out.later=true}
  return say(out)}
