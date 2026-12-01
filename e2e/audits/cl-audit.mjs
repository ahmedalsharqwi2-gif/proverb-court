import { chromium } from 'playwright-core';
import AxeBuilder from '@axe-core/playwright';
const base = process.env.BASE || 'http://localhost:8123/app/index.html?noanim';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }); const out=[];
for (const lang of ['en','ar']) for (const w of [390,1280]) {
  const ctx = await b.newContext({viewport:{width:w,height:900}}); const p = await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e))); p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
  await p.goto(`${base}#lang=${lang}&screen=classroom`); await p.waitForTimeout(600);
  const chk = async (n) => { const ax = await new AxeBuilder({page:p}).analyze(); const ov = await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1); out.push([lang,w,n,ax.violations.map(v=>v.id+':'+v.nodes.length).join('|'),ov,errs.length]); await p.screenshot({path:`/downloads/e2e/shots/cl-${n}-${lang}-${w}.png`, fullPage:true}); };
  await chk('home');
  await p.locator('.cl-opt input').nth(4).uncheck(); await p.locator('.cl-opt input').nth(5).uncheck(); await p.locator('.cl-opt input').nth(6).uncheck(); await p.locator('.cl-opt input').nth(3).uncheck(); await p.waitForTimeout(200);
  const link = await p.locator('.cl-link').inputValue(); console.log(lang,w,link);
  await chk('picked');
  await p.getByRole('button',{name: lang==='en'?'Answer sheet':'ورقة الإجابات'}).click(); await p.waitForTimeout(200); await chk('answers');
  if (w===1280) { await p.emulateMedia({media:'print'}); await p.pdf({path:`/downloads/e2e/shots/cl-answers-${lang}.pdf`,format:'A4'}); await p.emulateMedia({media:'screen'});
    await p.getByRole('button',{name: lang==='en'?'Worksheet':'ورقة العمل'}).click(); await p.emulateMedia({media:'print'}); await p.pdf({path:`/downloads/e2e/shots/cl-worksheet-${lang}.pdf`,format:'A4'}); }
  // student side
  const sp = await ctx.newPage(); await sp.goto(link.replace(/^https?:\/\/[^#]*/, base)); await sp.waitForTimeout(600);
  console.log('student', (await sp.locator('#screen-challenge').innerText()).slice(0,200).replace(/\n/g,' | '));
  await sp.locator('#screen-challenge .lab-run').click(); await sp.waitForTimeout(150);
  for (let i=0;i<3;i++){ await sp.locator('.ch-pred').nth(0).click(); await sp.waitForTimeout(100); await sp.locator('.ch-actions .btn-primary').click(); await sp.waitForTimeout(100);} 
  console.log('student summary', (await sp.locator('#screen-challenge').innerText()).slice(0,120).replace(/\n/g,' | '));
  await ctx.close();
}
console.log(out.map(x=>JSON.stringify(x)).join('\n')); await b.close();
