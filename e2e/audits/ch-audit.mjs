import { chromium } from 'playwright-core';
import AxeBuilder from '@axe-core/playwright';
const base = process.env.BASE || 'http://localhost:8123/app/index.html?noanim';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }); const out=[];
for (const lang of ['en','ar']) for (const w of [390,1280]) {
  const ctx = await b.newContext({viewport:{width:w,height:900}}); const p = await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e))); p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
  await p.goto(`${base}#lang=${lang}&screen=challenge`); await p.waitForTimeout(700);
  const chk = async (n) => { const ax = await new AxeBuilder({page:p}).analyze(); const ov = await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1); out.push([lang,w,n,ax.violations.map(v=>v.id+':'+v.nodes.length).join('|'),ov,errs.length]); await p.screenshot({path:`/downloads/e2e/shots/ch-${n}-${lang}-${w}.png`, fullPage:true}); };
  await chk('intro');
  await p.locator('#screen-challenge .lab-run').click(); await p.waitForTimeout(200); await chk('case');
  const picks=[0,2,1,0,1,2,3];
  for (let i=0;i<7;i++){ await p.locator('.ch-pred').nth(picks[i]).click(); await p.waitForTimeout(150); if(i===0||i===6) await chk('reveal'+i); await p.locator('.ch-actions .btn-primary').click(); await p.waitForTimeout(150); }
  await chk('summary');
  const t = await p.locator('#screen-challenge').innerText(); if (w===1280) console.log(lang, JSON.stringify(t.slice(0,420)));
  await p.reload(); await p.waitForTimeout(500); console.log('persist', (await p.locator('#screen-challenge').innerText()).slice(0,30).replace(/\n/g,' '));
  await ctx.close();
}
console.log(out.map(x=>JSON.stringify(x)).join('\n')); await b.close();
