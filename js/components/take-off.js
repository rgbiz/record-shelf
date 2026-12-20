// Taking records off (Owned or On wish list): each one leaves the page at once, one Undo covers a few in a row, and every new one restarts the clock.
// When the clock runs out, Discogs hears about them one at a time in the background.
// Rob, Dec 20: Blue said it was off his wish list, then came back on a refresh. Discogs had never heard: the page reloaded before the
// request went out, or the album was on his want list twice and only one came off. So now:
// - every waiting or unfinished removal is kept in this browser until Discogs says it's done, and a reload or a closed tab sends it next time;
// - while it waits, the record stays off the page, even after a reload;
// - every copy of the album on the want list comes off, not just the first;
// - a dropped connection or a busy Discogs is tried again later; only a real no (signed out, or six failed tries) puts the record back, with a note.
const DROPK='going-gold.drops'+(TEST?'.test-'+TEST:''),DQ={l:[],out:[],t:0,busy:false,retry:0,bad:[]};
const dqRow=e=>({k:e.k,who:e.who,key:e.key,title:e.title,have:e.have,rest:e.rest,go:e.go,wids:e.wids,at:e.at,tries:e.tries||0});
function dqSave(){try{const mine=[...DQ.l,...DQ.out].map(dqRow),kept=(SAFE.get(DROPK)||[]).filter(x=>x?.who&&x.who!==me),all=[...kept,...mine];SAFE.set(DROPK,all.length?all:null)}catch{}}
const dqKey=a=>norm(a.artist)+'|'+norm(a.title);
// Off the page: what a removal does to the record you see. Used when you tap it, and again when a reload finds it still waiting.
function dqHide(a,have,rest){if(!a||rest)return;if(have){a.owned=a.platinum=false;a.rare='';if(a.before){Object.assign(a,a.before);a.before=null}}else{a.want=false;a.wid=0;a.wids=[]}a.dg=null}
function dropDo(a,kind,copies,pick,wids){const have=kind==='have',every=pick==='all',go=have?(every?copies||[]:[copies?.[pick]]).filter(Boolean).map(c=>({id:c.id,instance:c.instance,folder:c.folder})):[],rest=have&&copies?.length>1&&!every,keep={owned:a.owned,platinum:a.platinum,rare:a.rare,want:a.want,wid:a.wid,wids:a.wids,dg:a.dg,before:a.before,pressing:a.pressing,crate:a.crate,crates:a.crates,label:a.label,labels:a.labels,cat:a.cat};let took=[];
  // With more than one copy you still own it, so only that copy goes.
  if(!rest){dqHide(a,have,false);took=haulsDrop(a,kind);settle(a);dropRe(a)}
  const back=()=>{if(rest)return;Object.assign(a,keep);haulsBack(took);pileUI();settle(a);dropRe(a)};
  DQ.l.push({k:'d'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),who:me,key:dqKey(a),title:a.title,a,have,go,wids:have?[]:[...(wids||[])],rest,at:Date.now(),tries:0,undo:back,back});dqSave();dropToast()}
function dropToast(){const l=DQ.l,n=l.length,e=l[n-1];if(!n)return;
  undoToast(n>1?`${n} records removed`:e.rest?`One copy of ${e.a.title} is coming off`:`${e.a.title} is off your ${e.have?'shelf':'wish list'}`,()=>{clearTimeout(DQ.t);for(const x of DQ.l.splice(0).reverse())x.undo();dqSave()},n>1?'Undo all':'Undo',e.rest&&n===1?'1 copy removed':`${n} removed`,{gone:dropSend});
  clearTimeout(DQ.t);DQ.t=setTimeout(dropSend,DROPWAIT)}
