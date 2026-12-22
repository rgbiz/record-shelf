/* THROWAWAY MOCK: moves Share and the crown to the top of the page and drops the collapse button. */
(()=>{const move=()=>{const room=document.querySelector('.room'),h=document.querySelector('#nhd');if(!room||!h)return;const s=h.querySelector('.nside');if(s){document.querySelector('#mrow')?.remove();s.id='mrow';s.querySelector('.nback')?.remove();room.prepend(s)}else if(!h.children.length)document.querySelector('#mrow')?.remove()};
new MutationObserver(move).observe(document.body,{subtree:true,childList:true});move()})();
/* THROWAWAY MOCK: the song list above About this record. ?discogs=1 shows it split by side; the A/B split is typed in for Kind of Blue. */
(()=>{const split=/discogs=1/.test(performance.getEntriesByType('navigation')[0]?.name||''),FALL=['So What','Freddie Freeloader','Blue in Green','All Blues','Flamenco Sketches'].map(name=>({name,ms:0}));let busy=false;
const draw=async()=>{const about=document.querySelector('#info .mcard:not(#msongs)');if(!about||document.querySelector('#msongs')||busy||!rack)return;busy=true;let l=[];try{l=(await facts(rack)).spotify?.tracks||[]}catch{}if(!l.length)l=FALL;busy=false;
const at=document.querySelector('#info .mcard:not(#msongs)');if(!at||document.querySelector('#msongs'))return;const li=(x,p)=>`<li${p?` data-p="${p}"`:''}><span>${esc(x.name.replace(/\s*\(feat\.[^)]*\)/i,''))}</span>${x.ms?`<small>${mmss(x.ms)}</small>`:''}</li>`,ms=l.reduce((t,x)=>t+(x.ms||0),0);
const side=(n,part)=>`<div><h4>Side ${n}</h4><ol class="itl">${part.map((x,i)=>li(x,n+(i+1))).join('')}</ol></div>`;
const c=document.createElement('div');c.id='msongs';c.className='mcard';c.innerHTML=`<h3>Songs</h3><p class="itot">${l.length} songs${ms?` · ${Math.round(ms/6e4)} min`:''}</p>`+(split?`<div class="msplit">${side('A',l.slice(0,3))}${side('B',l.slice(3))}</div>`:`<ol class="itl">${l.map(x=>li(x)).join('')}</ol>`);at.before(c)};
new MutationObserver(draw).observe(document.body,{subtree:true,childList:true});draw()})();
