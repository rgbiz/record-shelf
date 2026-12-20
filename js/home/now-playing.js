// Featured pick, last on and the greeting.
// Crate of the day sits at the top of Collect, like a featured playlist. Tapping it opens the crate.
// On Record store it sits under the add buttons and search, right above the crates (Rob, Dec 20). Other Collect tabs keep it on top.
function oneFeat(){if(homeOf(room)!=='collect'&&room!=='store')return;const at=room==='store'&&$('#in .scrt');at?at.insertAdjacentHTML('beforebegin',featB()):$('#in').insertAdjacentHTML('afterbegin',featB())}
// The same card on Library, just above the crates, for everyone.
const featB=()=>{if(!ONE||!oneRod||PROF)return'';if(oneRod.d!==localDay()){const r=rodPick();if(r)oneRod={c:oneRun(r.x),a:r.a,d:r.d}}const c=oneRod.c,a=oneRod.a;return`<button class="feat" data-feat style="background:${c.bg};color:${c.ink}">${cover(a,'wrap')}<span><small>Crate of the day</small><b>${esc(c.name)}</b><span>${esc(c.sub||'')}</span><span class="go">Flip through it →</span></span></button>`}
// Record of the day: one record from one of the collections, the same for everyone that day.
const rodPick=()=>{const day=localDay(),l=RUNS.filter(x=>x.albums.some(a=>a.spotify));if(!l.length)return null;const x=l[day%l.length],p=x.albums.filter(a=>a.spotify);return{x,a:p[(day*7+3)%p.length],d:day}};
// The record you had on stays on the turntable after a refresh in the same tab. A fresh visit starts with an empty turntable.
const LASTON='going-gold.laston',TAB={get(k){try{return JSON.parse(sessionStorage.getItem(k))}catch{return null}},set(k,v){try{v?sessionStorage.setItem(k,JSON.stringify(v)):sessionStorage.removeItem(k)}catch{}}};SAFE.set(LASTON,null);
const keepOn=a=>TAB.set(LASTON,a?{id:a.id,artist:a.artist,title:a.title,year:a.year||null,cover:a.cover||'',spotify:a.spotify||'',appleId:a.appleId,bg:a.bg,ink:a.ink,pressing:a.pressing}:null);
function lastOn(){const k=TAB.get(LASTON);if(!k?.id||!k.title||PARTY)return null;let a=all.get(k.id);if(!a){a={...k,owned:false,pressing:k.pressing||BLACK,shop:true};all.set(a.id,a)}if(!a.spotify&&k.spotify)a.spotify=k.spotify;return a}
// Nothing goes on the turntable until you put a record on. The crate of the day still shows as a card on Library.
function oneGreet(){if(on){if(!oneRod){const r=rodPick();if(r)oneRod={c:oneRun(r.x),a:r.a,d:r.d}}return true}const r=rodPick(),b=lastOn();if(b){if(r&&!oneRod)oneRod={c:oneRun(r.x),a:r.a,d:r.d};rack=b;aura(b);$('#rec').innerHTML=disc(b.pressing,lab(b),b.id,'',inked(b));$('#rec').classList.add('in');face(b);
  const h=$('#ready');h.hidden=false;h.innerHTML=`${cover(b,'wrap')}<div><small class="rodk">Last on</small><b>${esc(b.title)}</b><span class="a">${esc(b.artist)}</span><button class="btn">Drop the needle</button></div>`;h.querySelector('.btn').onclick=()=>load(b);label();return true}if(r&&!oneRod)oneRod={c:oneRun(r.x),a:r.a,d:r.d};$('#ready').hidden=true;return true}
