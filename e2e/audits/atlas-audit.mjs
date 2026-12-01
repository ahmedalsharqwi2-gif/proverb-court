import { chromium } from 'playwright-core';
import AxeBuilder from '@axe-core/playwright';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
for (const q of ['screen=atlas','screen=atlas&view=map','screen=atlas&city=cairo','screen=atlas&city=tokyo']) for (const lang of ['en','ar']) for (const w of [390,1280]) { const ctx=await b.newContext({viewport:{width:w,height:900}}); const p = await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e))); p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
await p.goto(`http://localhost:8123/app/index.html?noanim#lang=${lang}&${q}`); await p.waitForTimeout(1800);
const ov=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
const ax=await new AxeBuilder({page:p}).analyze(); console.log(q,lang,w,'ov',ov,ax.violations.map(v=>v.id+':'+v.nodes.length).join('|'),errs.join(';').slice(0,120));
await p.screenshot({path:`/tmp/at-${q.replace(/[^a-z]/g,'')}-${lang}-${w}.png`,fullPage:true}); await ctx.close();}
await b.close();
