// Album lookups for the pressings endpoint: finding an album's Discogs master.
import {call} from './discogs.js';
export const txt=s=>String(s||'').trim().slice(0,200),num=s=>/^\d{1,12}$/.test(String(s||''))?String(s):'';
export const norm=s=>String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[([].*?[)\]]/g,' ').replace(/&/g,' and ').replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/^the /,'');
export const clean=n=>String(n||'').replace(/\s\(\d+\)$/,'').replace(/\*$/,'').slice(0,120);
// Cloudflare's addresses are shared, so a busy answer is often gone on the next try from another one. Two short retries, then give up.
export const get=async(env,p,n=0)=>{try{return(await call(env,p)).json()}catch(e){if(e.code!=='busy'||n>1)throw e;await new Promise(f=>setTimeout(f,400*(n+1)));return get(env,p,n+1)}};
// Finds an album's Discogs masters the same way saving a record does (js/discogs/match.js; tests/discogs-match.mjs keeps the two in step).
// Streaming names carry extras like "(Deluxe Edition)" or " - 2011 Remaster" that Discogs doesn't use, and its search reads brackets as commands,
// so the searches drop them. Words that make a different album ("Live", "Taylor's Version", "Remix"…) have to match on both sides.
const MX='deluxe|expanded|anniversary|remaster(?:ed)?|reissue|bonus|edition|explicit|clean|mono|stereo|special|collector[\'’]?s|legacy|japan(?:ese)?',
  MXD=/\b(live|taylor[\'’]?s version|remix(?:es|ed)?|acoustic|demos?|instrumentals?|unplugged|karaoke|re-?recorded|reimagined)\b/gi,
  mxEd=b=>new RegExp(`\\b(?:${MX})\\b`,'i').test(b)||/\bversion\b/i.test(b)&&!/['’]s version/i.test(b),
  keep=b=>new RegExp(MXD.source,'i').test(b);
export const mxCut=t=>String(t).replace(/\s*[([]([^)\]]*)[)\]]/g,(m,b)=>mxEd(b)&&!keep(b)?'':m).replace(/\s+[-–]\s+([^-–]*)$/,(m,b)=>mxEd(b)&&!keep(b)?'':m).replace(/\s+/g,' ').trim(),
  mxDiff=t=>[...new Set((String(t).toLowerCase().replace(/’/g,"'").match(MXD)||[]).map(w=>w.replace(/[\s'-]/g,'').replace(/^remix.*/,'remix').replace(/^demos$/,'demo').replace(/^instrumentals$/,'instrumental')))].sort().join(),
  mxQ=s=>String(s).replace(/[()[\]{}"“”:!?^~*\\/]+/g,' ').replace(/\s+/g,' ').trim();
const core=s=>norm(String(s).replace(/ - (single|ep)$/i,'')),same=(a,b)=>{a=core(a);b=core(b);return a===b||a.startsWith(b+' ')||b.startsWith(a+' ')};
// Up to four matching masters, best first. The page then takes the first one Discogs has vinyl for.
export async function masters(env,artist,title){const j=p=>get(env,p),t=String(title).trim(),c=mxCut(t)||t,p=c.replace(/\s*(:|\s[-–]\s).*$/,'').trim(),names=[...new Set([t,c,p].filter(Boolean))],
    f=String(artist).split(/\s+(?:&|and|feat\.?|ft\.?|with|x)\s+|,\s*/i)[0].trim(),
    looks=[{a:artist,t},...c!==t?[{a:artist,t:c}]:[],{a:artist,t:c,wide:1},...names.filter(n=>n!==t&&n!==c).map(n=>({a:artist,t:n})),...f&&norm(f)!==norm(artist)?[{a:f,t:c}]:[]],
    w=(t.match(/[([]([^)\]]*)[)\]]/g)||[]).join(' ').toLowerCase().match(/[a-z0-9]{3,}/g)||[],out=[];
  for(const s of looks){if(out.length>=4)break;const a=mxQ(s.a),q=mxQ(s.t),d=await j('/database/search?'+new URLSearchParams({type:'master',per_page:'10',...s.wide?{q:a+' '+q}:{artist:a,release_title:q}})),k=core(s.t);
    const hits=(d.results||[]).filter(r=>{const[n,...x]=String(r.title).split(' - '),h=x.join(' - ');return same(clean(n),artist)&&(core(h)===k||core(h.replace(/\s*:\s.*$/,''))===k)&&mxDiff(h)===mxDiff(t)})
      .map((r,i)=>[r,w.filter(x=>String(r.title).toLowerCase().includes(x)).length,i]).sort((x,y)=>y[1]-x[1]||x[2]-y[2]).map(x=>x[0]);
    for(const r of hits)if(out.length<4&&!out.some(o=>o.id===r.id))out.push(r)}
  return out}
