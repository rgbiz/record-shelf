// One album from a name: an artist and a title, and sometimes its exact Discogs pressing.
// Shopping mode (a scanned barcode) and Search (a pasted link) both use it, so a record found either way opens the same album page.
// The album is looked up the way Search does, Spotify first so it plays, then Apple's catalog. When no streaming service has it,
// it's still a Discogs album you can own or want. A known pressing rides along, so Own it saves exactly the copy in your hand.
const dgArtist=s=>String(s||'').replace(/\s\(\d+\)$/,'').replace(/\*$/,'').trim();
// Discogs names a release "Artist - Title".
const dgSplit=t=>{const[n,...r]=String(t||'').split(' - ');return{artist:dgArtist(n),title:r.join(' - ').trim()||String(t||'').trim()}};
// Same artist, and the same album once edition words like "(Deluxe Edition)" are set aside. "Red" and "Red (Taylor's Version)" stay apart.
const sameAlbum=(x,y)=>same(String(x.artist).split(', ')[0],y.artist)&&mxCore(mxCut(x.title)||x.title)===mxCore(mxCut(y.title)||y.title)&&mxDiff(x.title)===mxDiff(y.title);
async function albumFrom(x){const t=mxCut(x.title)||x.title;let a=null;
  try{const r=await fetch('/api/albums?v=2&q='+encodeURIComponent(mxQ(x.artist+' '+t)));const d=r.ok?await r.json():null,l=[...d?.albums||[],...d?.off||[]].filter(y=>y.artist&&y.title),hit=l.find(y=>sameAlbum(y,x));if(hit)a=stockX(hit)}catch{}
  if(!a)try{const l=await apple('search?entity=album&limit=15&term='+encodeURIComponent(x.artist+' '+t)),hit=l.find(r=>r.collectionId&&sameAlbum({artist:r.artistName,title:r.collectionName.replace(/ - (Single|EP)$/,'')},x));if(hit)a=stock(hit)}catch{}
  // Nobody streams it: a Discogs album, named the way Discogs names it.
  if(!a)a=stockX({artist:x.artist,title:x.title,year:+x.year||null,cover:x.cover||'',discogs:x.master||x.rel||norm(x.artist+' '+x.title).replace(/ /g,'-')});
  if(!a.cover&&x.cover)a.cover=x.cover;if(!a.year&&+x.year)a.year=+x.year;
  if(x.rel){a.urel=+x.rel;a.upick=true;a.vers=undefined;if(x.pname)a.uname=x.pname}if(x.master)a.umaster=+x.master;if(x.ubc&&!x.rel)a.ubc=String(x.ubc);
  return a}
