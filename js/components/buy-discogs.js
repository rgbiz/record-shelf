// Buy or Sell on Discogs: one button, always there, that opens Discogs in a new tab. Every album page, every crate card (Crate Flip too) and under the record that's playing.
// Records you don't own get Buy on Discogs: the master's sell list when we know the master (every pressing), else that one release's sell page, else a Discogs vinyl marketplace search.
// Records you own get Sell on Discogs: Discogs' Sell a copy form for your copy's release (sell/post/<release>), else a Discogs search for the album so you can pick your pressing there.
// It only opens Discogs: nothing is listed, bought or changed here. No affiliate links. Only a Needle Drop guest view leaves it out.
// The link is worked out again on tap, so a master found after the page drew (from the pressings look-up) still counts.
ICO.buy=SV('<path d="M5 8h14l-1.2 11.5H6.2z"/><path d="M9 10V6.5a3 3 0 0 1 6 0V10"/>');
ICO.sell=SV('<path d="M3 12.5V4h8.5l9 9-8.5 8.5z"/><circle cx="7.5" cy="8.5" r="1.3"/>');
// Test mode's made-up shelf uses fake Discogs ids from 900000 up (see fakeRows in core/start.js); those pages don't exist, so treat them as unknown.
const dgId=n=>(n=+n||0)&&TEST&&n>=9e5&&n<901e3?0:n;
const buyHref=a=>{const m=dgId(a.master||a.umaster||PRESS.get(pkey(a))?.master),r=dgId(a.wid||a.urel||a.rid),q=encodeURIComponent(`${a.artist} ${a.title}`);
  if(youOwn(a)){const own=dgId(elsewhere()?yourRow(a)?.id:a.rid||a.urel);return own?`https://www.discogs.com/sell/post/${own}`:`https://www.discogs.com/search/?type=release&format_exact=Vinyl&q=${q}`}
  return m?`https://www.discogs.com/sell/list?master_id=${m}&format=Vinyl`:r?`https://www.discogs.com/sell/release/${r}`:'https://www.discogs.com/sell/list?format=Vinyl&q='+q};
const buyBtn=(a,short)=>{if(PARTY||!a)return'';const s=youOwn(a),t=s?'Sell on Discogs':'Buy on Discogs';
  return`<a class="cab buy${s?' sell':''}" data-buy="${esc(a.id)}" href="${esc(buyHref(a))}" target="_blank" rel="noopener" title="${s?'List your copy for sale on Discogs':'See it for sale on Discogs'}" aria-label="${t}">${ICO[s?'sell':'buy']}<span>${short?(s?'Sell':'Buy'):t}</span></a>`};
document.addEventListener('click',e=>{const b=e.target.closest('a[data-buy]');if(!b)return;const a=b.closest('#recv')?._a||all.get(b.dataset.buy);if(a)b.href=buyHref(a)},true);
