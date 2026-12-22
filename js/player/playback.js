// Playing a record on vinyl, Spotify or YouTube.
// ---------- Playing on this page: YouTube or Spotify's own player. No login of ours, so it works for everyone. ----------
const known2=new Map();let ytReady=null;
// Apple's ID for an album, found in the visitor's browser for free. A Needle Drop's YouTube lookups check songs against Apple's list, so they never need Spotify.
const appleOf=a=>{const h=a.hear||a;if(a.appleId)return Promise.resolve(a.appleId);return apple('search?entity=album&limit=15&term='+encodeURIComponent(h.artist+' '+h.title.replace(/\(.*?\)/g,''))).then(l=>a.appleId=l.find(r=>by(h,r.artistName)&&titled(h,r.collectionName))?.collectionId||'').catch(()=>'')};
// Asks the site once per album: its Spotify ID when someone wants to play it, and at a Needle Drop the YouTube videos that make it up.
function facts(a,tube){const k=a.id+(tube?'|yt':'');if(!API)return Promise.resolve({videos:[]});if(!known2.has(k))known2.set(k,(tube?appleOf(a):Promise.resolve('')).then(ap=>fetch('/api/listen?'+new URLSearchParams({...a.hear||{artist:a.artist,title:a.title},.../^[A-Za-z0-9]{22}$/.test(a.spotify||'')&&{id:a.spotify},...tube&&{on:'youtube'},...ap&&{apple:ap}}))).then(r=>{if(!r.ok)throw 0;return r.json()}).catch(()=>{known2.delete(k);return{videos:[],busy:true}}));return known2.get(k).then(d=>{if(d.busy)known2.delete(k);if(!a.spotify&&d.spotify?.id){a.spotify=d.spotify.id;a.cover||=d.spotify.cover}return d})}
const tubeApi=()=>ytReady??=new Promise((ok,no)=>{if(window.YT?.Player)return ok();window.onYouTubeIframeAPIReady=ok;const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';s.onerror=()=>{ytReady=null;no()};document.head.append(s)});
// One mode, one player, with that service's own controls and none of ours. Spotify mode is Spotify's own embed, left exactly as Spotify ships it. YouTube mode is YouTube's.
const stereo=(a,ready,upd,none)=>(unpre(),spinM()==='vinyl'?onVinyl:mode()==='youtube'?onTube:onEmbed)(a,ready,upd,none);
// Turntable mode: your own record makes the music, so nothing plays here. The record spins and the needle follows the album's running time.
function onVinyl(a,ready,upd){const dock=$('#dock');let dead=false,p=false,t=0,at=0,len=0,g=null,tk=0,drawn='';const f0=along||0;
  const draw=()=>{if(dead)return;const s=g&&g.find(x=>t<x.from+x.len)||g?.[g.length-1],k=p+'|'+(s?.id||'');if(k===drawn)return;drawn=k;
    dock.innerHTML=`<div class="vin"><p><b>${VINI} Playing on your turntable</b><span>${s?`Song ${g.indexOf(s)+1}: ${esc(s.raw||s.name)}`:'Nothing plays here. Your record makes the music.'}</span></p><button class="btn o" data-vt>${p?'Lift the needle':'Drop the needle'}</button></div>`;dock.querySelector('[data-vt]').onclick=()=>x.togglePlay()};
  const tell=()=>{if(dead)return;upd({isPaused:!p,position:t,duration:len||24e5,frac:len?Math.min(1,t/len):null});draw()};
  const tick=()=>{const n=Date.now();if(p){t+=n-at;at=n;if(len&&t>=len){t=len;p=false;clearInterval(tk)}}tell()};
  const x={play(){if(dead||p)return;if(len&&t>=len)t=0;p=true;at=Date.now();clearInterval(tk);tk=setInterval(tick,1000);tell()},pause(){if(!p)return;tick();p=false;clearInterval(tk);tell()},resume(){x.play()},togglePlay(){p?x.pause():x.play()}};
  songs(a).then(l=>{if(dead||!l.length)return;g=lay(l);len=g.total;if(!t&&f0)t=f0*len;drawn='';draw()}).catch(()=>{});
  draw();setTimeout(()=>{if(!dead)ready(x)});return{kill(){dead=true;clearInterval(tk);dock.textContent=''}}}
// Switching mode with a record on: the same record carries on in the other one, playing if it was playing.
function respin(){const a=on,me=run,was=playing;if(!a)return;uncue();music?.kill();music=null;spSent={};playing=false;
  music=stereo(a,x=>{if(me!==run)return;music.x=x;if(was)x.play()},d=>me===run&&heard(d),()=>{});
  if(!was){deck.classList.remove('down');label()}else if(spinM()==='spotify')setTimeout(()=>{if(me===run&&!playing){stop();cue()}},6000);if(ONE)oneMini()}
function onEmbed(a,ready,upd,none){const dock=$('#dock');let dead=false,b=null;dock.textContent='Finding it on Spotify';
  // Spotify doesn't say "this is a preview", but a preview's length doesn't match any song on the album. Speak up once the first one ends.
  let real=[],clip='',at=0,told=false;const isClip=d=>d.duration>0&&d.duration<=30700&&(real.length?!real.some(x=>Math.abs(x-d.duration)<1500):d.duration>=28500);
  const hear=d=>{if(dead)return;const t=d.position||0,u=d.playingURI||'x';if(clip&&!told&&(u!==clip||t<at-1500||d.isPaused&&(!t||t>=d.duration-900))){told=true;short('clip')}if(!d.isPaused&&t>0)clip=isClip(d)?u:'';at=t;upd({...d,frac:spot(a,d)})};
  facts(a).then(d=>{if(dead)return;if(!a.spotify){dock.textContent='';short(d.nokey?'nokey':d.busy?'busy':'spotify');return none()}real=(d.spotify?.tracks||[]).map(x=>x.ms);b=embed(dock,a,ONE&&!inParty()?80:352,x=>!dead&&ready(x),hear)});
  return{kill(){dead=true;b?.kill();dock.textContent=''}}}
const clock=s=>`${Math.floor(s/60)}:${String(Math.round(s)%60).padStart(2,'0')}`;
function onTube(a,ready,upd,none){const dock=$('#dock');let dead=false,tube=null,tick=0;dock.textContent='Finding it on YouTube';const film=on=>{document.querySelector('.face').classList.toggle('film',on);if(!on)$('#cv').innerHTML=cover(a,'wrap')};
  const drop=()=>{clearInterval(tick);try{tube?.destroy()}catch{}if(tube)film(false);tube=null},no=why=>{if(dead)return;drop();dock.textContent='';short(why);none()};
  (async()=>{const d={...await facts(a,true)};if(!d.videos?.length&&!dead){d.videos=await ownTapes(a);d.own=d.videos.length>0}const all=d.videos||[],v=all.filter(x=>!x.off);if(dead)return;if(!v.length)return no(d.wait?'wait':d.later?'later':'youtube');try{await tubeApi()}catch{return no('youtube')}if(dead)return;film(true);$('#cv').innerHTML='<div id="tube"></div>';const total=v.reduce((n,x)=>n+x.s,0);let ran=false;
    const i=()=>Math.max(0,tube.getPlaylistIndex?.()??0),where=()=>(v.slice(0,i()).reduce((n,x)=>n+x.s,0)+(tube.getCurrentTime?.()||0))/(total||1);
    // The album's songs, straight from its playlist. Ones the label won't let other sites play are greyed out and skipped.
    const list=()=>{const y=dock.querySelector('.tracks')?.scrollTop||0,now=v[i()];dock.innerHTML=d.full?'<p class="fine">This one is a single full-album video, so there are no separate tracks.</p>':`<ol class="tracks tl">${all.map((x,j)=>`<li><button data-v="${j}" ${x.off?'disabled':''} aria-current="${ran&&x===now}"><span>${j+1}. ${esc(x.t)}</span><small>${x.off?'Not available here':clock(x.s)}</small></button></li>`).join('')}</ol>${d.own?`<p class="fine" style="margin-top:8px">Videos people added to this record's <a href="https://www.discogs.com/release/${+a.rid}" target="_blank" rel="noopener">Discogs page</a>.</p>`:''}${d.list?`<p class="fine" style="margin-top:8px"><a href="https://www.youtube.com/playlist?list=${encodeURIComponent(d.list)}" target="_blank" rel="noopener">Album playlist on YouTube ↗</a></p>`:''}`;const o=dock.querySelector('.tracks');if(o)o.scrollTop=y};let shown=-1;const mark=()=>{if(shown!==i()||!ran){ran=true;shown=i();list()}};
    tube=new YT.Player('tube',{width:'100%',height:'100%',videoId:v[0].id,playerVars:{playsinline:1,rel:0,playlist:v.map(x=>x.id).join(',')},events:{onReady(){if(!dead)ready({play(){tube.playVideo()},pause(){tube.pauseVideo()},resume(){tube.playVideo()}})},
      onStateChange(e){if(dead||!tube)return;if(e.data===1){mark();upd({isPaused:false,duration:1,frac:where()})}else if(e.data===2||e.data===0&&i()>=v.length-1)upd({isPaused:true,duration:1,frac:where()})},
      onError(){if(dead||!tube)return;const x=v[i()];if(x)x.off=1;if(v.every(x=>x.off))return no('youtube');list();const k=v.findIndex((x,n)=>n>i()&&!x.off);if(k>0)tube.playVideoAt(k);else upd({isPaused:true,duration:1,frac:where()})}}});
    list();dock.onclick=e=>{const b=e.target.closest('[data-v]');if(b)tube?.playVideoAt(v.indexOf(all[+b.dataset.v]))};
    tick=setInterval(()=>{if(!dead&&tube?.getPlayerState?.()===1){mark();upd({isPaused:false,duration:1,frac:where()})}},1000);$('#tube').title='YouTube player'})();
  return{kill(){dead=true;drop();dock.onclick=null;dock.textContent=''}}}
