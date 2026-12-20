// The rule that joins two Unsaved lists, and what a stored record may hold. Same rule as usMerge in js/components/unsaved-sync.js.
const DAY=864e5,S=(v,n)=>typeof v==='string'?v.slice(0,n):'',N=v=>Number.isFinite(+v)&&+v>0?Math.floor(+v):0;
export function usMerge(a,b){const gone={...(a?.gone||{})},now=Date.now();for(const[id,t]of Object.entries(b?.gone||{}))if(+t>(+gone[id]||0))gone[id]=+t;
  for(const[id,t]of Object.entries(gone))if(now-t>30*DAY)delete gone[id];const by=new Map();
  for(const p of[...(a?.pile||[]),...(b?.pile||[])]){if(!p?.id)continue;const o=by.get(p.id);if(!o||(+p.t||0)>(+o.t||0)||(+p.t||0)===(+o.t||0)&&!o.fs&&p.fs)by.set(p.id,p)}
  const pile=[...by.values()].filter(p=>!(+gone[p.id]>=(+p.t||0))).sort((x,y)=>(+x.t0||0)-(+y.t0||0));return{pile,gone}}
// Only the fields Unsaved uses, each checked and cut to size. Up to 500 records and 40 pressings each.
const pv=x=>({id:N(x?.id),year:S(x?.year,8),country:S(x?.country,60),label:S(x?.label,120),cat:S(x?.cat,60),format:S(x?.format,200),...N(x?.own)?{own:N(x.own)}:{},...x?.g?{g:1}:{}});
function one(p){if(!p||typeof p.id!=='string'||!p.id||p.id.length>200)return null;const now=Date.now(),t=Math.min(now+6e4,N(p.t)),q={id:p.id,kind:p.kind==='want'?'want':'have',artist:S(p.artist,300),title:S(p.title,300),year:N(p.year)||null,cover:/^https:\/\//.test(p.cover||'')?S(p.cover,600):'',t,t0:Math.min(t||now,N(p.t0)||t)};
  for(const k of['appleId','ucat','ubc','pname','chk'])if(p[k]!=null&&p[k]!=='')q[k]=S(String(p[k]),200);for(const k of['urel','umaster','unw'])if(N(p[k]))q[k]=N(p[k]);for(const k of['upick','grail'])if(p[k])q[k]=1;
  if(['none','novinyl','discogs','busy','net','private','refused'].includes(p.err))q.err=p.err;if(['ok','none','novinyl'].includes(p.fs))q.fs=p.fs;if(Array.isArray(p.fv))q.fv=p.fv.slice(0,40).map(pv).filter(x=>x.id);return q}
export function usClean(d){const gone={};for(const[id,t]of Object.entries(d?.gone&&typeof d.gone==='object'?d.gone:{}).slice(0,3000))if(typeof id==='string'&&id.length<=200&&N(t))gone[id]=N(t);
  return{pile:(Array.isArray(d?.pile)?d.pile:[]).slice(0,500).map(one).filter(Boolean),gone}}
