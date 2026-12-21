// Checks when the site says "your Discogs sign-in ran out", against a pretend Discogs. Plain Node, no browser.
// Rob, Dec 21: it kept saying so while he was still signed in. One refusal now gets a second ask and a check of who the sign-in belongs to.
import fs from 'node:fs';import vm from 'node:vm';
const src=fs.readFileSync(new URL('../js/discogs/discogs.js',import.meta.url),'utf8');let bad=0;
const t=(ok,m,x='')=>{if(!ok)bad++;console.log(`${ok?'ok':'FAIL'} ${m}`,ok?'':JSON.stringify(x))};
const line=s=>src.split('\n').find(l=>l.startsWith(s)),code=[line('const post='),line('const pubDs='),line('let dsAt=0'),src.match(/^async function ds\([\s\S]*?\n(?=\/\/)/m)[0],line('async function dsNo(')].join('\n');
// answers: what Discogs says to each request in turn, as a status (the last one repeats). gone: the site itself no longer has the sign-in cookie.
function page(answers,{gone=false,me='rob'}={}){const asked=[];let n=0;
  const ctx={me,console,JSON,Object,Math,Date,Error,Promise,URLSearchParams,encodeURIComponent,isFinite,wait:()=>Promise.resolve(),
    oops:c=>Object.assign(Error(c),{code:c}),SUB:{},PF:{},dsLast:'',
    fetch:async(u,o)=>{if(u.startsWith('/api/discogs/sign')){if(gone)return{ok:false,json:async()=>({error:'login'})};const op=JSON.parse(o.body).op;asked.push(op);return{ok:true,json:async()=>({method:'GET',url:'https://api.discogs.test/'+op,auth:'x'+n})}}
      const s=answers[Math.min(n++,answers.length-1)];if(s==='net')throw Error('net');return{ok:s<300,status:s,headers:{get:()=>null},text:async()=>'{"username":"rob"}'}}};
  vm.createContext(ctx);vm.runInContext(code+';this.ds=ds',ctx);
  return{asked,run:(op='records',more={user:me})=>ctx.ds(op,more).then(()=>'ok',e=>e.code)}}
let p=page([200]);t(await p.run()==='ok'&&p.asked.join()==='records','an ordinary request asks once',p.asked);
p=page([401,200]);t(await p.run()==='ok'&&p.asked.join()==='records,records','one refusal is asked again, freshly signed, and goes through',p.asked);
p=page([403,200]);t(await p.run()==='ok','the same for your own shelf turned away once',p.asked);
p=page([401]);t(await p.run()==='login'&&p.asked.join()==='records,records,identity,identity','only when Discogs will not say who you are does it say the sign-in ran out',p.asked);
p=page([401,401,200]);t(await p.run('want',{id:1})==='refused','refused once but still signed in: just that request was refused',p.asked);
p=page([401,401,429,429]);t(await p.run()==='busy','Discogs busy while checking: says busy, not ran out',p.asked);
p=page([401,401,500]);t(await p.run()==='discogs','Discogs broken while checking: says so, not ran out',p.asked);
p=page([401,401,'net']);t(await p.run()==='net','no connection while checking: says so, not ran out',p.asked);
p=page([200],{gone:true});t(await p.run()==='login','the cookie really gone: says the sign-in ran out right away',p.asked);
p=page([403]);t(await p.run('records',{user:'sarah'})==='private','someone else\'s private shelf stays private, asked once',p.asked);
process.exit(bad?1:0);
