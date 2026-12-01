import { chromium } from 'playwright-core';
import AxeBuilder from '@axe-core/playwright';
const base = process.env.BASE || 'http://localhost:8123/app/index.html?noanim';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }); const out=[];
for (const [cid,iid,place,bet] of [['C2','C2-a','cairo','true'],['C1','C1-a','cairo','true'],['UK2','UK2-a','london','false'],['C2','C2-a','cairo','']]) for (const lang of ['en','ar']) for (const w of [390,1280]) {
  const ctx = await b.newContext({viewport:{width:w,height:900}}); const p = await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e))); p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
  await p.goto(`${base}#lang=${lang}&claim=${cid}&interp=${iid}&place=${place}${bet?'&bet='+bet:''}`); await p.waitForTimeout(900);
  const sec = p.locator('.compare-section'); const has = await sec.count();
  if (has) await sec.scrollIntoViewIfNeeded();
  const ax = await new AxeBuilder({page:p}).analyze();
  const ov = await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
  if (has) await sec.screenshot({path:`/downloads/e2e/shots/geo-${cid}-${bet||'sealed'}-${lang}-${w}.png`});
  out.push([cid,bet||'sealed',lang,w,has,ax.violations.map(v=>v.id+':'+v.nodes.length).join('|'),ov,errs.length]);
  await ctx.close();
}
console.log(out.map(x=>JSON.stringify(x)).join('\n')); await b.close();
