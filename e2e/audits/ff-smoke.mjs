import { firefox } from 'playwright-core';
const lang = process.argv[2];
const b = await firefox.launch();
const screens = ['', 'claim=C3', 'claim=C1', 'screen=lab', 'screen=calendar', 'screen=challenge', 'screen=classroom', 'screen=france', 'screen=atlas', 'screen=atlas&view=map', 'screen=atlas&city=tokyo'];
for (const q of screens) for (const w of [390,1280]) {
  const ctx = await b.newContext({viewport:{width:w,height:900}});
  const p = await ctx.newPage();
  const errs=[];
  p.on('pageerror',e=>errs.push(String(e)));
  p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
  await p.goto(`http://localhost:8123/app/index.html?noanim#lang=${lang}${q?'&'+q:''}`);
  await p.waitForTimeout(1500);
  const ov = await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
  const h = await p.evaluate(()=>(document.querySelector('main h1, main h2, h1, h2')||{}).innerText||'');
  console.log((q||'home'), lang, w, 'ov', ov, '|', h.slice(0,60).replace(/\n/g,' '), errs.length?('ERR '+errs.join(';').slice(0,200)):'ok');
  await ctx.close();
}
await b.close();
