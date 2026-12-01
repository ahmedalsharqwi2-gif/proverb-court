import { chromium } from 'playwright-core';
import AxeBuilder from '@axe-core/playwright';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
for (const lang of ['en','ar']) for (const w of [390,1280]) { const ctx=await b.newContext({viewport:{width:w,height:900}}); const p = await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e))); p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
await p.goto(`http://localhost:8123/app/index.html?noanim#lang=${lang}&screen=france`); await p.waitForSelector('.fr-card'); await p.waitForTimeout(500);
const ov=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1); const navov=await p.evaluate(()=>{const n=document.getElementById('site-nav');return n.scrollWidth>n.clientWidth+1});
const ax=await new AxeBuilder({page:p}).analyze(); console.log(lang,w,'overflow',ov,'navov',navov,ax.violations.map(v=>v.id+':'+v.nodes.length).join('|'),errs.length);
await p.screenshot({path:`/tmp/fr-${lang}-${w}.png`,fullPage:true}); await ctx.close();}
await b.close();
