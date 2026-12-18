// The Spotify embed and volume ducking.
const platter=new Audio();let ducked=false,alt=null,heard2=false;
// A preview lifts the needle and puts it back afterwards, so browsing never ends the record that's on.
const duck=()=>{if(playing&&!ducked){ducked=true;return music?.x?.pause()}},unduck=()=>{if(ducked){ducked=false;music?.x?.resume()}};
const quiet=()=>{heard2=false;alt?.kill();alt=null;unduck()};
window.onSpotifyIframeApiReady=x=>{if(location.protocol!=='file:')api=x};
// One Spotify player at a time: a tall one with the songs in the sleeve, a slim one under the turntable.
function embed(host,a,h,ready,upd){host.innerHTML='';if(api){const el=document.createElement('div');host.append(el);let c=null,dead=false;api.createController(el,{uri:uri(a),width:'100%',height:h},x=>{if(dead)return x.destroy();c=x;x.addListener('playback_update',e=>upd?.(e.data));x.addListener('ready',()=>ready?.(x))});return{kill(){dead=true;c?.destroy();host.innerHTML=''}}}
  host.innerHTML=`<iframe title="Spotify player" width="100%" height="${h}" frameborder="0" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" src="https://open.spotify.com/embed/${esc(path(a))}"></iframe>`;return{kill(){host.innerHTML=''}}}
