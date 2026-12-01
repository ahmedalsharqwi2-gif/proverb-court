import { chromium } from 'playwright-core';
import AxeBuilder from '@axe-core/playwright';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const out = [];
for (const [claim, interp, place] of [['C2','C2-a','cairo'],['C1','C1-a','cairo'],['G1','G1-a','winchester'],['UK2','UK2-a','london']]) for (const lang of ['en','ar']) for (const w of [390,1280]) {
  const ctx = await b.newContext({ viewport: { width: w, height: 900 } }); const p = await ctx.newPage(); const errs = [];
  p.on('console', m => { if (m.type()==='error') errs.push(m.text()); }); p.on('pageerror', e => errs.push(String(e)));
  await p.goto(`http://localhost:8123/app/index.html?noanim#lang=${lang}&claim=${claim}&interp=${interp}&place=${place}&bet=true`);
  await p.waitForSelector('.drill-detail', { timeout: 8000 }); await p.waitForTimeout(600);
  // click a year in strip
  const ticks = p.locator('rect.tick'); await ticks.nth(20).click({ force: true });
  await p.click('button.drill-chip[aria-expanded]');
  const why = await p.locator('.drill-why').first().innerText();
  await p.locator('.explorer-section').screenshot({ path: `shots/drill-${claim}-${lang}-${w}.png` });
  const ax = await new AxeBuilder({ page: p }).analyze();
  const ov = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  out.push({ claim, lang, w, errs, ov, axe: ax.violations.map(v => v.id + ':' + v.nodes.length), why: why.slice(0, 120) });
  await ctx.close();
}
console.log(JSON.stringify(out.map(o => [o.claim,o.lang,o.w,o.errs.length,o.ov,o.axe.join('|'),o.why]), null, 0).replace(/\],\[/g, ']\n['));
await b.close();
