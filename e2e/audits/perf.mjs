import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const base='https://ahmedalsharqwi2-gif.github.io/proverb-court/app/index.html';
for (const [name,hash,mobile] of [['home EN desktop','#lang=en',false],['claim C1 EN mobile','#lang=en&claim=C1',true],['lab EN desktop','#lang=en&screen=lab',false],['challenge AR mobile','#lang=ar&screen=challenge',true]]) {
  const ctx = await b.newContext(mobile?{viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true}:{viewport:{width:1280,height:800}});
  const p = await ctx.newPage(); let bytes=0,n=0; p.on('response', async r=>{ n++; try{ const h=r.headers(); bytes += parseInt(h['content-length']||'0')||0; }catch{} });
  const cdp = await ctx.newCDPSession(p); await cdp.send('Network.enable'); let enc=0; cdp.on('Network.loadingFinished', e=>{enc+=e.encodedDataLength});
  const t0=Date.now(); await p.goto(base+hash,{waitUntil:'load'}); await p.waitForSelector('main h1, main h2', {timeout:8000}).catch(()=>{}); const t1=Date.now()-t0;
  const m = await p.evaluate(()=>{const nv=performance.getEntriesByType('navigation')[0]; const fcp=performance.getEntriesByName('first-contentful-paint')[0]; return {dcl:Math.round(nv.domContentLoadedEventEnd), load:Math.round(nv.loadEventEnd), fcp:fcp?Math.round(fcp.startTime):null}});
  console.log(name, JSON.stringify({requests:n, transferKB:Math.round(enc/1024), ...m, readyMs:t1}));
  await ctx.close();
}
await b.close();
