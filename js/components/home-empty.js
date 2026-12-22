// Home with nothing on: an empty player, a Start here crate of records most people know, and search.
const STARTS=['Rumours','Thriller','Kind of Blue','Nevermind','Abbey Road','Purple Rain','Blue',"What's Going On",'Pet Sounds','Illmatic','London Calling','The Miseducation of Lauryn Hill'];
const startCrate=()=>{const L=[...all.values()].filter(a=>a.listed);return{id:'start',name:'Start here',sub:'Classics',bg:'#ffcf3f',ink:'#241600',l:STARTS.map(t=>L.find(a=>a.title===t)).filter(Boolean)}};
// Home is the player. A record that was on is cued again, ready to play. From the Home button (keep) that includes the last one you had on.
function goHome(keep){if(box.open)box.close();const a=!on&&(rack||keep&&lastOn());if(a)return npOpen(a);oneView('now');scrollTo({top:0,behavior:'auto'})}
function goSearch(q){enter('store');oneView('browse');if(q){$('#q').value=q.slice(0,120);search(true)}scrollTo({top:0,behavior:'auto'})}
function bareUI(none){const bare=none&&ONE&&!PARTY&&!PROF;document.body.classList.toggle('idle',bare);$('#pickrec')?.remove();if(!bare||!all.size)return;
  $('#deck').insertAdjacentHTML('beforeend','<button type="button" id="pickrec">Pick a record</button>');$('#pickrec').onclick=e=>{e.stopPropagation();$('#bare input')?.focus()};
  if($('#bare'))return;const c=startCrate();
  $('.room').insertAdjacentHTML('beforeend',`<section id="bare" aria-label="Pick a record"><h2>Nothing on yet. What do you want to hear?</h2><div class="crates">${crateTile(c,c.l,'').replace('data-c="','data-start="')}</div><form class="bsearch" role="search"><input type="search" name="q" placeholder="Search albums or artists" aria-label="Search albums or artists" autocomplete="off" enterkeyhint="search"><button type="submit" class="btn">Search</button></form></section>`);
  $('#bare .crate').onclick=e=>{e.stopPropagation();oneCrate(startCrate())};$('#bare form').onsubmit=e=>{e.preventDefault();goSearch(e.target.q.value.trim())}}
