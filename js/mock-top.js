/* THROWAWAY MOCK: moves Share and the crown to the top of the page and drops the collapse button. */
(()=>{const move=()=>{const room=document.querySelector('.room'),h=document.querySelector('#nhd');if(!room||!h)return;const s=h.querySelector('.nside');if(s){document.querySelector('#mrow')?.remove();s.id='mrow';s.querySelector('.nback')?.remove();room.prepend(s)}else if(!h.children.length)document.querySelector('#mrow')?.remove()};
new MutationObserver(move).observe(document.body,{subtree:true,childList:true});move()})();
