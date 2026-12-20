// The front door at the plain domain. Signed-in people (the sign-in cookie is there) get the app, the same as before, and so does
// any visit with a query, because sign-in and other app steps come back to "/?...". Everyone else, Google and link previews
// included, gets the About page. /about always shows it too, and it tells Google the plain domain is the main copy.
export async function onRequest({request:q,env,next}){
  if(q.method!=='GET'&&q.method!=='HEAD')return next();
  const u=new URL(q.url);
  if(/(?:^|;\s*)__Host-gg=/.test(q.headers.get('cookie')||'')||u.search)return withVary(await next());
  const r=await env.ASSETS.fetch(new URL('/about',u),{method:q.method});
  return r.ok?withVary(r):withVary(await next());
}
const withVary=r=>{const h=new Headers(r.headers);h.append('vary','Cookie');return new Response(r.body,{status:r.status,statusText:r.statusText,headers:h})};
