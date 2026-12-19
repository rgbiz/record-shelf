// Claim this shelf: on the profile of someone who hasn't joined. Their records are read live from Discogs in the visitor's
// browser and kept nowhere, so the page is only a lookup. Claiming is signing in with Discogs as that name, which makes the profile.
// Extra rows can plug in below the prompt (You & them, records in common) by adding a function to CLAIMX that returns HTML.
const CLAIMX=[];
const claimCard=n=>{const s=ownP(),go=signin('/u/'+encodeURIComponent(n)),more=CLAIMX.map(f=>{try{return f(n)||''}catch{return''}}).join('');
  if(s)return'';
  return`<section class="clm" aria-label="Claim this shelf"><div class="clmt"><b>${me?`${esc(n)} isn't on Going Gold Vinyl yet`:'Is this your shelf?'}</b><small>${me?`This is their public Discogs shelf, read live and kept nowhere. If it's yours, sign out and claim it.`:`${esc(n)}'s records are read live from Discogs, right in your browser. Going Gold Vinyl keeps nothing until the shelf is claimed.`}</small></div>${me?'':live||TEST?`<a class="btn clmb" href="${esc(go)}">Claim this shelf</a><p class="fine">Signs you in with Discogs as ${esc(n)}. Nothing on Discogs changes.</p>`:''}${more}</section>`};
// Signing in is joining: anyone signed in gets a profile row (just their name), so friends can find and follow them.
// On your own shelf, that's the moment it's claimed.
// Joining also makes you and the founder follow each other: your lists are read again so the Friends badge and lists show it right away.
async function claimDone(){if(!me||TEST||FR.me?.joined!==false)return;try{const r=await fapi('PUT','me',{});FR.me.joined=true;if(r.met)fapi('GET','me').then(p=>{FR.me=p;if(typeof tabBadges==='function')tabBadges();if(room==='friends')rooms.friends();setTimeout(()=>shToast(`You and ${r.met} follow each other now. ${r.met} started Going Gold Vinyl.`),ownP()?5000:1500)}).catch(()=>{});if(ownP()&&FR.prof?.joined===false){FR.prof.joined=true;setTimeout(()=>shToast("Shelf claimed. This is your profile now, and friends can follow you."),1200);rooms[room]?.()}}catch{}}
