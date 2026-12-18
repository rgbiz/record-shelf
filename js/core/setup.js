// Which page this is: preview, test mode, a friend's shelf, a profile.
// The one layout everywhere. Spin Party pages (?party= and /p/) still run on the older party screens.
const PREVIEW=/\.pages\.dev$/.test(location.hostname)&&!/[?&]party=/.test(location.search)&&!location.pathname.startsWith('/p/');
const HOMET='Going Gold Vinyl: share your record collection';const ONE=!/[?&]party=/.test(location.search)&&!location.pathname.startsWith('/p/');try{localStorage.removeItem('going-gold.home')}catch{}
// Previews only: pretend to be a signed-out visitor, a new member with nothing on the shelf, or a member with crates, or switch to "My Discogs" to sign in for real (the preview has its own D1, never the live one).
const QTEST=PREVIEW?{expired:'login',busy:'busy'}[new URLSearchParams(location.search).get('test')]:'';if(QTEST)SAFE.set('going-gold.test','new');
const TMODE=PREVIEW?SAFE.get('going-gold.test')||'out':'',TEST=TMODE==='real'?'':TMODE;
// Whose records are in the crates: a link with ?shelf=name, or the Discogs name saved in this browser. Nobody means empty crates.
const PARTY=(new URLSearchParams(location.search).get('party')||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);
const SHELF='going-gold.discogs',asName=x=>String(x||'').trim().replace(/^.*discogs\.com\/user\/([^/?#]+).*$/i,'$1').toLowerCase();const UPATH=(()=>{try{const m=/^\/u\/([^/]{1,120})/.exec(location.pathname);return m?asName(decodeURIComponent(m[1])):''}catch{return''}})();let guest=asName(new URLSearchParams(location.search).get('shelf')||UPATH),shelf=guest||asName(PARTY?'':SAFE.get(SHELF));
if(guest&&!/^[\w.-]{1,40}$/.test(guest))guest=shelf='';
// A friend's profile is the whole site in their crates, at /u/their-name. Their Library, Digital, Activity, Certified and Hunting are the tabs.
const PROF=ONE&&!PARTY&&!!guest,UB=PROF?'/u/'+encodeURIComponent(guest):'';
let said='',dgStale=false;const oops=(code,wait)=>Object.assign(Error(code),{code,wait});
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),rand=()=>b64(crypto.getRandomValues(new Uint8Array(12)));
