// Unbox with your AI: one box with a button for each AI app. A tap opens that AI with the Unbox prompt filled in, and copies the prompt too, for the AIs that can't take one in a link (Gemini) or drop it.
// The AI answers with a link back here (/unbox#h=<the list>) that opens the haul. The ⓘ sheet has the how-to, Copy prompt for any other AI, and a box to paste the list by hand if the link doesn't open.
// Used on Library (signed out and signed in) and on Your hauls.
const AIS=[{k:'chatgpt',n:'ChatGPT',u:'https://chatgpt.com/?q='},{k:'claude',n:'Claude',u:'https://claude.ai/new?q='},{k:'gemini',n:'Gemini',u:'https://gemini.google.com/app',paste:1},{k:'grok',n:'Grok',u:'https://grok.com/chat?q='}];
const aiBtns=()=>AIS.map(a=>`<a class="aibt" href="${esc(a.paste?a.u:a.u+encodeURIComponent(UPROMPT))}" target="_blank" rel="noopener" data-ai="${a.k}">${esc(a.n)}</a>`).join('')+'<button type="button" class="aibt aio" data-ai="copy">Other AI</button>';
const aiBox=(t='Unbox records',line='Pick your AI and snap your shelf. It sends the haul back here to confirm.')=>`<section class="aib"><div class="aibh">${sbi('unbox')}<b>${esc(t)}</b><button type="button" class="aii" data-aii aria-label="How Unbox works">${ICO.info}</button></div><p>${esc(line)}</p><div class="aibb">${aiBtns()}</div><p class="aisay" role="status"></p></section>`;
function aiInfo(t='',msg=''){let d=$('#aidlg');if(!d){d=document.createElement('dialog');d.id='aidlg';d.className='usheet aisheet';d.addEventListener('click',e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()});document.body.append(d)}
  d.innerHTML=`<div class="aish"><h3>How Unbox works</h3><button type="button" class="lk" data-aix aria-label="Close">✕</button></div>
<ol class="aist"><li><b>Pick your AI.</b> It opens with our prompt filled in. If it doesn't send by itself, tap send.</li><li><b>Send it photos.</b> Your shelf with the spines showing, or new records laid out face-up. It asks for one more photo of any it can't read.</li><li><b>Tap the link it gives you.</b> Your haul opens here, and you flip through to confirm what's yours.</li></ol>
<p class="fine">Your photos go to your AI, not to us. ${esc(UPRESS)} Nothing goes on your Discogs until you tap Add at the end.</p>
<h4>Using another AI?</h4><p class="fine">Any AI that reads photos works. Copy the prompt and paste it in with your photos. In the Gemini app, paste it too.</p><div class="aibb"><button type="button" class="aibt" data-ai="copy">Copy prompt</button></div><p class="aisay" role="status"></p>
<details><summary>See the prompt</summary><pre id="upr">${esc(UPROMPT)}</pre></details>
<h4>Got a list instead?</h4><p class="fine">If the link doesn't open, copy the code block your AI gave you and paste it here.</p><textarea id="utext" rows="4" placeholder="artist|album|year|label|…" aria-label="Paste the list from your AI">${esc(t)}</textarea><button type="button" class="btn" data-aigo>Unbox them</button><p role="status" id="usay">${esc(msg)}</p>`;
  if(!d.open)d.showModal()}
// Paste or link: unboxGo builds the haul, then Unbox opens on it. A list it can't read stays in the sheet with what went wrong.
function aiGo(text){const was=fl?.haul;unboxGo(text);if(!fl?.haul||fl.haul===was)return false;$('#aidlg')?.close();enter('unbox');return true}
// The link back: #h= then the list, percent-encoded. Read once and cleared, so a reload doesn't unbox it twice. A bad % sequence is left as it is rather than losing the whole list.
const aiDec=s=>{s=s.replace(/\+/g,' ');try{return decodeURIComponent(s)}catch{return s.replace(/(%[0-9a-f]{2})+/gi,m=>{try{return decodeURIComponent(m)}catch{return m}})}};
function aiHash(){const m=location.hash.match(/^#h=([\s\S]*)/);if(!m||PARTY)return false;history.replaceState(null,'',location.pathname+location.search);const t=aiDec(m[1]);if(!aiGo(t)){enter('unbox');aiInfo(t,"That link didn't come through whole. Check the list below, or ask your AI for the code block and paste it here.")}return true}
addEventListener('hashchange',()=>{if(/^#h=/.test(location.hash))aiHash()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-ai],[data-aii],[data-aix],[data-aigo]');if(!b)return;const d=b.dataset;
  if(d.aii!=null){e.preventDefault();e.stopPropagation();return aiInfo()}
  if(d.aix!=null)return $('#aidlg')?.close();
  if(d.aigo!=null)return aiGo($('#utext')?.value||'');
  const a=AIS.find(x=>x.k===d.ai),say=b.closest('.aib,.usheet')?.querySelector('.aisay'),tell=x=>{if(say)say.textContent=x};
  navigator.clipboard?.writeText(UPROMPT).then(()=>tell(!a?'Prompt copied. Paste it into your AI with your photos.':a.paste?`Prompt copied. Paste it into ${a.n}, then add your photos.`:`Opening ${a.n} with the prompt. It's copied too, in case it doesn't show up.`),()=>{if(!a){const p=$('#upr');if(!p)return aiInfo();p.closest('details').open=true;const s=getSelection(),g=document.createRange();g.selectNodeContents(p);s.removeAllRanges();s.addRange(g);tell('Selected. Copy it and paste it into your AI.')}})});
