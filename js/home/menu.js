// The menu (Rob, Dec 20 and 21): six tabs, Home (the player), Discover, Search, Library, Collect and Together, and at most one row of chips inside a page.
// Nothing is reachable from two spots: Search is the old Record store, Hunting lives inside My wall, Hauls is Together > You,
// and who you follow and who follows you is Together > Friends. Snap your shelf and Scan barcode sit in Library and Search
// (and the phone menu), not in the top bar on a computer, so the save icon and Turntable or Spotify keep their room.
// The page title is the tab's name, with the chips under it. Library's chips carry their counts, so records start right below.
// Loads before js/home/boot.js, which draws the tabs from ONE_NAV.
const GROUPN={browse:'Discover',find:'Search',crates:'Library',collect:'Collect',listen:'Together'};
if(ONE&&!PARTY){
  const lib=[['crates','Own'],['wish','Want'],['digital','Digital']];
  if(PROF)NAVC=lib;else TABS.crates=lib;
  TABS.find=[['store','Search']];
  TABS.collect=[['badges','My wall'],['cl-legends','Legends'],['cl-runs','Runs'],['cl-plat','Grail']];
  delete TABS.wall;
  TABS.listen=[['feed','Activity'],['hauls','You'],['friends','Friends'],['party','Needle Drop']];
  NAVI.find='<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21"/>';NAVI.collect=NAVI.wall;
  NAVI.home=NAVI.browse;NAVI.browse='<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>';
  ONE_NAV.splice(0,ONE_NAV.length,['home','Home'],['browse','Discover'],['find','Search'],['crates','Library'],['collect','Collect'],['listen','Together']);
}
// The chip a tab opens on when you haven't picked one yet. Collect opens on My wall once you're signed in or have records, and on Legends before that.
const navFirst=t=>t==='collect'&&!me&&!mine.length?'cl-legends':TABS[t][0][0];
// Library's counts, inside its chips: Own 214, Want 38, Digital 120. A chip with nothing in it shows no number.
function chipN(k){if(!ONE||PARTY||PROF||homeOf(room)!=='crates')return'';let n=0;try{n=k==='crates'?mine.length:k==='wish'?[...all.values()].filter(a=>a.want&&!a.owned).length:k==='digital'?new Set(dgCrates().flatMap(c=>c.l.map(a=>a.id))).size:0}catch{n=0}return n?`<i class="cn">${n.toLocaleString()}</i>`:''}
