// The menu (Rob, Dec 20): five tabs, Home, Search, Library, Collect and Together, and at most one row of chips inside a page.
// Nothing is reachable from two spots: Search is the old Record store, Hunting lives inside My wall, Hauls is Together > You,
// and who you follow and who follows you is Together > Friends. Snap your shelf and Scan barcode sit in Library and Search
// (and the phone menu), not in the top bar on a computer, so the save icon and Turntable or Spotify keep their room.
// The page title is the tab's name, with the chips under it. Library's chips carry their counts, so records start right below.
// Loads before js/home/boot.js, which draws the tabs from ONE_NAV.
const GROUPN={browse:'Home',find:'Search',crates:'Library',collect:'Collect',listen:'Together'};
if(ONE&&!PARTY){
  const lib=[['crates','Own'],['wish','Want'],['digital','Digital']];
  if(PROF)NAVC=lib;else TABS.crates=lib;
  TABS.find=[['store','Search']];
  TABS.collect=[['badges','My wall'],['cl-legends','Legends'],['cl-runs','Runs'],['cl-plat','Grail']];
  delete TABS.wall;
  TABS.listen=[['feed','Activity'],['hauls','You'],['friends','Friends'],['party','Needle Drop']];
  NAVI.find='<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21"/>';NAVI.collect=NAVI.wall;
  ONE_NAV.splice(0,ONE_NAV.length,['browse','Home'],['find','Search'],['crates','Library'],['collect','Collect'],['listen','Together']);
}
// The chip a tab opens on when you haven't picked one yet. Collect opens on My wall once you're signed in or have records, and on Legends before that.
const navFirst=t=>t==='collect'&&!me&&!mine.length?'cl-legends':TABS[t][0][0];
// Library's counts, inside its chips: Own 214, Want 38, Digital 120. A chip with nothing in it shows no number.
function chipN(k){if(!ONE||PARTY||PROF||homeOf(room)!=='crates')return'';let n=0;try{n=k==='crates'?mine.length:k==='wish'?[...all.values()].filter(a=>a.want&&!a.owned).length:k==='digital'?new Set(dgCrates().flatMap(c=>c.l.map(a=>a.id))).size:0}catch{n=0}return n?`<i class="cn">${n.toLocaleString()}</i>`:''}
// Together > Friends, signed in: who you follow, then who follows you, one list under the other. No switch between them (Rob, Dec 20: no levels).
function frBoth(F,FL,BL,NF){
  const fol=FL.length?`<div class="frg">${FL.map(f=>{const both=F.some(x=>x.name===f.name);return frTile(f,'',(NF.has(f.name)?'New follower · ':'')+(both?'You follow each other':'Follows you'),both?['rm','blk']:['back','rm','blk'])}).join('')}</div>`:`<p class="note">No followers yet. Share your profile and friends can follow you. People with private profiles don't show up here.</p>`;
  const ing=F.length?`<div class="frg">${F.map(f=>frTile(f,'',undefined,['unf'])).join('')}</div>`:`<p class="note">You're not following anyone yet. Ask a friend for their profile link, or look them up above.</p>`;
  return`<h3>Following <i>${F.length}</i></h3>${ing}<h3 class="frtab" id="frfol">Followers <i>${FL.length}</i>${NF.size?` <b class="pbn tb">${NF.size}</b>`:''}</h3>${fol}${BL.length?`<h3>Blocked <i>${BL.length}</i></h3><div class="frg">${BL.map(f=>frTile(f,'','Blocked. Unblock to let them follow you again.',['unb'])).join('')}</div>`:''}`}
