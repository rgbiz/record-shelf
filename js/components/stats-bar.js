// Stats bar: three counts in a row, like the top of a social profile. Records, Followers, Following.
// Used at the top of your Library and on every profile (yours and other people's). Each count is a link when it has somewhere to go.
// Records is the Discogs collection size (records owned). Followers only counts public profiles, because a private profile can
// follow people without anyone being told. Following on your own bar is everyone you follow; on someone else's, public profiles only.
// statsBar([[n, label, href or ''], ...], name) -> HTML. A null count shows a dash (not known, e.g. a private Discogs collection).
const statsBar=(l,who='')=>`<nav class="stb" aria-label="${esc(who?who+"'s counts":'Your counts')}">${l.map(([n,t,h,r])=>{const v=n==null?'–':Number(n).toLocaleString(),i=`<b>${v}</b><span>${esc(t)}</span>`;
  return h?`<a class="stc" href="${esc(h)}"${r?` data-stgo="${esc(r)}"`:''}>${i}</a>`:r?`<button type="button" class="stc" data-stgo="${esc(r)}">${i}</button>`:`<span class="stc">${i}</span>`}).join('')}</nav>`;
// Your own bar: on the Library and on your own profile. Following opens the Friends page, Followers its Followers list.
const myStats=()=>statsBar([[mine.length,mine.length===1?'record':'records',''],[FR.me?FR.me.followers?.length??0:null,(FR.me?.followers?.length===1)?'follower':'followers','/followers','friends:followers'],[FR.me?FR.me.following?.length??0:null,'following','/friends','friends:']]);
// A count that opens a page here without reloading: Records -> their Library, a list -> that list ("room:list" for the Friends page).
// On someone's profile, Following and Followers on your own bar are full links: those pages belong to your home, not theirs.
document.addEventListener('click',e=>{const b=e.target.closest('[data-stgo]');if(!b||e.metaKey||e.ctrlKey||e.shiftKey)return;const[r,t]=b.dataset.stgo.split(':');if(PROF&&r==='friends')return;e.preventDefault();if(t!==undefined){FRTAB=t;FR.jump=1}scrollTo({top:0,behavior:'auto'});enter(r);if(ONE)oneView('browse')});
