// Security headers for every page. Static files get them from /_headers; pages a function builds (/u/, /a/, /album/, /unbox) add these.
// Keep the two lists the same: scripts/check.mjs compares them.
// No other site may show Going Gold inside a frame, plugins are off, the page can't be re-pointed at another base address,
// and browsers stick to https. Camera, microphone, location and payments are switched off; autoplay and DRM are left alone because the Spotify player needs them.
export const SECURITY={
  'content-security-policy':"frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'; upgrade-insecure-requests",
  'x-frame-options':'DENY',
  'x-content-type-options':'nosniff',
  'referrer-policy':'strict-origin-when-cross-origin',
  'permissions-policy':'camera=(self), microphone=(), geolocation=(), payment=(), usb=()',
  'strict-transport-security':'max-age=31536000'
};
// The same page an asset fetch returned, with the security headers added.
export const secure=r=>{const h=new Headers(r.headers);for(const[k,v]of Object.entries(SECURITY))h.set(k,v);return new Response(r.body,{status:r.status,statusText:r.statusText,headers:h})};
