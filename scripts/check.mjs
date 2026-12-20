// Runs on every pull request, and locally with: node scripts/check.mjs
// No dependencies and no secrets. It checks that the code parses, the legends are complete, and the workflows stay locked down.
import {readFileSync as read,readdirSync,statSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
const ROOT=new URL('..',import.meta.url).pathname,bad=[],say=(f,m)=>bad.push(`${f}: ${m}`),text=f=>read(join(ROOT,f),'utf8');
const walk=d=>readdirSync(join(ROOT,d)).flatMap(n=>{const f=d+'/'+n;return n==='node_modules'?[]:statSync(join(ROOT,f)).isDirectory()?walk(f):[f]});
const parses=(f,path)=>{try{execFileSync(process.execPath,['--check',path],{stdio:'pipe'})}catch(e){say(f,'does not parse\n'+String(e.stderr).split('\n').slice(0,6).join('\n'))}};

const tmp=mkdtempSync(join(tmpdir(),'check-'));
[...text('index.html').matchAll(/<script>([\s\S]*?)<\/script>/g)].forEach(([,js],i)=>{const p=join(tmp,`${i}.js`);writeFileSync(p,js);parses(`index.html, script ${i+1}`,p)});
// The app is plain scripts under js/ and styles under css/, listed in index.html in the order they load.
// Each file must parse alone, and all of them in that order must parse as one script: that catches a name declared twice across files.
const page=text('index.html'),APP=[...page.matchAll(/<script src="\/(js\/[^"]+)"><\/script>/g)].map(m=>m[1]),STYLES=[...page.matchAll(/<link rel="stylesheet" href="\/(css\/[^"]+)">/g)].map(m=>m[1]);
const on=f=>{try{return statSync(join(ROOT,f)).isFile()}catch{return false}};
for(const f of [...APP,...STYLES])if(!on(f))say('index.html',`loads ${f}, which is not there`);
// about.html is its own small page with its own script and style. They count as loaded, and parse alone (not as part of the app).
const about=text('about.html'),ABOUT=[...about.matchAll(/<(?:script src|link rel="stylesheet" href)="\/((?:js|css)\/[^"]+)"/g)].map(m=>m[1]);
for(const f of ABOUT)if(!on(f))say('about.html',`loads ${f}, which is not there`);
// It may share files that stand alone (the crate's motion and the share menu need nothing else), but nothing else from the app, which needs the whole page.
const ALONE=['js/components/crate-motion.js','js/components/share-menu.js','js/components/hamburger.js'];
for(const f of ABOUT.filter(f=>f.startsWith('js/')&&!f.startsWith('js/about/')))if(!ALONE.includes(f))say('about.html',`must not load the app's own ${f}`);
for(const f of ABOUT.filter(f=>f.endsWith('.js')&&on(f))){const p=join(tmp,'about.js');writeFileSync(p,text(f));parses(f,p)}
for(const f of [...walk('js'),...walk('css')])if(!APP.includes(f)&&!STYLES.includes(f)&&!ABOUT.includes(f))say(f,'is not loaded by index.html or about.html');
if(!APP.length)say('index.html','loads no js/ files');
for(const f of APP.filter(on)){const p=join(tmp,'app.js');writeFileSync(p,text(f));parses(f,p)}
{const p=join(tmp,'all.js');writeFileSync(p,APP.filter(on).map(text).join('\n'));parses('js/ (all files in load order, as one script)',p)}
for(const f of [...walk('functions'),...walk('lib'),...walk('scripts'),...walk('helper')].filter(f=>/\.m?js$/.test(f))){const p=join(tmp,'x.mjs');writeFileSync(p,text(f));parses(f,p)}
rmSync(tmp,{recursive:true});

for(const f of walk('data').filter(f=>f.endsWith('.json')))try{JSON.parse(text(f))}catch(e){say(f,e.message)}
const L='data/must-haves.json',G=JSON.parse(text(L)),SPOTS='crown,blueprint,gateway,cult,modern',ids=new Set();
for(const g of G){if(g.albums.map(a=>a.category).join()!==SPOTS)say(L,`${g.name} needs one each of ${SPOTS}, in that order`);
  for(const a of g.albums){const n=`${a.artist}, ${a.title}`;if(ids.has(a.id))say(L,`${a.id} is there twice`);ids.add(a.id);if(!a.year||!a.why)say(L,`${n} needs a year and a why`);if(!a.sources?.length||[...a.sources,a.read].some(s=>!s?.by||!/^https:\/\/\S+$/.test(s.url)))say(L,`${n} needs sources, each with a name and an https link`)}}

for(const f of walk('.github/workflows')){const y=text(f);if(/pull_request_target|workflow_run/.test(y.replace(/^\s*#.*$/gm,'')))say(f,'pull_request_target and workflow_run can hand secrets to a stranger\'s code');
  if(!/^permissions: (\{\}|\{contents: read\})$/m.test(y))say(f,'top-level permissions must be contents: read or less');
  for(const[,u]of y.matchAll(/uses:\s*(\S+)/g))if(!/@[0-9a-f]{40}$/.test(u))say(f,`${u} must be pinned to a full commit`);
  if(/^\s*pull_request:/m.test(y)&&/\$\{\{\s*secrets\./.test(y))say(f,'a pull request workflow must not use secrets');
  for(const line of y.split('\n'))if(/cp -r index\.html/.test(line)&&!(/\bcss\b/.test(line)&&/\bjs\b/.test(line)))say(f,'a deploy that copies index.html must copy css and js too: '+line.trim());
  for(const line of y.split('\n'))if(/cp -r index\.html/.test(line)&&!/\babout\.html\b/.test(line))say(f,'a deploy that copies index.html must copy about.html too, or /about goes missing: '+line.trim());
  for(const line of y.split('\n'))if(/cp -r index\.html/.test(line)&&!/\b_headers\b/.test(line))say(f,'a deploy that copies index.html must copy _headers too, or the site loses its security headers: '+line.trim());
  let guarded=false;for(const line of y.split('\n')){if(/^ {2}[\w-]+:\s*$/.test(line))guarded=false;if(/install-safe-chain\.sh/.test(line))guarded=true;if(/\b(npm (ci|i|install|exec)|npx|yarn|pnpm)\b/.test(line.replace(/#.*/,''))&&!guarded)say(f,'package installs must come after safe-chain in the same job: '+line.trim())}}

// Static files get their security headers from _headers, pages built by functions from lib/headers.js. The two lists must match.
{const want=Object.fromEntries([...text('lib/headers.js').matchAll(/^\s*'([a-z-]+)':(?:"([^"]*)"|'([^']*)')/gm)].map(m=>[m[1],m[2]??m[3]])),got=Object.fromEntries(text('_headers').split('\n').filter(l=>/^\s+[\w-]+:/.test(l)).map(l=>{const i=l.indexOf(':');return[l.slice(0,i).trim().toLowerCase(),l.slice(i+1).trim()]}));
  if(!Object.keys(want).length)say('lib/headers.js','no security headers found');for(const k of new Set([...Object.keys(want),...Object.keys(got)]))if(want[k]!==got[k])say('_headers',`${k} differs from lib/headers.js`)}

// Outside code lives in vendor/, copied in once (see vendor/README.md). Each file must match the copy that was checked when it came in,
// so it can never change quietly. Adding or replacing one means a new folder and a new line here, in the same change.
{const VENDOR={'vendor/quagga2-1.14.1/quagga.min.js':'f5d57c9486c06a84545cd7f367afd5c196038b23eb078fe9a67a687a06679dd0'},files=walk('vendor').filter(f=>!/(README\.md|LICENSE)$/.test(f));
  for(const f of files){const h=createHash('sha256').update(read(join(ROOT,f))).digest('hex');if(!VENDOR[f])say(f,'is outside code not listed in scripts/check.mjs');else if(VENDOR[f]!==h)say(f,'changed since it was copied in')}
  for(const f of Object.keys(VENDOR)){if(!on(f))say(f,'is listed but missing');else if(!on(f.replace(/[^/]+$/,'LICENSE')))say(f,'needs its LICENSE next to it')}}

const KEYS=/gh[pousr]_\w{30,}|github_pat_\w{30,}|(?<![\w+/])AIza[\w-]{35}(?![\w+/])|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY/;
for(const f of execFileSync('git',['ls-files'],{cwd:ROOT,encoding:'utf8'}).trim().split('\n'))if(!/\.(png|ico)$/.test(f)&&f!=='scripts/check.mjs'){if(KEYS.test(text(f)))say(f,'looks like it holds a secret key');if(/(^|\/)\.(env|dev\.vars)/.test(f))say(f,'must not be committed')}

if(bad.length){console.error(bad.join('\n'));process.exit(1)}console.log(`All good: ${G.length} genres, ${ids.size} legends.`);
