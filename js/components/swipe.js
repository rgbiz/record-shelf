// The four swipes, the same in every crate on the site (Rob, Dec 19):
// left wants it, right owns it, down passes to the next record, up goes back one (in Discover, back means undo the last swipe).
// Swipes only ever add. Taking a record off stays a tap on Owned or On wish list, with its Keep it / Take it off check.
// Whatever a swipe adds waits in Unsaved until Submit. On a friend's page your swipes mark your own records (components/my-status.js).
const SWF=80;
// Which way a drag went, once it's gone far enough: the longer side wins.
const swDir=(dx,dy,far=SWF)=>Math.abs(dx)>=Math.abs(dy)?dx<=-far?'want':dx>=far?'got':'':dy>=far?'pass':dy<=-far?'undo':'';
// What a want or own swipe does to this record.
// mark: it goes in Unsaved. on: nothing to add, so the crate just flips on. stay: nothing changes, only a note.
function swWhat(a,k){const p=inPile(a),w=youWant(a);
  if(k==='got'){if(youOwn(a))return{go:'on',say:'Already in your crate.'};if(p==='have')return{go:'on',say:'Already in Unsaved as Own it.'};
    return{go:'mark',say:w?'Moved to Own it. It comes off your wish list when you submit.':p==='want'?'Moved to Own it in Unsaved.':'Own it: waiting in Unsaved.'}}
  if(youOwn(a))return{go:'stay',say:'You own this.'};if(p==='have')return{go:'stay',say:'In Unsaved as Own it.'};if(w||p==='want')return{go:'on',say:'Already on your wish list.'};
  return{go:'mark',say:'Want it: waiting in Unsaved.'}}
// Your wish-list copy on Discogs, so it can come off once you own the record. On a friend's page their copy isn't yours, so it's looked up on your own wish list.
const swWid=a=>youWant(a)?+((elsewhere()?YA.want.find(r=>keys(r).some(k=>keys(a).includes(k)))?.id:a.wid||(a.dg?.kind==='want'&&a.dg.rel?.id))||0):0;
const swUnw=(a,wid)=>{if(!wid)return;const m=flipMem(),e=m.pile.find(p=>p.id===a.id&&p.kind==='have');if(e){e.unw=wid;a.unw=wid;flipKeep(m)}};
// Puts a record in Unsaved as owned or wanted. It never takes one out (the buttons' pileTog does that).
function swPut(a,k){const kind=k==='got'?'have':'want',wid=kind==='have'?swWid(a):0,m=flipMem();m.pile=m.pile.filter(p=>p.id!==a.id);m.pile.push(keep1(a,kind));flipKeep(m);swUnw(a,wid);if(!isFlip())fyLog(a,k,'o')}
// A short note under the crate, gone after a moment.
function swSay(t){if(!t)return;let n=box.querySelector('#swnote');if(!n){n=document.createElement('p');n.id='swnote';n.setAttribute('role','status');box.append(n)}n.textContent=t;n.classList.remove('bye');n.classList.add('on');clearTimeout(swSay.t);swSay.t=setTimeout(()=>n.classList.add('bye'),2400)}
// Left or right in any crate but Discover: mark it, then flip on to the next record.
function swSide(a,k){if(!a)return;const w=swWhat(a,k);if(w.go==='mark')swPut(a,k);swSay(w.say);if(w.go==='stay')return;const j=set.indexOf(a.id);if(set[j+1])show(set[j+1]);else show(a.id,true)}
// Any swipe in a Discover crate. Down passes and up undoes; left and right follow the same rules as every other crate.
function swDive(k){const a=all.get(cur);if(!a)return;if(k==='undo')return dkUndo();if(k==='pass'||fl?.from==='unbox')return dkGo(k,1);const w=swWhat(a,k);
  if(w.go==='mark'){const wid=k==='got'?swWid(a):0;dkGo(k,1);swUnw(a,wid);return swSay(w.say)}swSay(w.say);if(w.go==='on'){const i=set.indexOf(a.id);if(set[i+1])show(set[i+1]);else dkEnd()}}
// Once your submit lands a record you swiped from your wish list to Own it, it comes off your wish list on Discogs too.
// Called from settle() (discogs.js) after Discogs has the record in your collection. One at a time, at the pace Discogs asks for.
let swQ=Promise.resolve();
function swWishOff(a){const wid=a?.unw;if(!wid||!a.owned)return;a.unw=0;const done=()=>{if(!elsewhere()){a.want=false;a.wid=0}const i=YA.want.findIndex(r=>+r.id===+wid);if(i>=0)YA.want.splice(i,1)};
  // Every copy of it on the want list comes off, not just the first (Rob, Dec 20: Blue was on his want list twice). Already off counts as done.
  const ids=[...new Set([wid,...(a.wids||[])].map(Number).filter(Boolean))];
  if(TEST)return done();swQ=swQ.then(async()=>{for(const id of ids){await wait(1200);await ds('unwant',{id}).catch(x=>{if(x.code!=='none')throw x})}}).then(done).catch(()=>{})}
// Discover flips like any crate (Rob, Dec 19: "like the normal flipping"). Once a flip settles:
// every record you flipped past forward, and hadn't swiped, counts as a pass; every record you flipped back to comes back out of Unsaved, the same as Undo.
// Pulling down on the last record passes it too, and ends the deal.
function swCrossed(i0,i1,pastEnd){if(!fl||!isFlip())return;const last=set.length-1;
  if(i1>i0){for(let j=i0;j<i1;j++){const a=all.get(set[j]);if(a&&!fl.mark?.get(a.id))flipMark(a,'pass')}flipMore(i1);return}
  if(i1<i0){const m=flipMem();for(let j=i1;j<i0;j++){const id=set[j];if(!fl.mark?.has(id))continue;fl.haul?.out.delete(id);m.pile=m.pile.filter(x=>x.id!==id);m.seen=m.seen.filter(x=>x!==id);fl.mark.delete(id)}flipKeep(m);return show(set[i1],true)}
  if(pastEnd&&i0===last&&i1===last){const a=all.get(set[last]);if(a&&!fl.mark?.get(a.id))flipMark(a,'pass');return fl.from==='unbox'?unboxDone():dkEnd()}}
