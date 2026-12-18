// The one way a link gets shared, for every share button: the phone's own share sheet where there is one, or else the link
// copied, with a tick on the button and a toast. Pages say what to share with SHARES.<kind>=()=>({url,title,text,note}),
// and their button is shareIco('<kind>'); a null answer means there's nothing to share right now.
const SHARES={};
const shareIco=(k,label='Share')=>PARTY?'':`<button class="shr" type="button" data-shx="${k}" aria-label="${esc(label)}" title="${esc(label)}">${ICO.share}</button>`;
async function shareOut(url,{title='',text='',b=null,note=''}={}){
  if(matchMedia('(pointer:coarse)').matches&&navigator.share){try{await navigator.share({title,...text&&{text},url})}catch{}return}
  let ok=true;try{await navigator.clipboard.writeText(url)}catch{ok=false}
  if(!ok)return shToast(url);shToast(note?'Link copied. '+note:'Link copied');if(!b)return;
  if(b.classList.contains('shr')){const l=b.getAttribute('aria-label');b.innerHTML=ICO.have;b.setAttribute('aria-label','Link copied');clearTimeout(b.t);b.t=setTimeout(()=>{b.innerHTML=ICO.share;b.setAttribute('aria-label',l)},2200);return}
  const t=b.dataset.was||=b.textContent;b.textContent='✓ Link copied';clearTimeout(b.t);b.t=setTimeout(()=>b.textContent=t,2200)}
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-shx]');if(!b)return;e.preventDefault();e.stopPropagation();const s=SHARES[b.dataset.shx]?.();if(s?.url)shareOut(s.url,{...s,b})},true);
// Links into your own profile (/u/you/...), which is what friends open. A private profile has nothing anyone else can open, so it says so.
function myShare(p){if(!me||PARTY)return null;if(FR.me?.private){shToast('Your profile is private, so nobody else could open this. Switch it to public in Settings to share.');return null}return location.origin+'/u/'+encodeURIComponent(me)+p}
// The share button beside a page's title.
function shareTop(k,label){const t=$('#in .ptl');if(t&&!t.querySelector('.shr')){t.classList.add('shp');t.insertAdjacentHTML('beforeend',shareIco(k,label))}}
// An album as share links name it: the part after /album/.
const shareKey=a=>a?linkOf(a).split('/album/')[1]:'';
