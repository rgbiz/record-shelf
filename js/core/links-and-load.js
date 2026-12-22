// Share links, loading your shelf and cueing a record.
// Sharing. The address bar always names the record you're looking at or playing, so copying that works as well as the Share button.
// Records on the site's own lists go by name. Others go by Apple's number when Apple has them, since that brings a cover (carried in the link, as Apple doesn't always answer our server), or else by Discogs's.
const LINKS=new Map(),COVERS=new Map(),tail=a=>a.id.startsWith('apple-')?'-a'+a.id.slice(6):LINKS.get(a.id)||(a.appleId?'-a'+a.appleId:a.rid?'-d'+a.rid:/^[A-Za-z0-9]{22}$/.test(a.spotify||'')?'-s'+a.spotify:''),linkOf=a=>location.origin+'/album/'+encodeURIComponent(a.listed?a.id:slug(a.artist+' '+a.title).slice(0,120)+tail(a));
function sign2(a){if(PARTY||hosting){if(location.hash)history.replaceState(null,'',location.pathname+location.search);return}if(location.protocol==='file:')return;const put=()=>{const u=a?API?linkOf(a).slice(location.origin.length)+location.search:'/'+location.search+'#'+a.id:'/'+location.search;if(!ONE&&u!==location.pathname+location.search+location.hash)history.replaceState(null,'',u);if(ONE){try{routeSoon()}catch{}return}document.title=a?`${a.title} by ${a.artist} | Going Gold Vinyl`:HOMET};put();
  if(a&&!a.listed&&!/^-a/.test(tail(a)))apple('search?entity=album&limit=15&term='+encodeURIComponent(a.artist+' '+a.title.replace(/\(.*?\)/g,''))).then(l=>{const r=l.find(r=>by(a,r.artistName)&&bare(r.collectionName)===bare(a.title));if(r){LINKS.set(a.id,'-a'+r.collectionId);COVERS.set(a.id,r.artworkUrl100);if((cur?all.get(cur):on)===a)put()}}).catch(()=>{})}
// The turntable's own Share sends the Now Playing link (/now-playing/<album>): its card shows a turntable, and it opens on the player
// with that record on. Every other share button sends the plain album link.
document.addEventListener('click',async e=>{const b=e.target.closest?.('[data-share]');if(!b)return;const a=b.dataset.share==='cur'?all.get(cur):b.dataset.share==='rv'?$('#recv')?._a:(on||rack);if(!a)return;const art=/^https:\/\/[\w-]+\.mzstatic\.com\/image\/thumb\/([\w\/.-]+)\/\d+x\d+\w*\.\w+$/.exec(COVERS.get(a.id)||a.cover||'')?.[1],c=!a.listed&&art?'c='+art:'',url=linkOf(a);
  if(b.dataset.share==='on'&&ONE&&!PARTY)return shareOut(npPath(url)+(c?'?'+c:''),{title:`Now playing: ${a.title} · ${a.artist}`,say:"Send what you're playing to a friend.",b});
  shareOut(url+(c?'?'+c:''),{title:`${a.title} by ${a.artist}`,say:'Send this record to a friend.',b})});
// An album's address as its Now Playing one.
const npPath=u=>u.replace('/album/','/now-playing/');
// Opened from a Now Playing link: the record goes on the platter and the player opens, but nothing plays until it's tapped.
// If something is already playing, that stays on, so there are never two.
function npOpen(a){if(box.open)box.close();if(on||!a)return oneView('now');rack=a;keepOn(a);aura(a);paint(a.bg,a.ink);$('#rec').innerHTML=disc(a.pressing,lab(a),a.id,'',inked(a));$('#rec').classList.add('in');face(a);$('#ready').hidden=true;
  oneView('now');oneInfo();preCue(a);oneMini()}
// A record that's on the platter but not playing already has Spotify's slim player under it. Pressing play there plays that record.
let PRE=null;
function unpre(){const p=PRE;if(!p)return;PRE=null;p.dead=true;p.m?.kill()}
function preCue(a){if(PRE?.a===a)return;unpre();if(on||!ONE||inParty()||!API||spinM()==='vinyl')return;const p=PRE={a};
  p.m=onEmbed(a,x=>{p.x=x},d=>{if(p.dead)return;if(!p.run){if(d.isPaused||!(d.position>0))return;adopt(p)}if(p.run===run)heard(d)},()=>{})}
// Playing started in the player that was already there: the record is now on, without swapping players.
function adopt(p){const a=p.a,me=p.run=++run;PRE=null;spinSet('spotify');modeUI();uncue();short();quiet();fyLike(a,'spin');ducked=false;music={x:p.x,kill(){p.dead=true;p.m.kill()}};
  on=a;rack=null;keepOn(a);sign2(a);spun=0;last=0;along=null;hop=0;at0=OUT;paint(a.bg,a.ink);$('#ny').hidden=youOwn(a);aura(a);face(a);oneInfo();$('#ctl').hidden=false;document.body.classList.add('has');appUI();
  if(!playing){deck.classList.add('on');spin(1,900);setTimeout(()=>{if(me===run&&playing)deck.classList.add('down')},600)}}
