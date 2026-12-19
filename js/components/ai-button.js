// Unbox with AI, as one button: like a site's Share button that opens a menu of apps, this one opens the menu of AI apps
// (the same Unbox box as everywhere else, js/components/ai-box.js) right under it. Tap outside or press Escape to close it.
// Used in the short row at the top of your Library, next to Discover, so the crates start higher up the page.
const AIQI='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.8 4.6L18.5 9.5l-4.7 1.9L12 16l-1.8-4.6L5.5 9.5l4.7-1.9z"/><path d="M19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/></svg>';
// The same button as a way to the Unbox page (/unbox), which has its own address. Library and the Record store use this one (Rob, Dec 19).
const aiPageBtn=()=>`<button type="button" class="qb aiqb" data-r="unbox">${AIQI}<span>Unbox with AI</span></button>`;
const aiBtn=()=>`<div class="aiq"><button type="button" class="qb aiqb" data-aiq aria-expanded="false" aria-haspopup="true">${AIQI}<span>Unbox with AI</span><i aria-hidden="true">${ICO.down}</i></button><div class="aiqp" hidden>${aiBox('Unbox with your AI','Pick one and snap your shelf. It sends your records back here to check.')}</div></div>`;
const aiqShut=(keep)=>{for(const w of document.querySelectorAll('.aiq'))if(w!==keep){const p=w.querySelector('.aiqp');if(p&&!p.hidden){p.hidden=true;w.querySelector('[data-aiq]').setAttribute('aria-expanded','false')}}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-aiq]'),w=e.target.closest('.aiq');if(b){const p=w.querySelector('.aiqp'),open=p.hidden;aiqShut(w);p.hidden=!open;b.setAttribute('aria-expanded',String(open));return}if(!w&&!e.target.closest('#aidlg'))aiqShut()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')aiqShut()});
