// Turntable or Spotify, Spinning now posts, welcome and account menu.
// Discogs is who you are here. Spotify is how you listen to your own records: its own player on a computer, a preview or the Spotify app on a phone.
// Listening is there to help the collecting, so there's one way to do it. YouTube only plays at a Needle Drop, when Spotify can't.
const LISTEN='going-gold.listen',WELCOME='going-gold.welcome',UA=navigator.userAgent,FROM={spotify:'Spotify',youtube:'YouTube'},OTHER={spotify:'youtube',youtube:'spotify'};
// Spotify's web player only gives previews on phones and in Safari, so those get a small link to the Spotify app for the whole album.
const clips=/Android|iPhone|iPad|Mobile/i.test(UA)||/Safari/.test(UA)&&!/Chrom|Edg|Firefox/.test(UA)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
const ios=/iPhone|iPad|iPod/.test(UA)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
const mode=()=>'spotify';let just=null;
// How you're listening this session: in Spotify's player here, or on your own turntable while the record spins along here.
// Asked at the first spin of a session. A session ends after two hours with nothing playing, and the next spin asks again.
const SPM='going-gold.spinmode',SPIDLE=2*36e5,spinS=()=>{const x=SAFE.get(SPM);return x&&(x.m==='vinyl'||x.m==='spotify')&&Date.now()-(+x.t||0)<SPIDLE?x:null},spinM=()=>spinS()?.m||null;
if(PREVIEW){const u=new URL(location.href);if(u.searchParams.get('test')==='ask'){SAFE.set(SPM,null);u.searchParams.delete('test');history.replaceState(null,'',u.pathname+u.search+u.hash)}}
function spinSet(m){const x=spinS();SAFE.set(SPM,{m,t:Date.now(),s:x?.s||String(Date.now())})}
let spinT0=0;function spinTouch(){const n=Date.now();if(n-spinT0<6e4)return;spinT0=n;const x=spinS();if(x)SAFE.set(SPM,{...x,t:n})}
// Turntable or Spotify: a record and a pair of headphones, never a CD.
const VINI='<svg class="spi" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="2.2" y="4" width="19.6" height="16" rx="2.6"/><circle cx="10.2" cy="12" r="5.4"/><circle cx="10.2" cy="12" r="1.3" fill="currentColor"/><path d="M18.4 6.6v7.6l-3.4 2.8"/></svg>',
  HPI='<svg class="spi" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 15.5V12a8 8 0 0 1 16 0v3.5"/><rect x="3" y="13.5" width="4.6" height="7" rx="1.6" fill="currentColor"/><rect x="16.4" y="13.5" width="4.6" height="7" rx="1.6" fill="currentColor"/></svg>';
const SPI={vinyl:[VINI,'On your turntable','Turntable'],spotify:[HPI,'On Spotify','Spotify']};
// Which one it is shows on the turntable itself. Changing it opens a sheet and takes a second tap, so it never flips by accident.
function modeUI(){sourceUI()}
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-lsw]');if(!b)return;e.preventDefault();$('#lswtip')?.classList.remove('on');spinTo(b.dataset.lsw,spinM())});
function spinTo(to,was){if(to===spinM())return;spinSet(to);modeUI();appUI();short();if(on)respin();shToast(to==='vinyl'?'Switched to your turntable. Nothing plays here.':'Switched to Spotify. It plays here.',was?()=>spinTo(was):null)}
// After the first ask of a session, point at the toggle so people know where to switch.
function lswTip(){setTimeout(()=>{const w=$('#lsw');if(!w||w.hidden)return;const r=w.getBoundingClientRect();if(r.bottom<0||!r.width)return;let t=$('#lswtip');if(!t){t=document.createElement('div');t.id='lswtip';t.setAttribute('role','status');document.body.append(t);t.onclick=()=>t.classList.remove('on')}t.textContent='Switch between turntable and Spotify up here anytime.';const R=Math.max(8,innerWidth-r.right-8);t.style.top=(r.bottom+12)+'px';t.style.right=R+'px';t.style.setProperty('--ar',Math.max(10,innerWidth-R-(r.left+r.width/2)-6)+'px');t.classList.add('on');clearTimeout(t.t);t.t=setTimeout(()=>t.classList.remove('on'),6000)},450)}
// One sheet asks it: before the first record of a session, and whenever you tap Change on the turntable.
function lsnSheet(first){const d=dropSheet(),cur=first?null:spinM();d.setAttribute('aria-labelledby','lsnt');
  const opt=(m,t,why)=>`<label><input type="radio" name="lsn" value="${m}"${m===cur?' checked':''}>${SPI[m][0]}<span><b>${t}</b><small>${why}</small></span></label>`;
  d.innerHTML=`<h3 id="lsnt">How are you listening?</h3><p>${first?'Just for this listening session.':'You can switch it anytime next to search.'}</p><div class="dcp lsn">${opt('vinyl','Turntable','Your own record makes the music. Nothing plays here.')}${opt('spotify','Spotify',clips?'Plays here in Spotify\'s player. Phones get previews, so Open in Spotify has the whole album.':'Plays here in Spotify\'s player.')}</div><div class="dbt"><button class="btn o" data-lx>${first?'Not now':'Cancel'}</button><button class="btn" data-lok disabled>${first?'Spin it':'Switch'}</button></div>`;
  const ok=d.querySelector('[data-lok]'),pick=()=>d.querySelector('input[name=lsn]:checked')?.value;
  d.onchange=()=>{const v=pick();ok.disabled=!v||v===cur};
  d.querySelector('[data-lx]').onclick=()=>d.close();
  ok.onclick=()=>{const v=pick();if(!v)return;d.dataset.pk=v;d.close()};
  d.dataset.pk='';d.addEventListener('close',()=>{d.setAttribute('aria-labelledby','dropt');d.onchange=null;const v=d.dataset.pk;d.dataset.pk='';
    if(first){const p=pend;pend=null;if(v&&p){listenOn(v,true);load(p);lswTip()}}else if(v)spinTo(v)},{once:true});
  if(d.open)d.close();d.showModal()}
