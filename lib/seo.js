// Search engines and AI tools: what the site says about itself in a form they read (schema.org, as JSON-LD).
// index.html carries the WebSite part in <script type="application/ld+json" id="ld">; pages a function builds swap it
// for the WebSite plus their own thing (an album, a profile). Only public facts go in: names, covers, years, the site's own words.
// robots.txt, sitemap.xml and llms.txt are in functions/, and use LIVE so preview addresses stay out of search.
export const HOME='https://goinggoldvinyl.com';
export const LIVE=u=>u.hostname==='goinggoldvinyl.com';
export const WEBSITE={'@type':'WebSite','@id':HOME+'/#site',name:'Going Gold Vinyl',alternateName:'GGV',url:HOME+'/',inLanguage:'en',
  description:'Your vinyl collection, made shareable. Connect Discogs, show off your records, follow friends, see what they\u2019re spinning, and find your next record.'};
// Swap the page's JSON-LD for the WebSite plus these. Safe inside a <script>: < is written as \u003c.
export const withLd=(h,...more)=>{const j=JSON.stringify({'@context':'https://schema.org','@graph':[WEBSITE,...more.filter(Boolean)]}).replace(/</g,'\\u003c');
  return h.replace(/<script type="application\/ld\+json" id="ld">[\s\S]*?<\/script>/,()=>`<script type="application/ld+json" id="ld">${j}</script>`)};
// An album page: the record, who made it, its cover and year. Only for records the site could name.
export const albumLd=(a,url,desc)=>a?.title?{'@type':'MusicAlbum','@id':url+'#album',name:a.title,url,
  byArtist:{'@type':'MusicGroup',name:a.artist},...a.year&&{datePublished:String(a.year)},...a.cover&&{image:a.cover},...desc&&{description:desc},isPartOf:{'@id':HOME+'/#site'}}:null;
// A public profile: who it belongs to (their Discogs name and picture, which they already show publicly on Discogs).
export const profileLd=(name,url,avatar)=>({'@type':'ProfilePage','@id':url+'#page',url,name:`${name} on Going Gold Vinyl`,isPartOf:{'@id':HOME+'/#site'},
  mainEntity:{'@type':'Person',name,alternateName:name,url,...avatar&&/^https:\/\//.test(avatar)&&{image:avatar}}});
