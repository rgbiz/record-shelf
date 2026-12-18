// /robots.txt: search engines and AI tools (ChatGPT, Claude, Perplexity, Gemini and the rest) are all welcome on the public pages.
// They're kept out of the API, sign-in, and each person's own pages (Unsaved, Hauls, settings, their own library and lists).
// Preview addresses tell every crawler to stay out, so only goinggoldvinyl.com is ever listed.
import {HOME,LIVE} from '../lib/seo.js';
export const PRIVATE=['/api/','/auth/','/unsaved','/pile','/hauls','/settings','/library','/digital','/wishlist','/certified','/hunting','/taste','/activity','/radio','/party','/p/','/followers','/*?party=','/*?login='];
export function onRequestGet({request}){const u=new URL(request.url);
  const body=LIVE(u)?['# Going Gold Vinyl: share your record collection. A plain summary for AI tools is at /llms.txt.','User-agent: *','Allow: /',...PRIVATE.map(p=>'Disallow: '+p),'',`Sitemap: ${HOME}/sitemap.xml`,'']:['# A preview of Going Gold Vinyl. The real site is '+HOME,'User-agent: *','Disallow: /',''];
  return new Response(body.join('\n'),{headers:{'content-type':'text/plain; charset=utf-8','cache-control':'public, max-age=3600','x-content-type-options':'nosniff'}})}
