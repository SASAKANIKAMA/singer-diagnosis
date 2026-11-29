import { readFileSync, existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { join, extname } from 'node:path';
import { createRequire } from 'node:module';
const ROOT='/home/user/singer-diagnosis';
const require = createRequire(ROOT+'/_project/verify/run.mjs');
const { chromium } = require('playwright');
const OUT=ROOT+'/_project/evidence/verify-v3';
const MIME={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp'};
const server=createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=join(ROOT,p);if(!existsSync(f)){res.writeHead(404);return res.end();}res.writeHead(200,{'Content-Type':MIME[extname(f)]||'application/octet-stream'});res.end(readFileSync(f));});
await new Promise(r=>server.listen(0,r));const BASE=`http://localhost:${server.address().port}`;
const b=await chromium.launch();
const VP={pc:{width:1280,height:800},sp:{width:390,height:844}};
for(const pg of ['index','entry','faq']) for(const vp of ['pc','sp']){
  const ctx=await b.newContext({viewport:VP[vp]});const page=await ctx.newPage();
  const errs=[],fails=[];page.on('pageerror',e=>errs.push(String(e)));page.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
  page.on('response',r=>{if(r.status()>=400)fails.push(r.status()+' '+r.url())});page.on('requestfailed',r=>fails.push('FAILED '+r.url()));
  await page.goto(`${BASE}/utadama-gp/${pg}.html`,{waitUntil:'networkidle'});
  await page.screenshot({path:`${OUT}/${pg}-${vp}-fv.png`});
  const r=await page.evaluate(()=>{const t=document.body.innerText;const cnt=s=>t.split(s).length-1;
    return {sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sp1:cnt(' 〜'),sp2:cnt('〜 '),nb1:cnt(' 〜')+cnt('〜 '),fw:cnt('　〜')+cnt('〜　'),
    rec:[...document.styleSheets].flatMap(s=>{try{return [...s.cssRules]}catch{return []}}).filter(x=>x.cssText.includes('rec-blink')).length};});
  let extra={};
  if(vp==='sp'){const lb=await page.locator('.logo').first().boundingBox();extra.logo=lb;
    const btn=page.locator('.btn--primary').first(); extra.primaryVisible=await btn.count();
    // menu
    const tog=page.locator('[aria-controls], .menu-toggle, .hamburger').first();
    extra.toggle=await tog.evaluate(e=>e.outerHTML.slice(0,120)).catch(()=>null);
    try{await tog.click();await page.waitForTimeout(500);extra.expandedOpen=await tog.getAttribute('aria-expanded');await page.screenshot({path:`${OUT}/${pg}-sp-menu-open.png`});
      await page.keyboard.press('Escape');await page.waitForTimeout(400);extra.expandedEsc=await tog.getAttribute('aria-expanded');
      await tog.click();await page.waitForTimeout(400);await tog.click();await page.waitForTimeout(400);extra.expandedClose=await tog.getAttribute('aria-expanded');}catch(e){extra.menuErr=String(e).slice(0,150)}
  } else { const lb=await page.locator('.logo').first().boundingBox();extra.logo=lb; }
  if(pg==='index'){const a=page.locator('#award');await a.scrollIntoViewIfNeeded();await page.waitForTimeout(1200);await a.screenshot({path:`${OUT}/index-${vp}-award.png`});
    extra.award=await page.locator('#award .awards--past > li').first().innerText();
    extra.btnBg=await page.locator('.btn--primary').first().evaluate(e=>{const s=getComputedStyle(e);return [s.backgroundImage,s.color,s.backgroundColor]});
    await page.locator('.btn--primary').first().hover();await page.waitForTimeout(300);
    extra.btnHover=await page.locator('.btn--primary').first().evaluate(e=>{const s=getComputedStyle(e);return [s.backgroundImage,s.color,s.filter,s.opacity]});}
  console.log(pg,vp,JSON.stringify({...r,errs,fails,...extra}));
  await ctx.close();
}
await b.close();server.close();
