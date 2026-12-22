// /og/cover?u=<album cover>: an album's link-card picture. The square cover sits in the middle of a 1200x630 frame in the
// site's red, with the logo in the corner, so Slack's small square shows the whole cover and the wide view shows it framed.
// Cloudflare's image resizing draws it (fit "pad"). If resizing isn't available or fails, the plain cover is used instead.
// Only covers from Spotify, Apple and Discogs are accepted, so this can't be used to fetch anything else.
const OK=/^https:\/\/(i\.scdn\.co\/image\/\w{20,80}|[\w-]+\.mzstatic\.com\/[\w\/.,%=-]{1,400}\.(jpe?g|png|webp)|i\.discogs\.com\/[\w\/.,%=-]{1,400})$/;
export async function onRequestGet({request}){const u=new URL(request.url),src=(u.searchParams.get('u')||'').slice(0,500);
  if(!OK.test(src))return new Response('not a cover',{status:400});
  // With &now (a Now Playing link), the picture is the turntable card with this cover on it instead.
  const now=u.searchParams.has('now');
  try{const r=await fetch(now?new URL('/img/now-card.png?v=1',u.origin).href:src,{cf:{image:now?{width:1200,height:630,format:'jpeg',quality:85,draw:[{url:src,width:370,height:370,left:790,top:150,fit:'cover'}]}:{width:1200,height:630,fit:'pad',background:'#e8391f',format:'jpeg',quality:85,
      draw:[{url:new URL('/img/logo-card.png?v=1',u.origin).href,width:84,height:84,bottom:24,right:24}]}}});
    if(r.ok&&/^image\//.test(r.headers.get('content-type')||'')&&!/err=/.test(r.headers.get('cf-resized')||''))
      return new Response(r.body,{headers:{'content-type':r.headers.get('content-type'),'cache-control':'public, max-age=604800','x-content-type-options':'nosniff','x-cover':'framed'}})}catch(e){console.log('cover frame: '+e.message)}
  return new Response(null,{status:302,headers:{location:src,'cache-control':'public, max-age=3600'}})}
// The address of an album's framed picture, for its link card.
export const framed=(u,cover)=>`${u.origin}/og/cover?u=${encodeURIComponent(cover)}`;
export const playing=(u,cover)=>framed(u,cover)+'&now';
