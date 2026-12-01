import { chromium } from 'playwright-core';
import AxeBuilder from '@axe-core/playwright';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const out = [];
for (const lang of ['en', 'ar']) for (const [w, h] of [[390, 844], [1280, 900]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h } });
  const p = await ctx.newPage(); const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', e => errs.push(String(e)));
  await p.goto(`http://localhost:8123/app/index.html?noanim#screen=lab&lang=${lang}`);
  await p.waitForSelector('#lab-template');
  await p.screenshot({ path: `shots/lab-form-${lang}-${w}.png`, fullPage: true });
  await p.click('#lab-pr-yes'); await p.waitForSelector('#lab-run');
  await p.click('#lab-lock'); await p.click('#lab-run');
  await p.waitForSelector('#lab-result');
  const txt = await p.locator('#lab-result').innerText();
  await p.click('#lab-tbl');
  await p.screenshot({ path: `shots/lab-result-${lang}-${w}.png`, fullPage: true });
  const ax = await new AxeBuilder({ page: p }).analyze();
  const ov = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  const small = await p.evaluate(() => [...document.querySelectorAll('#screen-lab button,#screen-lab select,#screen-lab input')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.height < 24 || r.width < 24); }).map(e => e.id || e.className));
  out.push({ lang, w, errs, overflow: ov, axe: ax.violations.map(v => v.id + ':' + v.nodes.length), small, sample: txt.slice(0, 260).replace(/\n/g, ' | ') });
  await ctx.close();
}
console.log(JSON.stringify(out, null, 1)); await b.close();
