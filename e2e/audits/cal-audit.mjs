import { chromium } from 'playwright-core';
import AxeBuilder from '@axe-core/playwright';
const base = process.env.BASE || 'http://localhost:8123/app/index.html?noanim';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }); const out=[];
for (const lang of ['en','ar']) for (const w of [390,1280]) {
  const ctx = await b.newContext({viewport:{width:w,height:900}}); const p = await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e))); p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
  await p.goto(`${base}#lang=${lang}&screen=calendar`); await p.waitForSelector('.cal-grid'); await p.waitForTimeout(600);
  const ranges = await p.locator('.cal-tile').evaluateAll(n=>n.map(x=>x.querySelector('.cal-tile-name').textContent+' '+x.querySelector('.cal-tile-range').textContent));
  if (lang==='en'&&w===1280) console.log(ranges.join('\n'), await p.locator('.cal-today').textContent());
  await p.locator('.cal-tile').nth(4).click(); await p.waitForTimeout(300);
  const ax = await new AxeBuilder({page:p}).analyze();
  const ov = await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
  await p.screenshot({path:`/downloads/e2e/shots/cal-${lang}-${w}.png`, fullPage:true});
  out.push([lang,w,ax.violations.map(v=>v.id+':'+v.nodes.length).join('|'),ov,errs.length]);
  await ctx.close();
}
console.log(out.map(x=>JSON.stringify(x)).join('\n')); await b.close();