// The Undo clock ran out (or you're leaving the page): these go to Discogs now.
function dropSend(force){clearTimeout(DQ.t);if(DQ.l.length){DQ.out.push(...DQ.l.splice(0));dqSave()}dqRun()}
// Test mode never asks Discogs: ?dropfail=net makes the first try of each fail, to show the retry; ?dropfail=login makes Discogs say no, to show the red icon.
const dqTest=async(e,op)=>{await wait(1200);const f=new URLSearchParams(location.search).get('dropfail');if(f==='net'&&!e.tries)throw oops('net');if(f==='login')throw oops('login');return op};
// It tries even when the page is in the background or closing: a dropped connection while you're away doesn't count as a try.
async function dqRun(){if(DQ.busy||!DQ.out.length||!me||PARTY)return;DQ.busy=true;clearTimeout(DQ.retry);const gaveUp=[];let why='discogs',later=false;
  try{for(const e of[...DQ.out]){if(e.who!==me)continue;try{
      if(e.have)while(e.go.length){const c=e.go[0];await(TEST?dqTest(e):ds('unhave',{id:c.id,instance:c.instance,folder:c.folder}).catch(x=>{if(x.code!=='none')throw x}));e.go.shift();dqSave();if(!TEST)await wait(1100)}
      else while(e.wids.length){const id=e.wids[0];await(TEST?dqTest(e):ds('unwant',{id}).catch(x=>{if(x.code!=='none')throw x}));e.wids.shift();dqSave();if(!TEST)await wait(1100)}
      DQ.out=DQ.out.filter(x=>x!==e);dqSave()}
    catch(x){const c=x.code||'discogs',away=c==='net'&&typeof document!=='undefined'&&document.hidden;if(!away)e.tries=(e.tries||0)+1;dqSave();
      // Not Discogs saying no: the connection dropped, the page went to the background, or Discogs asked for a breather.
      if((c==='net'||c==='busy'||c==='discogs')&&e.tries<6){later=true;if(c==='busy')break;continue}
      why=c;gaveUp.push(e);DQ.out=DQ.out.filter(y=>y!==e);dqSave()}}}
  finally{DQ.busy=false}
  forget();
  for(const e of gaveUp)dqBack(e);
  // Failed ones turn the save icon red until you open it, which says what failed and the one fix (Rob, Dec 20 mocks). Pages without the icon get a note.
  if(gaveUp.length){DQ.bad.push(...gaveUp.map(e=>({title:e.title,have:e.have,why})));if(typeof svDotUI==='function'&&ONE&&!PARTY)svDotUI();else shToast(`${gaveUp.length>1?`${gaveUp.length} records`:gaveUp[0].title} couldn't come off Discogs, so ${gaveUp.length>1?'they are':'it is'} back. ${DG[why]||DG.discogs}`)}
  if(later||DQ.out.some(e=>e.who===me))DQ.retry=setTimeout(dqRun,30000)}
// Discogs said no: the record comes back where it was (or, after a reload, back on the page as it is on Discogs).
function dqBack(e){if(e.back)return e.back();const a=idx.get(e.key);if(!a||e.rest)return;if(e.have)a.owned=true;else a.want=true;try{settle(a);dropRe(a)}catch{}}
// After a reload: removals still waiting stay off the page and go out again. Call before the shelf is filed into crates.
// The sign-in may land a moment after the shelf, so it looks again for a little while; a record hidden late is redrawn.
function dropLoad(late=0){if(PARTY)return;if(!me){if(late<20&&(SAFE.get(DROPK)||[]).length)setTimeout(()=>dropLoad(late+1),500);return}const l=(SAFE.get(DROPK)||[]).filter(x=>x?.who===me&&x.key);if(!l.length)return;
  for(const x of l){const e={...x,go:Array.isArray(x.go)?x.go:[],wids:Array.isArray(x.wids)?x.wids:[]};if(DQ.out.some(y=>y.k===e.k))continue;DQ.out.push(e);const a=idx.get(e.key);dqHide(a,e.have,e.rest);if(late&&a)try{settle(a)}catch{}}
  setTimeout(dqRun,2500)}
// Leaving the page sends what's waiting rather than dropping it; if the page closes first, the next visit finishes it.
addEventListener('pagehide',()=>{if(DQ.l.length||DQ.out.length)dropSend(true)});
if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>{if(!document.hidden&&DQ.out.length)setTimeout(dqRun,800)});