// What you're spinning goes to your profile and Activity, if you share it. A turntable spin posts as soon as the needle drops.
// Spotify posts once you've stayed with an album for a few songs, and all the albums of one session post as one entry.
let spSent={};function spinPost(ev,a,m){if(!a||!me||PARTY||!ONE||!API&&!TEST||FR.me?.spinShare===false)return;const x=spinS();fapi('POST','spin',{ev,m:m||'spotify',sid:x?.s||'',a:{id:a.id,artist:a.artist||'',title:a.title||'',year:a.year||null,cover:/^https:/.test(a.cover||'')?a.cover:''}}).catch(()=>{})}
function spinNote(d){const a=on;if(!a||d.isPaused||inParty())return;spinTouch();const m=spinM()||'spotify',n=Date.now();if(spSent.id!==a.id||spSent.m!==m)spSent={id:a.id,m,u:new Set()};
  const due=!spSent.now||n-spSent.now>6e5;if(m==='vinyl'){if(due){spSent.now=n;spinPost('now',a,m)}return}
  if(d.playingURI&&d.position>2e4)spSent.u.add(d.playingURI);if(spun>3e4&&due){spSent.now=n;spinPost('now',a,m)}if(!spSent.heard&&spSent.u.size>=3){spSent.heard=1;spinPost('heard',a,m)}}
