import { chromium } from 'playwright-core';
import AxeBuilder from '@axe-core/playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
const BASE = process.env.BASE || 'http://localhost:8123/app/';
const OUT = process.env.OUT || '/downloads/e2e/shots'; mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const widths = [320, 360, 390, 430, 768, 1024, 1440];
const res = [];
for (const lang of ['en', 'ar']) for (const w of widths) {
  const ctx = await b.newContext({ viewport: { width: w, height: w < 700 ? 800 : 900 }, deviceScaleFactor: 1, isMobile: w < 700, hasTouch: w < 700 });
  const p = await ctx.newPage(); const errs = [];
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', (e) => errs.push('pageerror ' + e.message));
  p.on('requestfailed', (r) => errs.push('reqfail ' + r.url()));
  await p.goto(BASE + '#lang=' + lang, { waitUntil: 'networkidle' }); await p.waitForTimeout(500);
  const m = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, dir: document.documentElement.dir, lang: document.documentElement.lang,
    small: [...document.querySelectorAll('button,a,input,select,[role=button]')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.height < 24 || r.width < 24); }).length }));
  await p.screenshot({ path: `${OUT}/home-${lang}-${w}.png`, fullPage: false });
  const ax = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
  res.push({ lang, w, overflow: m.sw > m.cw, sw: m.sw, cw: m.cw, dir: m.dir, small: m.small, errs, axe: ax.violations.map((v) => `${v.id}(${v.impact},${v.nodes.length})`) });
  await ctx.close();
}
writeFileSync(OUT + '/audit.json', JSON.stringify(res, null, 1));
for (const r of res) console.log(r.lang, r.w, 'overflow', r.overflow, r.sw + '/' + r.cw, 'small', r.small, 'errs', r.errs.length, r.axe.join(' '));
await b.close();
