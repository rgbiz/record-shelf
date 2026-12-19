// Your own status on a record, wherever you are.
// On someone else's profile the crates on the page are theirs, so a record there reads as owned because they own it.
// Your own buttons and words (Owned, Want it, On wish list, On your shelf, Buy or Sell) go by your shelf instead:
// your Discogs collection and wish list, plus the records from your finished hauls. What's in Unsaved works the same as anywhere.
// Rob, Dec 19: on a friend's crate her records showed as his, so he couldn't tap Want it.
// Your shelf is the same copy You & them compares with (components/you-and.js): this tab's copy if you were just on it, or the newest 500 from Discogs.
// Nothing is sent or kept. Until your shelf is in, a record reads as not yours yet, and the page redraws once it lands.
const elsewhere=()=>PROF&&!!guest&&guest!==me;
const MS={stamp:'',have:new Set(),want:new Set(),rows:new Map()};
function msSets(){if(!elsewhere())return null;if(me&&(YA.of!==me||!YA.st))setTimeout(yaLoad);
  const H=(hauls()||[]).filter(h=>h?.st==='in'),ok=YA.of===me&&YA.st==='ok',stamp=[me,ok,YA.have.length,YA.want.length,H.length].join('|');
  if(MS.stamp!==stamp){const have=ok?YA.have:[],want=ok?YA.want:[];MS.have=yaKeys(have);MS.want=yaKeys(want);MS.rows=new Map();
    for(const r of have)if(r?.artist&&r?.title)for(const k of keys(r))if(!MS.rows.has(k))MS.rows.set(k,r);
    for(const h of H)for(const p of h.ps||[])if(p?.artist&&p?.title){const w=(h.kind?.[p.id]||p.kind)==='want';for(const k of keys(p))(w?MS.want:MS.have).add(k)}
    MS.stamp=stamp}return MS}
const msHit=(S,a)=>keys(a).some(k=>S.has(k));
// Owned by you, and on your wish list. A record you own never counts as wanted too.
const youOwn=a=>{if(!a)return false;const s=msSets();return s?msHit(s.have,a):!!a.owned};
const youWant=a=>{if(!a)return false;const s=msSets();return s?!msHit(s.have,a)&&msHit(s.want,a):!!a.want};
// Your copy's Discogs row, for Sell on Discogs on someone else's page.
const yourRow=a=>{const s=msSets();if(!s||!a)return null;for(const k of keys(a))if(s.rows.has(k))return s.rows.get(k);return null};
// The small line under a record's name: yours, or on the shelf you're looking at.
const shelfLine=a=>youOwn(a)?'<small class="io">On your shelf</small>':elsewhere()&&a?.owned?`<small class="io">On ${esc(guest)}'s shelf</small>`:'';
// Once your shelf lands, whatever's open redraws with your status.
function msRedraw(){if(!elsewhere())return;try{recDraw()}catch{}try{if(box.open&&cur)show(cur,true)}catch{}try{oneInfo()}catch{}try{if(on)$('#ny').hidden=youOwn(on)}catch{}}
