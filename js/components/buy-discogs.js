// Buy on Discogs: one button that opens an album's vinyl for sale on Discogs, in a new tab. Never hidden: every album page, every crate card (Crate Flip too) and under the record that's playing,
// owned or not (people buy another pressing or a replacement). Only a Spin Party guest view leaves it out.
// Where it goes: the master's sell list when we know the master (every pressing), else that one release's sell page, else a Discogs marketplace search.
// No affiliate links. The link is worked out again on tap, so a master found after the page drew (from the pressings look-up) still counts.
ICO.buy=SV('<path d="M5 8h14l-1.2 11.5H6.2z"/><path d="M9 10V6.5a3 3 0 0 1 6 0V10"/>');
const buyHref=a=>{const m=+(a.master||a.umaster||PRESS.get(pkey(a))?.master)||0,r=+(a.wid||a.urel||a.rid)||0;
  return m?`https://www.discogs.com/sell/list?master_id=${m}&format=Vinyl`:r?`https://www.discogs.com/sell/release/${r}`:'https://www.discogs.com/sell/list?format=Vinyl&q='+encodeURIComponent(`${a.artist} ${a.title}`)};
const buyBtn=(a,short)=>PARTY||!a?'':`<a class="cab buy" data-buy="${esc(a.id)}" href="${esc(buyHref(a))}" target="_blank" rel="noopener" title="See it for sale on Discogs" aria-label="Buy on Discogs">${ICO.buy}<span>${short?'Buy':'Buy on Discogs'}</span></a>`;
document.addEventListener('click',e=>{const b=e.target.closest('a[data-buy]');if(!b)return;const a=b.closest('#recv')?._a||all.get(b.dataset.buy);if(a)b.href=buyHref(a)},true);
