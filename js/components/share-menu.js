// One way to share a link from any button. Phones get the system share sheet. Computers get a Going Gold share card under the
// button: Copy link, Email, Facebook, WhatsApp, Bluesky, X, LinkedIn, Threads and Reddit. It needs nothing else from the page:
// shareMenu(button,{url,title,text,say,linkOnly}). say: the line under "Share". linkOnly: Copy link copies just the link.
(()=>{let menu=null,from=null;const e=encodeURIComponent;
const S=(d,f)=>`<svg viewBox="0 0 24 24" aria-hidden="true" ${f?'class="f"':''}>${d}</svg>`;
const ICON={
  copy:S('<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>'),
  email:S('<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M3 6.5l9 6.5 9-6.5"/>'),
  facebook:S('<path d="M15.5 3H13a4 4 0 0 0-4 4v3H6.5v3.5H9V21h3.5v-7.5H15l.7-3.5h-3.2V7.5a1 1 0 0 1 1-1h2z"/>',1),
  whatsapp:S('<path d="M20.5 11.6a8.5 8.5 0 0 1-12.4 7.5L3.5 20.5l1.4-4.4a8.5 8.5 0 1 1 15.6-4.5z"/><path d="M9 8.5c0 3.5 2.8 6.4 6.3 6.6l1.2-1.4-1.8-.9-.9.8a5 5 0 0 1-2.8-2.8l.8-.9-.9-1.8z" class="fl"/>'),
  bluesky:S('<path d="M12 11.2C10.4 8 6.9 4.6 4.3 4.3 2.6 4.1 2.2 5.6 2.6 7.6c.4 2 2.3 3.6 5 3.6-2.6.6-4 2.3-2.8 4.3 1.3 2.2 4 1.6 5.4-.7.7-1 1.3-2.3 1.8-3.4.5 1.1 1.1 2.4 1.8 3.4 1.4 2.3 4.1 2.9 5.4.7 1.2-2-.2-3.7-2.8-4.3 2.7 0 4.6-1.6 5-3.6.4-2 0-3.5-1.7-3.3-2.6.3-6.1 3.7-7.7 6.9z"/>',1),
  x:S('<path d="M4 3.5h4.6l11.4 17H15.4zM19.5 3.5l-6.2 7.1M4.5 20.5l6.4-7.3"/>'),
  linkedin:S('<rect x="3" y="9" width="4" height="12" rx=".5"/><circle cx="5" cy="4.8" r="2"/><path d="M10 21v-12h3.8v1.8c.8-1.3 2.2-2.1 3.9-2.1 2.6 0 4.3 1.7 4.3 5V21h-4v-6.6c0-1.6-.7-2.4-2-2.4s-2 .9-2 2.4V21z"/>',1),
  threads:S('<path d="M16.7 11.2c-.3-2.7-2-4.1-4.6-4.1-2 0-3.5.9-4.3 2.4M16.7 11.2c.2 1 .2 2-.1 3-.6 2.1-2.6 3.1-4.4 3-1.7-.1-3-1.1-3-2.6 0-1.7 1.5-2.7 3.8-2.7 1.4 0 2.6.2 3.7.6 2.2.9 3 2.8 2.3 4.8-1 2.8-3.8 4.2-6.8 4.2-4.6 0-7.7-3.5-7.7-8.5S7.6 3.5 12.2 3.5c3.4 0 6 1.7 7.2 4.6"/>'),
  reddit:S('<ellipse cx="12" cy="14.5" rx="8" ry="5.5"/><circle cx="18.5" cy="5" r="1.6"/><path d="M12 9l1.4-5 3.5.8"/><circle cx="4.6" cy="10.6" r="1.6"/><circle cx="19.4" cy="10.6" r="1.6"/><circle cx="9" cy="13.5" r=".9" class="fl"/><circle cx="15" cy="13.5" r=".9" class="fl"/><path d="M9.3 16.6c1.6 1 3.8 1 5.4 0"/>')};
const close=()=>{if(!menu||menu.hidden)return;menu.hidden=true;from&&from.setAttribute('aria-expanded','false');from=null};
function build(){menu=document.createElement('div');menu.className='shmenu';menu.hidden=true;menu.setAttribute('role','menu');menu.setAttribute('aria-label','Share options');document.body.append(menu);
  document.addEventListener('pointerdown',ev=>{if(!menu.hidden&&!menu.contains(ev.target)&&ev.target!==from&&!from?.contains(ev.target))close()});
  document.addEventListener('keydown',ev=>{if(ev.key==='Escape'){const b=from;close();b?.focus()}});addEventListener('scroll',close,{passive:true});addEventListener('resize',close)}
window.shareMenu=async function(b,{url,title='',text='',say='Send Going Gold to a friend.',linkOnly=false}){
  if(navigator.share&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({title,text:text?text+'\n'+url:url})}catch{}return}
  if(!menu)build();if(from===b&&!menu.hidden){close();return}
  // A button inside a pop-up window needs the menu in there too, or it would open behind it.
  const host=b.closest('dialog:modal')||document.body;if(menu.parentNode!==host)host.append(menu);
  const body=text?text+' '+url:url;
  const row=(k,label,href)=>href?`<a role="menuitem" target="_blank" rel="noopener" href="${href}"><i>${ICON[k]}</i>${label}</a>`:`<button type="button" role="menuitem" data-k="${k}"><i>${ICON[k]}</i><span>${label}</span></button>`;
  menu.innerHTML='<p class="shh"><b>Share</b><span></span></p>'+
    row('copy',text&&!linkOnly?'Copy message and link':'Copy link')+
    `<a role="menuitem" href="mailto:?subject=${e(title)}&body=${e(text?text+'\n\n'+url:url)}"><i>${ICON.email}</i>Email</a>`+
    row('facebook','Facebook','https://www.facebook.com/sharer/sharer.php?u='+e(url))+
    row('whatsapp','WhatsApp','https://wa.me/?text='+e(body))+
    row('bluesky','Bluesky','https://bsky.app/intent/compose?text='+e(body))+
    row('x','X','https://x.com/intent/post?'+(text?'text='+e(text)+'&':'')+'url='+e(url))+
    row('linkedin','LinkedIn','https://www.linkedin.com/sharing/share-offsite/?url='+e(url))+
    row('threads','Threads','https://www.threads.net/intent/post?text='+e(body))+
    row('reddit','Reddit','https://www.reddit.com/submit?url='+e(url)+'&title='+e(title));
  menu.querySelector('.shh span').textContent=say;
  const cp=menu.querySelector('[data-k=copy]'),cl=cp.querySelector('span');
  cp.onclick=async()=>{try{await navigator.clipboard.writeText(text&&!linkOnly?text+'\n'+url:url);cl.textContent='Copied'}catch{cl.textContent='Could not copy'}setTimeout(close,1100)};
  menu.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>setTimeout(close,50)));
  from=b;b.setAttribute('aria-haspopup','menu');b.setAttribute('aria-expanded','true');menu.hidden=false;
  const r=b.getBoundingClientRect(),w=menu.offsetWidth,h=menu.offsetHeight;
  menu.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left<innerWidth/2?r.left:r.right-w))+'px';
  menu.style.top=(r.bottom+8+h<innerHeight?r.bottom+8:r.top-8-h>8?r.top-8-h:Math.max(8,innerHeight-h-8))+'px';cp.focus()};
})();
