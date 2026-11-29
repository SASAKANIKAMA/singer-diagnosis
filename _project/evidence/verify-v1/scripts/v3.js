const { chromium } = require('playwright');
const OUT = '/home/user/singer-diagnosis/_project/evidence/verify-v1/';
(async () => {
  const b = await chromium.launch();
  for (const [v, vp] of [['sp',{width:390,height:844}],['pc',{width:1280,height:800}]]) {
    const p = await (await b.newContext({ viewport: vp })).newPage();
    await p.goto('http://127.0.0.1:8765/utadama-gp/entry.html', { waitUntil: 'networkidle' });
    await p.mouse.wheel(0, 10); await p.waitForTimeout(200);
    for (let y = 0; y < 6000; y += 200) { await p.mouse.wheel(0, 200); await p.waitForTimeout(80); }
    await p.locator('#schedule').scrollIntoViewIfNeeded(); await p.waitForTimeout(1500);
    await p.screenshot({ path: OUT + `entry-${v}-schedule-viewport.png` });
    console.log(v, 'schedule h2 opacity', await p.evaluate(() => getComputedStyle(document.querySelector('#schedule .reveal')).opacity));
  }
  await b.close();
})();
