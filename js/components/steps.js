// Numbered steps: a short "how it works" list with gold number dots, a bold line and a smaller one under it.
// Used on the Unbox page and the Needle Drop start screen. list = [[bold line, smaller line], ...]. Pass trusted text only.
function steps(list,cls=''){return `<ol class="steps${cls?' '+cls:''}">${list.map(([b,s],i)=>`<li><i>${i+1}</i><span><b>${b}</b>${s}</span></li>`).join('')}</ol>`}