async function load(a,as){if(inParty())return;if(a&&navigator.userActivation?.isActive)fyLike(a,'spin');just=as||null;if(said&&said===partyBye){said='';partyBye='';spUI()}
  // Once a session, before the first record: which player is it going to be?
  if(asking()){pend=a;box.open&&box.close();drawer.open&&drawer.close();if(on)await away();pend=a;
    // The record you picked goes on the platter while the question is up, so a restored one never looks stuck there.
    if(ONE){rack=a;keepOn(a);aura(a);$('#rec').innerHTML=disc(a.pressing,lab(a),a.id,'',inked(a));$('#rec').classList.add('in');face(a);$('#ready').hidden=true;oneInfo();oneMini()}welcome();return lsnSheet(1)}
  // The player that's already there can simply start.
  if(PRE?.a===a&&PRE.x&&spinM()==='spotify'){const p=PRE;p.x.togglePlay();setTimeout(()=>{if(PRE===p&&!on)cue()},6000);return}
  const me=++run;uncue();short();$('#k').hidden=false;ducked=false;quiet();platter.src=HUSH;platter.play().catch(()=>{});music?.kill();music=null;box.open&&box.close();drawer.open&&drawer.close();scrollTo({top:0,behavior:'smooth'});
  const was0=on||rack,had=was0!==a&&was0;rack=null;if(playing){playing=false;lift()}deck.classList.remove('on','down');arm(REST);if(had)spin(0,600);const R=$('#rec');
  // With sound effects off, the music doesn't wait for the record swap or the needle drop. Both still animate alongside it.
  const fast=!sndOn;if(had){aura();R.classList.remove('in');if(!fast){await wait(650);if(me!==run)return}}
  on=a;keepOn(a);sign2(a);spun=0;last=0;along=null;hop=0;at0=OUT;paint(a.bg,a.ink);const put=()=>{R.innerHTML=disc(a.pressing,lab(a),a.id,'',inked(a));R.offsetWidth;R.classList.add('in')};if(had&&fast)setTimeout(()=>{if(me===run)put()},650);else put();$('#ny').hidden=youOwn(a);aura(a);face(a);if(ONE)oneInfo();$('#ctl').hidden=false;$('#k').textContent='Putting it on';document.body.classList.add('has');
  let player=null,dropped=fast,none=false;const start=()=>{if(dropped&&player&&me===run)player.play()};
  sourceUI();appUI();if(clips&&!a.spotify)facts(a).then(()=>on===a&&appUI()).catch(()=>{});if(clips&&spinM()!=='vinyl'&&!met().phone){met('phone');short('phone')}music=stereo(a,(x,took)=>{if(me!==run)return;player=music.x=x;if(!took)start()},d=>me===run&&heard(d),()=>{none=true});
  // The needle drop. Once the music is already going, the turntable follows it instead.
  const show=async()=>{await wait(800);if(me!==run)return;if(!playing){deck.classList.add('on');spin(1,900)}await wait(350);if(me!==run)return;if(!playing)arm(OUT);await wait(1200);if(me!==run||playing)return;deck.classList.add('down');needle(2.6);$('#k').textContent='Needle down'};
  if(fast)show();else{await show();if(me!==run)return;await wait(2700);if(me!==run)return;dropped=true;start()}
  // Some browsers, iPhones above all, won't let a page start the music. Then it has to be plain that the play button is theirs to press.
  for(let t=0,up=0;t<60&&me===run&&!playing&&!spun;t++){await wait(500);if(me!==run||playing||spun)return;if(none){if(t<9)continue;stop();$('#k').textContent='On the turntable';return}if(player&&++up>=(ios?2:7))return cue()}}
// Points at the player from just above it, never on top of it.
let oneAuto=0;function uncue(){$('#cue')?.remove()}
function cue(){uncue();if(ONE&&document.body.dataset.view!=='now'&&!document.body.classList.contains('rvon')&&matchMedia('(max-width:860px)').matches){oneView('now');oneAuto=1}const at=$('#tube')?$('.face'):$('#dock'),c=document.createElement('p');c.id='cue';c.setAttribute('role','status');c.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.500v15l12.500-7.500z"/></svg><span>${matchMedia('(pointer:coarse)').matches?'Tap':'Press'} play below to start the music</span><i aria-hidden="true">↓</i>`;at.before(c);$('#k').textContent='Ready to play';if(!box.open&&!drawer.open){const b=c.getBoundingClientRect();if(b.bottom+200>innerHeight||b.top<0)c.scrollIntoView({block:'center',behavior:still?'auto':'smooth'})}}
async function away(){if(PARTY)return;unpre();if(on&&spSent.now)spinPost('off',on,spinM());spSent={};just=null;uncue();if(!box.open)sign2(null);const me=++run,was=playing;playing=false;ducked=false;music?.kill();music=null;on=null;keepOn(null);rack=null;$('#ready').hidden=true;sourceUI();if(was||deck.classList.contains('down')){stop();$('#k').textContent='Putting it away';await wait(1900);if(me!==run)return}document.body.classList.remove('has');deck.classList.remove('on','down');spin(0,300);arm(REST);$('#rec').classList.remove('in');aura();short();$('#dock').textContent='';$('#ctl').hidden=true;$('#ny').hidden=true;$('#cv').textContent='';$('#t').innerHTML='<span>Own the legends.</span> <span>Go gold.</span>';$('#w').textContent='';paint('#e8391f','#ffffff');label()}
$('#off').onclick=away;
