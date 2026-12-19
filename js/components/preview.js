// A 30-second Apple Music clip of an album's best-known song (same lookup as Home's feed, which can share it: it fills a.prev and a.prevAt).
// a.prev is '' when Apple has none. a.prevAt is the album's Apple Music page, for the credit link.
async function prevOf(a){if(a.prev!==undefined)return a.prev;try{const h=a.hear||a,ap=await appleOf(a),l=await apple('search?entity=song&limit=25&term='+encodeURIComponent(h.artist+' '+h.title.replace(/\(.*?\)/g,'')));
    const t=l.find(t=>t.previewUrl&&ap&&t.collectionId==ap)||l.find(t=>t.previewUrl&&by(h,t.artistName)&&titled(h,t.collectionName.replace(/ - (Single|EP)$/,'')));a.prev=t?.previewUrl||'';const u=t?.collectionViewUrl||t?.trackViewUrl||'';if(/^https:\/\/music\.apple\.com\//.test(u))a.prevAt=u.split('?')[0]}catch{return''}return a.prev}
