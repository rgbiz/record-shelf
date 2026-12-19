// One way to share a link from any button. Phones get the system share sheet. Computers get a small menu under the button:
// Copy link, LinkedIn, X and Email. It needs nothing else from the page: shareMenu(button,{url,title,text}).
(()=>{let menu=null,from=null;const e=encodeURIComponent;
const close=()=>{if(!menu||menu.hidden)return;menu.hidden=true;from&&from.setAttribute('aria-expanded','false');from=null};
function build(){menu=document.createElement('div');menu.className='shmenu';menu.hidden=true;menu.setAttribute('role','menu');document.body.append(menu);
  document.addEventListener('pointerdown',ev=>{if(!menu.hidden&&!menu.contains(ev.target)&&ev.target!==from&&!from?.contains(ev.target))close()});
  document.addEventListener('keydown',ev=>{if(ev.key==='Escape'){const b=from;close();b?.focus()}});addEventListener('scroll',close,{passive:true});addEventListener('resize',close)}
window.shareMenu=async function(b,{url,title='',text=''}){
  if(navigator.share&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({title,text:text?text+'\n'+url:url})}catch{}return}
  if(!menu)build();if(from===b&&!menu.hidden){close();return}
  const body=text?text+'\n'+url:url;
  menu.innerHTML='<button type="button" role="menuitem" data-k="copy">Copy link</button>'+
    '<a role="menuitem" target="_blank" rel="noopener" href="https://www.linkedin.com/sharing/share-offsite/?url='+e(url)+'">Share on LinkedIn</a>'+
    '<a role="menuitem" target="_blank" rel="noopener" href="https://x.com/intent/post?'+(text?'text='+e(text)+'&':'')+'url='+e(url)+'">Post on X</a>'+
    '<a role="menuitem" href="mailto:?subject='+e(title)+'&body='+e(body)+'">Email</a>';
  const cp=menu.querySelector('[data-k=copy]');
  cp.onclick=async()=>{try{await navigator.clipboard.writeText(url);cp.textContent='Link copied'}catch{cp.textContent='Could not copy'}setTimeout(close,1100)};
  menu.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>setTimeout(close,50)));
  from=b;b.setAttribute('aria-haspopup','menu');b.setAttribute('aria-expanded','true');menu.hidden=false;
  const r=b.getBoundingClientRect(),w=menu.offsetWidth,h=menu.offsetHeight;
  menu.style.left=Math.max(8,Math.min(innerWidth-w-8,r.right-w))+'px';menu.style.top=(r.bottom+8+h<innerHeight?r.bottom+8:Math.max(8,r.top-8-h))+'px';cp.focus()};
})();
