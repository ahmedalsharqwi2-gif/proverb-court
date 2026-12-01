import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
for (const lang of ['en','ar']) {
const p = await (await b.newContext()).newPage(); const hosts={}; const bad=[];
p.on('request', r => { const u=new URL(r.url()); hosts[u.host]=(hosts[u.host]||0)+1; if (r.method()!=='GET') bad.push(r.method()+r.url()); });
p.on('requestfailed', r => bad.push('FAIL '+r.url()));
const base=process.env.BASE||'http://localhost:8123/app/index.html';
for (const s of ['cases','lab','calendar','challenge','classroom']) { await p.goto(`${base}#lang=${lang}&screen=${s}`); await p.reload(); await p.waitForTimeout(700); }
await p.goto(`${base}#lang=${lang}&claim=C1`); await p.reload(); await p.waitForTimeout(1200);
const fonts = await p.evaluate(async()=>{await document.fonts.ready; return [...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family+' '+f.weight)});
console.log(lang, hosts, bad, fonts);
}
await b.close();
