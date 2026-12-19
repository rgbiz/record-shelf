// The phone menu. On small screens the top bar keeps the logo, the name and Turntable or Spotify,
// and every other button there (Search, Unbox, your account and the rest) folds into one menu button.
// The menu is built fresh each time it opens from whatever the top bar shows right then,
// and each row just presses the real button, so nothing is written twice.
const HB_ICON={
  menu:'<path d="M4 6.500h16M4 12h16M4 17.500h16"/>',
  profile:'<circle cx="12" cy="8.200" r="4"/><path d="M4 21c.7-4.400 4-6.800 8-6.800s7.300 2.400 8 6.800"/>',
  friends:'<circle cx="9" cy="8.500" r="3.500"/><path d="M2.500 20c.6-3.700 3.200-5.600 6.500-5.600s5.900 1.900 6.500 5.600M15.500 5.200a3.300 3.300 0 0 1 0 6.600M18 14.600c2 .6 3.200 2.300 3.600 5.400"/>',
  badges:'<path d="M7 3.500h10v5a5 5 0 0 1-10 0zM7 5.500H3.800c0 3 1.400 4.600 3.600 4.900M17 5.500h3.200c0 3-1.400 4.600-3.600 4.900M12 13.500V17M8 21h8M9.500 17h5l.5 4H9z"/>',
  taste:'<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2.200"/><circle cx="10" cy="17" r="2.200"/>',
  set:'<circle cx="12" cy="12" r="3"/><path d="M19.400 13.500a7.600 7.600 0 0 0 0-3l2-1.600-2-3.400-2.400 1a7.500 7.500 0 0 0-2.600-1.500L14 2.500h-4l-.4 2.500A7.500 7.500 0 0 0 7 6.500l-2.400-1-2 3.400 2 1.600a7.600 7.600 0 0 0 0 3l-2 1.600 2 3.400 2.400-1a7.500 7.500 0 0 0 2.600 1.500l.4 2.500h4l.4-2.500a7.500 7.500 0 0 0 2.600-1.500l2.400 1 2-3.400z"/>',
  about:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.500v.1"/>',
  x:'<path d="M6 6l12 12M18 6L6 18"/>',
  share:'<path d="M12 15V3.5M7.5 8 12 3.5 16.5 8M5 12v7.5h14V12"/>',
  bye:'<path d="M14 4h4.500A1.500 1.500 0 0 1 20 5.500v13a1.500 1.500 0 0 1-1.500 1.500H14M10 8l-4 4 4 4M6 12h10"/>',
};
const hbSvg=k=>`<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round">${HB_ICON[k]||''}</svg>`;
function hamburger(top){
  if(!top||top.querySelector('.hamb'))return;
  const b=document.createElement('button');b.type='button';b.className='btn o find hamb';b.setAttribute('aria-label','Menu');b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-expanded','false');b.innerHTML=hbSvg('menu');
  top.append(b);top.classList.add('hb');
  const d=document.createElement('dialog');d.className='hmenu';d.setAttribute('aria-label','Menu');document.body.append(d);
  const shown=el=>!!el&&!el.hidden&&getComputedStyle(el).display!=='none';
  const name=el=>(el.querySelector('.pbl,.ubl')?.textContent||el.getAttribute('aria-label')||el.textContent||'').trim();
  // What the top bar would show if it weren't folded up, read with the fold lifted for a moment (no paint happens in between).
  const items=()=>{top.classList.remove('hb');const rows=[...top.querySelectorAll('.rooms>button')].filter(shown),who=top.querySelector('#who2'),acct=shown(who)?who:null;top.classList.add('hb');return{rows,acct}};
  let rows=[];
  const build=()=>{const it=items(),m=$('#menu');rows=it.rows;
    const mh=it.acct&&m?.querySelector('.mh'),acc=it.acct&&m?[...m.children].filter(x=>x!==mh):[];
    const head=it.acct?`<span class="hav${it.acct.classList.contains('in')?' in':''}">${it.acct.innerHTML}</span><span class="hnm">${mh?mh.innerHTML:'<b>Your account</b><small>Taste and settings</small>'}</span>`:'<span class="hnm"><b>Going Gold Vinyl</b></span>';
    const row=(el,i)=>`<button type="button" class="hrow" data-hi="${i}">${el.querySelector('svg')?.outerHTML||'<span class="hdot" aria-hidden="true"></span>'}<span>${esc(name(el))}</span></button>`;
    const accRow=x=>{if(x.matches('a.btn'))return`<a class="btn hsign" href="${esc(x.getAttribute('href')||'')}">${esc(x.textContent)}</a>`;
      const k=x.dataset.s||(x.matches('a[href^="/u/"]')?'profile':x.matches('a[href="/about"]')?'about':''),ic=hbSvg(k);
      return x.matches('a')?`<a class="hrow" href="${esc(x.getAttribute('href')||'')}">${ic}<span>${esc(x.textContent)}</span></a>`:`<button type="button" class="hrow" data-hs="${esc(x.dataset.s||'')}">${ic}<span>${esc(x.textContent)}</span></button>`};
    d.innerHTML=`<div class="hmh">${head}<button type="button" class="hx" data-hx aria-label="Close menu">${hbSvg('x')}</button></div>${rows.length?`<nav class="hnav" aria-label="Pages">${rows.map(row).join('')}</nav>`:''}${acc.length?`<div class="hacct">${acc.map(accRow).join('')}</div>`:''}`};
  const close=()=>{if(d.open)d.close()};
  b.onclick=()=>{build();d.showModal();b.setAttribute('aria-expanded','true');d.querySelector('.hrow,.hsign,.hx')?.focus()};
  d.addEventListener('close',()=>b.setAttribute('aria-expanded','false'));
  d.addEventListener('click',e=>{
    if(e.target===d||e.target.closest('[data-hx]'))return close();
    const r=e.target.closest('[data-hi]');if(r){const el=rows[+r.dataset.hi];close();el?.click();return}
    const s=e.target.closest('[data-hs]');if(s){close();$('#menu')?.querySelector(`[data-s="${s.dataset.hs}"]`)?.click();return}
    if(e.target.closest('a'))close();
  });
  // A swipe to the right closes it, like a side panel should.
  let sx=null;d.addEventListener('touchstart',e=>{sx=e.touches[0].clientX},{passive:true});d.addEventListener('touchend',e=>{if(sx!==null&&e.changedTouches[0].clientX-sx>70)close();sx=null},{passive:true});
  // Hide the menu button when there is nothing to fold (a Needle Drop screen, say).
  const sync=()=>{const it=items();b.hidden=!it.rows.length&&!it.acct};
  sync();addEventListener('resize',sync);document.addEventListener('click',()=>setTimeout(sync,60));addEventListener('popstate',()=>setTimeout(sync,60));
}
hamburger(document.querySelector('main>.top'));
