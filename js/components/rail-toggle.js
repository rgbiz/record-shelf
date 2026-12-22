// Computer screens: the side menu folds down to its icons, and stays that way on the next visit.
const RAILKEY='going-gold.rail';
function railInit(){const n=document.getElementById('onav');if(!n||n.querySelector('.railb'))return;
  n.insertAdjacentHTML('afterbegin','<button type="button" class="railb"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/><path d="M16 9l-3 3 3 3"/></svg></button>');
  const b=n.querySelector('.railb'),set=mini=>{document.body.classList.toggle('railmini',mini);const t=mini?'Open the menu':'Collapse the menu';b.setAttribute('aria-label',t);b.title=t;b.setAttribute('aria-expanded',String(!mini));
    for(const x of n.querySelectorAll('.og>button'))x.title=mini?x.querySelector('span')?.textContent||'':''};
  b.onclick=e=>{e.stopPropagation();const mini=!document.body.classList.contains('railmini');SAFE.set(RAILKEY,mini?1:null);set(mini);dispatchEvent(new Event('resize'))};
  set(!!SAFE.get(RAILKEY))}
