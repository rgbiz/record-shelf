// Runs every test, or just the ones named: node tests/run.mjs share browse
// Needs Playwright with its Chromium already on the machine. It isn't part of the site, and nothing here is installed for you.
import {spawnSync} from 'node:child_process';import fs from 'node:fs';
const dir=new URL('.',import.meta.url).pathname,skip=/^(run|api|where)\.mjs$/,want=process.argv.slice(2),all=fs.readdirSync(dir).filter(f=>f.endsWith('.mjs')&&!skip.test(f)&&(!want.length||want.includes(f.slice(0,-4))));let bad=0;
for(const f of all){const r=spawnSync(process.execPath,['--no-warnings',dir+f],{encoding:'utf8',timeout:240000}),out=r.stdout+r.stderr,fail=out.split('\n').filter(l=>/^FAIL|^ERR/.test(l)),good=out.split('\n').filter(l=>/^ok/.test(l)).length,ok=r.status===0&&!fail.length&&good>0;if(!ok)bad++;console.log(`${ok?'ok  ':'FAIL'} ${f.slice(0,-4)}: ${good} checks passed`);if(!ok)console.log((fail.length?fail:out.trim().split('\n').slice(-6)).map(l=>'     '+l.slice(0,300)).join('\n'))}
process.exit(bad?1:0);
