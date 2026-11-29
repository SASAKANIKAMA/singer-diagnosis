const { chromium } = require('playwright');
const OUT = '/home/user/singer-diagnosis/_project/evidence/verify-v1/';
(async () => {
  const b = await chromium.launch();
  for (const pg of ['index','entry']) {
    const p = await (await b.newContext({ viewport: {width:390,height:844} })).newPage();
    await p.goto(`http://127.0.0.1:8765/utadama-gp/${pg}.html`, { waitUntil: 'networkidle' });
    await p.click('.menu-btn'); await p.waitForTimeout(600);
    await p.screenshot({ path: OUT + `${pg}-sp-menu-open.png` });
    const hdr = async () => p.evaluate(() => [Math.round(document.getElementById('site-header').getBoundingClientRect().top), scrollY, visualViewport.offsetTop, document.documentElement.scrollTop, document.body.scrollTop]);
    console.log(pg, 'open header top/scrollY/vvOffset/deScroll/bodyScroll', await hdr());
    for (let i = 0; i < 14; i++) await p.keyboard.press('Tab');
    await p.waitForTimeout(300);
    console.log(pg, 'after tabbing out', await hdr(), await p.evaluate(() => document.activeElement.textContent.trim().slice(0,15)));
    await p.screenshot({ path: OUT + `${pg}-sp-menu-tab-escape.png` });
  }
  await b.close();
})();