const met=k=>{try{const m=JSON.parse(sessionStorage.getItem(WELCOME))||{};if(k)sessionStorage.setItem(WELCOME,JSON.stringify({...m,[k]:1}));return m}catch{return k?{}:{crates:1,listen:1}}};
const swapBtn=(to=OTHER[mode()],cls='btn o')=>`<button class="${cls}" data-listen="${to}">Switch to ${FROM[to]}</button>`;
// A small link to the whole album in the Spotify app, where the listener is already signed in. On phones it's the way to hear more than previews.
function appUI(){const b=$('#app');b.hidden=inParty()||spinM()==='vinyl'||!on?.spotify||/^track:/.test(on.spotify);if(!b.hidden)b.href='https://open.spotify.com/'+path(on)}
$('#app').onclick=()=>{music?.x?.pause()};
function sourceUI(){const w=$('#lsw');if(!w)return;const m=spinM();w.hidden=inParty()||!m;if(!w.firstChild)w.innerHTML=['vinyl','spotify'].map(k=>`<button type="button" data-lsw="${k}" aria-label="${SPI[k][2]}" title="${SPI[k][1]}">${SPI[k][0]}</button>`).join('');w.querySelectorAll('[data-lsw]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lsw===m)))}
function listenOn(x,quietly){just=null;spinSet(x==='vinyl'?'vinyl':'spotify');welcome();spUI();modeUI()}
// One short welcome, in the page and out of the way. Each question is asked once a session at most.
const asking=()=>!inParty()&&!spinM();let pend=null;
const HELLO=/[?&]hello=1\b/.test(location.search);
function welcome(){const h=$('#hello'),m=met(),step=inParty()||on||pend?0:(live||HELLO)&&!me&&!m.crates?1:0;h.hidden=!step;document.body.classList.toggle('hi',!!step);if(!step)return h.textContent='';
  const opt={spotify:'<a class="pick" data-listen="spotify" href="https://accounts.spotify.com/login?continue=https%3A%2F%2Fopen.spotify.com%2F" target="_blank" rel="noopener"><b>Yes, sign in at Spotify ↗</b><span>In this browser, for full songs without ads or previews. Then come back here.</span></a>',have:'<button class="pick" data-listen="spotify"><b>Already signed in</b><span>Play from Spotify.</span></button>'};
  h.innerHTML=`<p class="step">New here?</p><h2>Put your records on the table</h2><p>A record collection is personal. Going Gold Vinyl turns yours into something you can show a friend: the legends you own, the runs you've finished, the pressing nobody else has.</p><p>It runs on Discogs, where collectors already keep their shelves. Sign in once and your records file themselves by genre. Nothing to type in again.</p><p class="new">No Discogs yet? It's free to join, and Discover gets a shelf's worth of records in fast.</p><div class="ctl"><a class="btn lk2" href="${signin()}">Sign in with Discogs</a><button class="btn o" data-hi="crates">Just browse</button></div>`}
$('#hello').onclick=e=>{const b=e.target.closest('button,a.pick');if(!b)return;const p=pend;if(b.dataset.listen){pend=null;listenOn(b.dataset.listen,!!p)}else if(b.dataset.hi){pend=null;met(b.dataset.hi);welcome()}if(p&&(b.dataset.listen||b.dataset.hi==='listen'))return load(p);const f=$('#hello h2')||$('#ready button');if(f){if(f.tagName==='H2')f.tabIndex=-1;f.focus({preventScroll:true})}};
const listenUI=()=>'';
// Who you are and how it's set up, all behind one button like most sites.
const FACE='<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><circle cx="12" cy="8.2" r="4.2" fill="currentColor"/><path d="M3.6 21c.6-4.800 4-7.200 8.400-7.200s7.800 2.400 8.400 7.200z" fill="currentColor"/></svg>';
function accountUI(){const b=$('#who2'),m=$('#menu');b.hidden=!!PARTY;b.innerHTML=me?(myAv()?`<img src="${esc(myAv())}" alt="" referrerpolicy="no-referrer">`:`<b aria-hidden="true">${esc(me[0].toUpperCase())}</b>`):FACE;b.setAttribute('aria-label',me?`Your account, ${me}`:'Account and settings');b.classList.toggle('in',!!me);document.querySelectorAll('.lis').forEach(x=>{x.classList.toggle('on',inParty());x.textContent=inParty()?'The party':'Listen'});
  m.innerHTML=`${live?me?`<p class="mh"><b>${esc(me)}</b><small>Signed in with Discogs</small></p>${dgStale?`<a class="btn lk2" href="${signin()}">Your Discogs sign-in expired. Sign in again</a>`:''}`:`<a class="btn lk2" href="${signin()}">Sign in with Discogs</a>`:''}${me&&ONE&&!PARTY?`<a class="ml" href="/u/${encodeURIComponent(me)}">Your profile</a><button class="ml" data-s="friends">Friends</button>`:''}${me?'<button class="ml" data-s="badges">My wall</button>':''}<button class="ml" data-s="taste">Taste profile</button><button class="ml" data-s="set">Settings and privacy</button><a class="ml" href="/about">About Going Gold</a>${me?'<button class="ml" data-s="bye">Sign out of Discogs</button>':''}`}
function spUI(){const h=$('#sp');h.innerHTML=`${listenUI()?`<div class="row">${listenUI()}</div>`:''}${said?`<p class="say" role="status">${esc(said)}</p>`:''}`;h.hidden=!h.innerHTML;accountUI();
  const m=$('#music');sourceUI();if(m)m.innerHTML=listenUI()+(said?`<p role="status"><b>${esc(said)}</b></p>`:'');}
const spTap=e=>{const ls=e.target.closest('[data-listen]')?.dataset.listen;if(ls)return listenOn(ls);const d=e.target.closest('[data-s]')?.dataset.s;if(d==='set')enter('settings');if(d==='taste')enter('taste');if(d==='badges')enter('badges');if(d==='friends')enter('friends');if(d==='bye')signOut();};$('#sp').onclick=spTap;$('#menu').onclick=e=>{if(e.target.closest('button,a'))setTimeout(()=>$('#menu').hidePopover?.());spTap(e)};$('#menu').addEventListener('toggle',e=>{const open=e.newState==='open';$('#who2').setAttribute('aria-expanded',open);if(open){const r=$('#who2').getBoundingClientRect();$('#menu').style.top=r.bottom+8+'px';$('#menu').style.right=innerWidth-r.right+'px'}});

