// You & them: on someone else's profile, a strip with what your two shelves share.
// Common ground is records you both own. Want it is records they own that sit on your Discogs wish list.
// It's all worked out here in your browser from the two Discogs shelves. Nothing is sent or kept anywhere, and nothing changes on Discogs.
// Signed out, the same spot asks you to connect Discogs. Your own profile, a private one, or an empty shelf gets no strip.
const YA={of:'',st:'',have:[],want:[],cap:false},YACAP=5,YAN=12;// at most 5 pages (500 records) of your shelf and of your wish list
const yaKeys=l=>{const s=new Set();for(const r of l||[])if(r?.artist&&r?.title)for(const k of keys(r))s.add(k);return s};
// Their records split by what you have: owned by both, or on your wish list. A record you own never counts as wanted too.
function yaShare(theirs,have,want){const H=yaKeys(have),W=yaKeys(want),hit=(S,a)=>keys(a).some(k=>S.has(k)),common=[],wants=[];
  for(const a of theirs||[]){if(hit(H,a))common.push(a);else if(hit(W,a))wants.push(a)}return{common,wants}}
// Your shelf comes from this tab's copy when you've just been on it, otherwise the newest 500 from Discogs.
async function yaRows(kind){try{const c=JSON.parse(sessionStorage.getItem(SHELVED+kind+'.'+me));if(c&&Date.now()-c.at<6e5)return{rows:c.rows,cap:false}}catch{}
  const l=[];let p=1,n=1;do{const d=await shelfPage(kind,me,p);n=d.pages;l.push(...d.rows)}while(++p<=Math.min(n,YACAP));return{rows:l,cap:n>YACAP}}
// Previews only: the test member owns every third of their records and wants a few more.
const yaFake=()=>({have:mine.filter((a,i)=>i%3===0),want:mine.filter((a,i)=>i%4===1),cap:false});
async function yaLoad(){if(YA.of===me&&YA.st)return;Object.assign(YA,{of:me,st:'busy'});
  try{if(TEST)Object.assign(YA,yaFake());else{const h=await yaRows('records'),w=await yaRows('wants');Object.assign(YA,{have:h.rows,want:w.rows,cap:h.cap||w.cap})}YA.st='ok'}catch(e){YA.st='err';YA.err=e?.code||'discogs'}
  for(const el of document.querySelectorAll('[data-ya]'))el.outerHTML=youAnd(el.dataset.ya);const s=yaShare(mine,YA.have,YA.want),miss=[...s.common,...s.wants].slice(0,YAN*2).filter(a=>!a.cover);if(miss.length)setTimeout(()=>fill(miss));msRedraw()}
// Each kind is a crate: open it and flip through, the same as any other crate. Common ground is gold, Want it is red.
const YACR={common:['Common ground','#ffcf3f','#141416'],want:['Want it','#e8391f','#ffffff']};
const yaCrate=(k,l,n)=>{const[name,bg,ink]=YACR[k];return{id:'ya-'+k,name,sub:`You & ${n}`,bg,ink,l}};
const yaCrates=(s,n)=>{const t=[['common',s.common],['want',s.wants]].filter(x=>x[1].length);return t.length?`<div class="yacr">${t.map(([k,l])=>crateTile(yaCrate(k,l,n),l,plural(l.length,'record')).replace('data-c="','data-yacr="'+k+'" data-x="')).join('')}</div>`:''};
// The one spot under the top of a profile.
function youAnd(n){if(!PROF||PARTY||ownP()||shutP()||!mine.length)return'';const her=esc(n),p=FR.prof||{},nj=p.joined===false;
  if(!me)return live||TEST?`<section class="ya yao" aria-label="See what you and ${her} share"><b>See what you and ${her} share</b><small>Connect Discogs and you'll see the records you both own, and which of ${her}'s are on your wish list.</small><a class="btn yago" href="${esc(signin('/u/'+encodeURIComponent(n)))}">Connect Discogs</a><p class="fine">New to Discogs? You can make a free account on the way. Nothing on Discogs changes.</p></section>`:'';
  if(YA.of!==me||!YA.st)setTimeout(yaLoad);const box=b=>`<div data-ya="${her}"><section class="ya" aria-label="You and ${her}"><p class="yak">You &amp; ${her}</p>${b}</section>${nj?`<div class="yab"><button type="button" class="btn" data-yainv="${her}">Invite ${her}</button><button type="button" class="btn o" data-yasee>See ${her}'s crates</button></div><p class="yaf">Invite copies your profile link. Nothing changes on Discogs.</p>`:`<div class="yab"><button class="btn${p.following?' o':''} pfol" data-fol="${her}" aria-pressed="${!!p.following}">${p.following?ICO.have+'<span>Following</span>':`<span>Follow ${her}</span>`}</button><button type="button" class="btn o" data-yainv>Invite a friend</button></div><p class="yaf">Following only happens when you tap it. Nothing changes on Discogs.</p>`}</div>`;
  if(YA.of!==me||YA.st==='busy'||!YA.st)return box(`<p class="yan yawait">Comparing your shelves…</p>`);
  if(YA.st==='err')return box(`<p class="yas">${esc(YA.err==='login'?DG.login:YA.err==='private'?"Your Discogs collection is private, so there's nothing to compare yet.":DG[YA.err]||DG.discogs)}</p><button type="button" class="lk" data-yaretry>Try again</button>`);
  const s=yaShare(mine,YA.have,YA.want),c=s.common.length,w=s.wants.length,of=YA.cap?' (from the newest 500 on your shelf)':'';
  return box(`<p class="yan"><b>${c}</b> ${c===1?'record':'records'} in common${of}</p><p class="yas">${w?`${plural(w,'record')} of ${her}'s ${w===1?'is':'are'} on your wish list`:`None of ${her}'s records are on your wish list yet`}</p>${c||w?'':`<p class="yas">Nothing in common yet. Your shelves just go different ways.</p>`}${yaCrates(s,n)}`)}
// Invite sends your own profile link: whoever opens it lands on your shelf and sees the same strip.
async function yaInvite(n){const u=location.origin+'/u/'+encodeURIComponent(me),t='My records on Going Gold Vinyl';
  if(matchMedia('(pointer:coarse)').matches&&navigator.share){try{return await navigator.share({title:t,text:n?`See what we share on Going Gold Vinyl.`:t,url:u})}catch(e){if(e.name==='AbortError')return}}
  try{await navigator.clipboard.writeText(u);shToast(n?`Your link is copied. Send it to ${n}.`:'Your link is copied. Send it to a friend.')}catch{shToast(u)}}
document.addEventListener('click',e=>{const c=e.target.closest('[data-yacr]');if(c){e.stopPropagation();const k=c.dataset.yacr,n=c.closest('[data-ya]')?.dataset.ya||guest,s=yaShare(mine,YA.have,YA.want);return oneCrate(yaCrate(k,k==='want'?s.wants:s.common,n))}
  const i=e.target.closest('[data-yainv]');if(i){e.stopPropagation();return yaInvite(i.dataset.yainv)}
  if(e.target.closest('[data-yaretry]')){YA.st='';for(const el of document.querySelectorAll('[data-ya]'))el.outerHTML=youAnd(el.dataset.ya);return}
  if(e.target.closest('[data-yasee]')){const t=document.querySelector('.ptabs');const b=t?.querySelector('[data-r="crates"]');if(b&&b.getAttribute('aria-pressed')!=='true')b.click();setTimeout(()=>document.querySelector('.ptabs')?.scrollIntoView({behavior:'smooth',block:'start'}),60)}});
