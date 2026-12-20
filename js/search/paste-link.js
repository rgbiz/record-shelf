// Paste a link into Search: a record you bought online, or one a friend sent. The album opens when the link says exactly which one it is
// (Discogs, Spotify, Apple Music). Amazon, eBay and other shops don't let other sites read their pages, so the album's words are read out of
// the link itself and the best matches show, to tap. A short link, or one that's only a number, has no words: it says so plainly.
const LJUNK=/^(vinyl|lps?|\d?lp|records?|albums?|new|sealed|brand|edition|limited|ltd|colou?red|colou?r|gram|\d+g|reissue|remaster(ed)?|deluxe|import|exclusive|dp|gp|product|itm|ref|sr|release|master|music|us|uk|official|store|shop|buy|sale|shipping|mint|nm|vg|used|cd|vinilo|disque|schallplatte)$/i;
const linkWords=s=>String(s||'').replace(/\.(html?|aspx?|php)$/i,'').split(/[-_+\s]+/).map(w=>w.replace(/[^\p{L}\p{N}'’&]/gu,'')).filter(w=>w&&!LJUNK.test(w)&&!/^\d+$/.test(w)&&!/^b0[0-9a-z]{8}$/i.test(w)&&!/^id\d+$/i.test(w)).slice(0,10).join(' ');
// The part of a shop's address that names the item: the longest piece with words joined by dashes.
const slugOf=l=>l.filter(x=>/[a-z].*[-_+].*[a-z]/i.test(x)&&!/^\d+$/.test(x)).sort((a,b)=>b.length-a.length)[0]||'';
function pasteOf(raw){let u;try{u=new URL(/^https?:\/\//i.test(raw)?raw:'https://'+raw)}catch{return null}if(!/\.[a-z]{2,}$/i.test(u.hostname))return null;
  const h=u.hostname.toLowerCase().replace(/^(www|m)\./,''),seg=u.pathname.split('/').filter(Boolean).map(x=>{try{return decodeURIComponent(x)}catch{return x}}),at=re=>seg.findIndex(x=>re.test(x));
  if(/(^|\.)discogs\.com$/.test(h)){const i=at(/^(release|master)s?$/i),m=i>=0&&/^(\d+)(?:-(.*))?$/.exec(seg[i+1]||'');
    if(m)return{site:'Discogs',dg:/^master/i.test(seg[i])?'master':'release',id:+m[1],words:linkWords(m[2]||(i>0?seg[i-1]:''))};return{site:'Discogs',words:linkWords(slugOf(seg))}}
  if(h==='open.spotify.com'){const i=at(/^album$/i),id=seg[i+1]||'';return{site:'Spotify',...i>=0&&/^[A-Za-z0-9]{22}$/.test(id)?{spotify:id}:{}}}
  if(/(^|\.)apple\.com$/.test(h)){const i=at(/^album$/i),id=i>=0?(seg.slice(i+1).reverse().find(x=>/^(id)?\d+$/.test(x))||'').replace(/^id/,''):'';return{site:'Apple Music',...id?{apple:+id}:{},words:linkWords(i>=0&&seg[i+1]&&!/^(id)?\d+$/.test(seg[i+1])?seg[i+1]:'')}}
  const site=/(^|\.)amazon\.|^(a\.co|amzn\.to)$/.test(h)?'Amazon':/(^|\.)ebay\.|^ebay\.us$/.test(h)?'eBay':h;
  // Amazon puts the item's name just before /dp/; eBay just after /itm/.
  const dp=at(/^(dp|gp)$/i),it=at(/^itm$/i),name=dp>0?seg[dp-1]:it>=0&&seg[it+1]&&!/^\d+$/.test(seg[it+1])?seg[it+1]:slugOf(seg);
  return{site,words:linkWords(name)}}
const looksLink=s=>/^https?:\/\/\S+$/i.test(s)||/^(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)+\/\S*$/i.test(s);
// One line at the top of the results, saying what the link turned into.
function linkNote(t,warn){if(!$('#far')){tone();body('<h2 class="sr">Search</h2><div class="hits"><div id="loc"></div><div id="far"></div></div>')}let p=$('#plink');if(!p){p=document.createElement('p');p.id='plink';$('#far').parentNode.prepend(p)}p.textContent=t;p.classList.toggle('warn',!!warn)}
let linkAt='';
function linkTry(raw){if(!looksLink(raw))return false;const L=pasteOf(raw);if(!L)return false;if(raw!==linkAt){linkAt=raw;linkGo(L)}return true}
async function linkGo(L){const n=++asked;clearTimeout(timer);linkNote(`Reading your ${L.site} link…`);let a=null;
  try{if(L.spotify){const r=await fetch('/api/albums?v=2&spotify='+L.spotify),x=r.ok?(await r.json()).albums?.[0]:null;if(x)a=stockX(x)}
    else if(L.apple){const x=(await apple('lookup?entity=album&id='+L.apple)).find(r=>r.wrapperType==='collection');if(x)a=await albumFrom({artist:x.artistName,title:x.collectionName.replace(/ - (Single|EP)$/,''),year:String(x.releaseDate||'').slice(0,4),cover:(x.artworkUrl100||'').replace('100x100','600x600')})}
    else if(L.dg&&me&&(!TEST||TEST==='real')){const d=await ds(L.dg,{id:L.id}),artist=dgArtist(d.artists?.[0]?.name);if(artist&&d.title)a=await albumFrom({artist,title:d.title,year:d.year,cover:d.images?.[0]?.uri||'',...L.dg==='release'?{rel:L.id,master:d.master_id||0,pname:[d.year||'',d.country,dgArtist(d.labels?.[0]?.name)].filter(Boolean).join(' · ')}:{master:L.id}})}}
  catch(e){console.warn(e)}
  if(n!==asked)return;const q=$('#q');
  if(a){q.value=a.artist+' '+a.title;linkAt='';search(true);linkNote(`Opened ${a.title} from your ${L.site} link.`);return recOpen(a)}
  if(L.words){q.value=L.words;linkAt='';search(true);return linkNote(`We can't open ${L.site} pages, so we read the words in your link: “${L.words}”. Tap the right one below.`)}
  linkNote(`That ${L.site} link doesn't say which album it is (short links and some shop links are only a number). Type the album or artist name instead.`,1)}
