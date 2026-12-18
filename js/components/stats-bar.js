// Stats bar: three counts in a row, like the top of a social profile. Records, Followers, Following.
// Used at the top of your Library and on every profile (yours and other people's). Each count is a link when it has somewhere to go.
// Records is the Discogs collection size (records owned). Followers only counts public profiles, because a private profile can
// follow people without anyone being told. Following on your own bar is everyone you follow; on someone else's, public profiles only.
// statsBar([[n, label, href or ''], ...], name) -> HTML. A null count shows a dash (not known, e.g. a private Discogs collection).
const statsBar=(l,who='')=>`<nav class="stb" aria-label="${esc(who?who+"'s counts":'Your counts')}">${l.map(([n,t,h,r])=>{const v=n==null?'–':Number(n).toLocaleString(),i=`<b>${v}</b><span>${esc(t)}</span>`;
  return h?`<a class="stc" href="${esc(h)}">${i}</a>`:r?`<button type="button" class="stc" data-stgo="${esc(r)}">${i}</button>`:`<span class="stc">${i}</span>`}).join('')}</nav>`;
// Your own bar: on the Library and on your own profile. Following opens the Friends page, Followers its Followers list.
const myStats=()=>statsBar([[mine.length,mine.length===1?'record':'records',''],[FR.me?FR.me.followers?.length??0:null,(FR.me?.followers?.length===1)?'follower':'followers','/followers'],[FR.me?FR.me.following?.length??0:null,'following','/friends']]);
// A count that opens a page on this one (Records -> Library on a profile).
document.addEventListener('click',e=>{const b=e.target.closest('[data-stgo]');if(!b)return;e.preventDefault();enter(b.dataset.stgo);if(ONE)oneView('browse');scrollTo({top:0,behavior:'auto'})});
