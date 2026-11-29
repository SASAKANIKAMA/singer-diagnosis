const { chromium } = require('playwright');
const BASE = 'http://127.0.0.1:8765/utadama-gp/';
const OUT = '/home/user/singer-diagnosis/_project/evidence/verify-v1/';
(async () => {
  const b = await chromium.launch();
  // reveal: slow scroll per section
  for (const vp of [{width:1280,height:800},{width:390,height:844}]) {
    const p = await (await b.newContext({ viewport: vp })).newPage();
    await p.goto(BASE, { waitUntil: 'networkidle' });
    await p.mouse.wheel(0, 10); await p.waitForTimeout(200);
    const ids = ['about','schedule','point','judges','award','live','archive'];
    const r = [];
    for (const id of ids) {
      await p.evaluate(id => { const e = document.querySelector('#'+id+' .reveal'); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 300); }, id);
      await p.waitForTimeout(1500);
      r.push(id + '=' + await p.evaluate(id => { const e = document.querySelector('#'+id+' .reveal'); return getComputedStyle(e).opacity + '/' + e.className; }, id));
    }
    console.log('reveal', vp.width, r.join(' | '));
    // fast jump test: anchor jump to #archive from top
    await p.goto(BASE, { waitUntil: 'networkidle' });
    await p.mouse.wheel(0, 10); await p.waitForTimeout(200);
    await p.evaluate(() => document.querySelector('#archive').scrollIntoView({behavior:'instant'}));
    await p.waitForTimeout(1500);
    console.log('jump archive opacity', await p.evaluate(() => getComputedStyle(document.querySelector('#archive .reveal')).opacity));
    // Then scroll back up to check skipped ones
    await p.evaluate(() => document.querySelector('#about').scrollIntoView({behavior:'instant'})); await p.waitForTimeout(1500);
    console.log('about after jump back', await p.evaluate(() => getComputedStyle(document.querySelector('#about .reveal')).opacity));
  }
  // focus on open + entry icon
  for (const pg of ['index.html','entry.html','faq.html']) {
    const p = await (await b.newContext({ viewport: {width:390,height:844} })).newPage();
    await p.goto(BASE + pg, { waitUntil: 'networkidle' });
    await p.click('.menu-btn'); await p.waitForTimeout(50);
    const f1 = await p.evaluate(() => document.activeElement.outerHTML.slice(0,60));
    await p.waitForTimeout(500);
    // tab cycling
    const tabs = [];
    for (let i = 0; i < 14; i++) { await p.keyboard.press('Tab'); tabs.push(await p.evaluate(() => { const a = document.activeElement; return (a.closest('#sp-menu') ? 'M:' : a.closest('header') ? 'H:' : 'OUT:') + (a.textContent.trim().slice(0,8)); })); }
    const icon = await p.evaluate(() => { const u = document.querySelector('#sp-menu .sp-menu__sns use'); const bb = u.getBBox(); return u.getAttribute('href') + ' bbox=' + bb.width + 'x' + bb.height; });
    console.log(pg, 'focus right after open:', f1, '| tab order:', tabs.join(','), '| sns icon:', icon);
    await p.locator('#sp-menu .sp-menu__sns').screenshot({ path: OUT + pg.replace('.html','') + '-sp-menu-sns.png' });
    await p.screenshot({ path: OUT + pg.replace('.html','') + '-sp-menu-open.png' });
    // close via Esc then click link in menu to another page
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    await p.click('.menu-btn'); await p.waitForTimeout(400);
    await p.click('#sp-menu a[href="faq.html"]'); await p.waitForLoadState('networkidle');
    console.log('  menu FAQ link ->', p.url());
  }
  // #cat-live fresh load
  const p = await (await b.newContext({ viewport: {width:390,height:844} })).newPage();
  await p.goto(BASE + 'faq.html#cat-live', { waitUntil: 'networkidle' });
  console.log('cat-live fresh:', await p.$$eval('[aria-pressed=true]', x => x.map(e => e.dataset.cat)));
  // header CTA sp sizes & hero pills
  await p.goto(BASE, { waitUntil: 'networkidle' });
  console.log('sp hero btns', JSON.stringify(await p.$$eval('.hero .btn, .header-cta', as => as.map(a => [a.textContent.trim(), Math.round(a.getBoundingClientRect().width), Math.round(a.getBoundingClientRect().height)]))));
  console.log('all .btn heights', JSON.stringify([...new Set(await p.$$eval('main .btn', as => as.map(a => Math.round(a.getBoundingClientRect().height))))]));
  await b.close();
})();
