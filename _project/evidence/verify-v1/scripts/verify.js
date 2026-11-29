const { chromium } = require('playwright');
const fs = require('fs');
const BASE = 'http://127.0.0.1:8765/utadama-gp/';
const OUT = '/home/user/singer-diagnosis/_project/evidence/verify-v1/';
const VP = { pc: { width: 1280, height: 800 }, sp: { width: 390, height: 844 } };
const log = [];
const L = (...a) => { const s = a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' '); log.push(s); console.log(s); };

(async () => {
  const browser = await chromium.launch();
  // 1) full-page screenshots + metrics
  if (!process.env.SKIP12) for (const pg of ['index.html', 'entry.html', 'faq.html']) {
    for (const v of ['pc', 'sp']) {
      const ctx = await browser.newContext({ viewport: VP[v] });
      const page = await ctx.newPage();
      const errs = [], bad = [];
      page.on('pageerror', e => errs.push(e.message));
      page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
      page.on('response', r => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()); });
      page.on('requestfailed', r => bad.push('FAIL ' + r.url() + ' ' + (r.failure() && r.failure().errorText)));
      await page.goto(BASE + pg, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      // scroll through to trigger reveals
      await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 400) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); } window.scrollTo(0, 0); });
      await page.waitForTimeout(800);
      const m = await page.evaluate(() => {
        const de = document.documentElement;
        const over = [];
        document.querySelectorAll('body *').forEach(el => {
          const r = el.getBoundingClientRect();
          if (r.width && (r.right > de.clientWidth + 1 || r.left < -1)) {
            const cs = getComputedStyle(el);
            if (cs.position !== 'fixed' && !el.closest('.marquee') && !el.closest('[aria-hidden=true]') && !el.closest('.sp-menu')) over.push(el.tagName + '.' + el.className + ' ' + Math.round(r.left) + '-' + Math.round(r.right));
          }
        });
        // tap targets
        const small = [];
        document.querySelectorAll('a, button, summary').forEach(el => {
          const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
          if (!r.width || cs.visibility === 'hidden' || el.closest('.sp-menu:not(.is-open)')) return;
          if (el.classList.contains('skip-link')) return;
          if (r.height < 44 || r.width < 44) small.push((el.textContent.trim().slice(0, 20) || el.getAttribute('aria-label')) + ` [${Math.round(r.width)}x${Math.round(r.height)}] ` + el.className + (el.closest('p,li') && el.closest('p') ? ' (inline)' : ''));
        });
        const fonts = [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family);
        return { sw: de.scrollWidth, cw: de.clientWidth, over: over.slice(0, 15), small, fonts: [...new Set(fonts)] };
      });
      L(`[${pg} ${v}] scrollWidth=${m.sw} clientWidth=${m.cw} errs=${JSON.stringify(errs)} bad=${JSON.stringify(bad)}`);
      L(`  overflow: ${JSON.stringify(m.over)}`);
      L(`  fonts loaded: ${JSON.stringify(m.fonts)}`);
      L(`  small tap targets (<44): ${JSON.stringify(m.small)}`);
      await page.screenshot({ path: `${OUT}${pg.replace('.html', '')}-${v}-full.png`, fullPage: true });
      await page.screenshot({ path: `${OUT}${pg.replace('.html', '')}-${v}-fv.png` });
      await ctx.close();
    }
  }

  // 2) SP menu
  if (!process.env.SKIP12) {
    for (const pg of ['index.html', 'entry.html']) {
      const ctx = await browser.newContext({ viewport: VP.sp });
      const page = await ctx.newPage();
      await page.goto(BASE + pg, { waitUntil: 'networkidle' });
      const btn = page.locator('.menu-btn');
      L(`[menu ${pg}] btn visible=${await btn.isVisible()} box=${JSON.stringify(await btn.boundingBox())}`);
      await btn.click(); await page.waitForTimeout(400);
      L(`  after open: expanded=${await btn.getAttribute('aria-expanded')} menuVisible=${await page.locator('#sp-menu').isVisible()} bodyClass=${await page.evaluate(() => document.body.className)} focus=${await page.evaluate(() => document.activeElement.textContent.trim().slice(0, 20))}`);
      const cells = await page.$$eval('#sp-menu .sp-menu__grid a', as => as.map(a => { const r = a.getBoundingClientRect(); return [a.textContent.trim().slice(0, 12), Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; }));
      L(`  grid: ${JSON.stringify(cells)}`);
      await page.screenshot({ path: `${OUT}${pg.replace('.html', '')}-sp-menu-open.png` });
      // background scroll lock
      L(`  body overflow when open: ${await page.evaluate(() => getComputedStyle(document.body).overflow)}`);
      await page.keyboard.press('Escape'); await page.waitForTimeout(400);
      L(`  after Esc: expanded=${await btn.getAttribute('aria-expanded')} menuVisible=${await page.locator('#sp-menu').isVisible()} focus=${await page.evaluate(() => document.activeElement.className)}`);
      await btn.click(); await page.waitForTimeout(400);
      await btn.click(); await page.waitForTimeout(400);
      L(`  toggle close via btn: expanded=${await btn.getAttribute('aria-expanded')} menuVisible=${await page.locator('#sp-menu').isVisible()}`);
      await btn.click(); await page.waitForTimeout(400);
      await page.locator('#sp-menu a[href$="#award"]').click(); await page.waitForTimeout(1200);
      L(`  after link #award: url=${page.url()} menuVisible=${await page.locator('#sp-menu').isVisible()} awardTop=${await page.evaluate(() => { const e = document.getElementById('award'); return e ? Math.round(e.getBoundingClientRect().top) : null; })} headerH=${await page.evaluate(() => document.getElementById('site-header').getBoundingClientRect().height)}`);
      await page.screenshot({ path: `${OUT}${pg.replace('.html', '')}-sp-menu-after-award.png` });
      // icon in sp-menu
      await btn.click(); await page.waitForTimeout(400);
      const iconBox = await page.evaluate(() => { const u = document.querySelector('#sp-menu .sp-menu__sns svg use'); const s = u.closest('svg'); const b = u.getBBox ? u.getBBox() : null; return { href: u.getAttribute('href'), bbox: b && { w: b.width, h: b.height } }; });
      L(`  sp-menu sns icon: ${JSON.stringify(iconBox)}`);
      await page.locator('#sp-menu .sp-menu__sns').screenshot({ path: `${OUT}${pg.replace('.html', '')}-sp-menu-sns.png` });
      await ctx.close();
    }
  }

  // 3) anchors on all pages (PC + SP)
  for (const v of ['pc', 'sp']) {
    for (const pg of ['index.html', 'entry.html', 'faq.html']) {
      const ctx = await browser.newContext({ viewport: VP[v] });
      const page = await ctx.newPage();
      await page.goto(BASE + pg, { waitUntil: 'networkidle' });
      const links = await page.$$eval('a[href]', as => as.map(a => a.getAttribute('href')));
      const internal = [...new Set(links.filter(h => !/^https?:/.test(h)))];
      const res = [];
      for (const h of internal) {
        const [file, hash] = h.startsWith("#") ? [pg, h.slice(1)] : h.split("#");
        const target = h.startsWith('#') ? pg : file;
        const ok = await page.evaluate(async ([target, hash]) => {
          const r = await fetch(target); if (!r.ok) return 'HTTP ' + r.status;
          if (!hash) return 'ok';
          const t = await r.text(); const d = new DOMParser().parseFromString(t, 'text/html');
          return d.getElementById(hash) ? 'ok' : 'MISSING #' + hash;
        }, [target, hash]);
        res.push(h + '=' + ok);
      }
      L(`[anchors ${pg} ${v}] ${res.filter(r => !r.endsWith('=ok')).join(', ') || 'all ok'} (${res.length} checked)`);
      if (v === 'pc' && pg === 'index.html') {
        // click each gnav link and check target under header
        for (const a of await page.$$eval('.gnav a', as => as.map(a => a.getAttribute('href')))) {
          if (!a.startsWith('#')) continue;
          await page.locator(`.gnav a[href="${a}"]`).click(); await page.waitForTimeout(900);
          const info = await page.evaluate((id) => { const e = document.querySelector(id); const h = document.getElementById('site-header').getBoundingClientRect().bottom; const t = e.querySelector('h2') || e; return { top: Math.round(t.getBoundingClientRect().top), headerBottom: Math.round(h) }; }, a);
          L(`  gnav ${a}: h2top=${info.top} headerBottom=${info.headerBottom} ${info.top >= info.headerBottom ? 'OK(visible)' : 'HIDDEN under header'}`);
        }
        const navBox = await page.$$eval('.gnav a, .header-cta', as => as.map(a => { const r = a.getBoundingClientRect(); return [a.textContent.trim(), Math.round(r.width), Math.round(r.height), getComputedStyle(a).display !== 'none' && r.width > 0]; }));
        L(`  PC header items: ${JSON.stringify(navBox)}`);
      }
      await ctx.close();
    }
  }

  // 4) external links
  {
    const ctx = await browser.newContext({ viewport: VP.pc });
    const page = await ctx.newPage();
    const all = {};
    for (const pg of ['index.html', 'entry.html', 'faq.html']) {
      await page.goto(BASE + pg, { waitUntil: 'networkidle' });
      const ext = await page.$$eval('a[href^="http"]', as => as.map(a => [a.href, a.target, a.rel]));
      ext.forEach(([h, t, r]) => { all[h] = all[h] || []; all[h].push(pg + (t === '_blank' ? '' : ' (no _blank)') + (r.includes('noopener') ? '' : ' (no noopener)')); });
    }
    for (const [h, p] of Object.entries(all)) L(`[ext] ${decodeURI(h)}  <- ${[...new Set(p)].join(',')}`);
    // decode share
    await page.goto(BASE, { waitUntil: 'networkidle' });
    const share = await page.getAttribute('#share-x', 'href');
    const u = new URL(share); L(`[share] host=${u.host}${u.pathname} text=${JSON.stringify(u.searchParams.get('text'))} url=${u.searchParams.get('url')}`);
    await ctx.close();
  }

  // 5) FAQ filter + accordion
  for (const v of ['pc', 'sp']) {
    const ctx = await browser.newContext({ viewport: VP[v] });
    const page = await ctx.newPage();
    await page.goto(BASE + 'faq.html', { waitUntil: 'networkidle' });
    for (const cat of ['entry', 'judge', 'live', 'other', 'all']) {
      await page.locator(`.faq-filter [data-cat="${cat}"]`).click(); await page.waitForTimeout(200);
      const st = await page.evaluate((cat) => { const items = [...document.querySelectorAll('.faq-item')]; const vis = items.filter(i => i.getBoundingClientRect().height > 0); const wrong = vis.filter(i => cat !== 'all' && i.dataset.cat !== cat).length; const pressed = [...document.querySelectorAll('.faq-filter [aria-pressed=true]')].map(b => b.dataset.cat); return { vis: vis.length, total: items.length, wrong, pressed }; }, cat);
      L(`[faq ${v}] filter ${cat}: visible=${st.vis}/${st.total} wrong=${st.wrong} pressed=${st.pressed}`);
      if (cat === 'judge') await page.screenshot({ path: `${OUT}faq-${v}-filter-judge.png`, fullPage: true });
    }
    const first = page.locator('.faq-item').first();
    await first.locator('summary').click(); await page.waitForTimeout(300);
    const open1 = await first.evaluate(d => d.open);
    const ah = await first.locator('.faq-item__a').evaluate(e => e.getBoundingClientRect().height);
    await page.screenshot({ path: `${OUT}faq-${v}-open.png` });
    await first.locator('summary').click(); await page.waitForTimeout(300);
    L(`[faq ${v}] accordion: opened=${open1} answerHeight=${Math.round(ah)} closedAgain=${!(await first.evaluate(d => d.open))}`);
    // keyboard
    await first.locator('summary').focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(200);
    L(`[faq ${v}] keyboard Enter opens: ${await first.evaluate(d => d.open)}`);
    await page.goto(BASE + 'faq.html#cat-live', { waitUntil: 'networkidle' });
    L(`[faq ${v}] #cat-live: pressed=${await page.$$eval('.faq-filter [aria-pressed=true]', b => b.map(x => x.dataset.cat))}`);
    await ctx.close();
  }

  // 6) reduced motion
  for (const rm of ['no-preference', 'reduce']) {
    const ctx = await browser.newContext({ viewport: VP.pc, reducedMotion: rm });
    const page = await ctx.newPage();
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.evaluate(() => window.scrollTo(0, 50)); await page.waitForTimeout(300);
    const an = await page.evaluate(() => {
      const running = document.getAnimations().filter(a => a.playState === 'running').map(a => (a.animationName || a.constructor.name) + '@' + (a.effect && a.effect.target && a.effect.target.className && a.effect.target.className.baseVal === undefined ? a.effect.target.className : (a.effect.target.tagName || '')));
      const t1 = getComputedStyle(document.querySelector('.marquee__track')).transform;
      const rev = [...document.querySelectorAll('.reveal')].map(e => getComputedStyle(e).opacity);
      const neon = getComputedStyle(document.querySelector('.neon-logo__main') || document.querySelector('.neon-logo')).animationName;
      const sb = getComputedStyle(document.documentElement).scrollBehavior;
      return { running: [...new Set(running)], marquee: t1, revealOpacity: [...new Set(rev)], neon, sb };
    });
    await page.waitForTimeout(1000);
    const t2 = await page.evaluate(() => getComputedStyle(document.querySelector('.marquee__track')).transform);
    // scroll to bottom and check reveal elements visible
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 300) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 30)); } });
    await page.waitForTimeout(500);
    const hidden = await page.evaluate(() => [...document.querySelectorAll('.reveal')].filter(e => getComputedStyle(e).opacity !== '1').length);
    L(`[motion ${rm}] running=${JSON.stringify(an.running)} neonAnim=${an.neon} marquee t0=${an.marquee} t+1s=${t2} revealOpacities=${an.revealOpacity} hiddenRevealAfterScroll=${hidden} scrollBehavior=${an.sb}`);
    await ctx.close();
  }

  // 7) contrast of text
  {
    const ctx = await browser.newContext({ viewport: VP.sp });
    const page = await ctx.newPage();
    for (const pg of ['index.html', 'entry.html', 'faq.html']) {
      await page.goto(BASE + pg, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.querySelectorAll('details').forEach(d => d.open = true));
      const low = await page.evaluate(() => {
        function parse(c) { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p[3] === undefined ? 1 : p[3] }; }
        function lum({ r, g, b }) { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); }
        function bgOf(el) { let stack = []; while (el) { const cs = getComputedStyle(el); const c = parse(cs.backgroundColor); if (cs.backgroundImage !== 'none') return null; if (c && c.a > 0) { stack.push(c); if (c.a >= 1) break; } el = el.parentElement; } let base = { r: 11, g: 5, b: 7 }; for (let i = stack.length - 1; i >= 0; i--) { const c = stack[i]; base = { r: c.r * c.a + base.r * (1 - c.a), g: c.g * c.a + base.g * (1 - c.a), b: c.b * c.a + base.b * (1 - c.a) }; } return base; }
        const out = [];
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        const seen = new Set();
        while (walker.nextNode()) {
          const n = walker.currentNode; if (!n.textContent.trim()) continue; const el = n.parentElement; if (seen.has(el)) continue; seen.add(el);
          const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || el.closest('[aria-hidden=true]') || el.closest('.sp-menu') || el.closest('.visually-hidden') || el.closest('.skip-link')) continue;
          const r = el.getBoundingClientRect(); if (!r.width) continue;
          const fg = parse(cs.color); const bg = bgOf(el); if (!fg || !bg) continue;
          if (cs.webkitTextFillColor && cs.webkitTextFillColor.includes('rgba(0, 0, 0, 0)')) continue;
          const L1 = lum(fg), L2 = lum(bg); const ratio = (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05);
          const size = parseFloat(cs.fontSize), bold = parseInt(cs.fontWeight) >= 700; const need = (size >= 24 || (size >= 18.66 && bold)) ? 3 : 4.5;
          if (ratio * (fg.a) < need) out.push(`${el.tagName}.${el.className} "${n.textContent.trim().slice(0, 18)}" ${ratio.toFixed(2)} (fg ${cs.color}, ${size}px)`);
        }
        return out;
      });
      L(`[contrast ${pg}] low: ${JSON.stringify(low)}`);
    }
    await ctx.close();
  }

  // 8) section screenshots SP for detail viewing
  {
    const ctx = await browser.newContext({ viewport: VP.sp });
    const page = await ctx.newPage();
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 400) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 50)); } });
    await page.waitForTimeout(800);
    for (const id of ['about', 'schedule', 'point', 'judges', 'award', 'live', 'archive', 'share']) {
      await page.locator('#' + id).screenshot({ path: `${OUT}index-sp-sec-${id}.png` });
    }
    await page.locator('footer').screenshot({ path: `${OUT}index-sp-footer.png` });
    const ctx2 = await browser.newContext({ viewport: VP.pc });
    const p2 = await ctx2.newPage();
    await p2.goto(BASE, { waitUntil: 'networkidle' });
    await p2.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 400) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 50)); } });
    await p2.waitForTimeout(800);
    for (const id of ['about', 'schedule', 'point', 'judges', 'award', 'live', 'archive', 'share']) {
      await p2.locator('#' + id).screenshot({ path: `${OUT}index-pc-sec-${id}.png` });
    }
    await p2.locator('footer').screenshot({ path: `${OUT}index-pc-footer.png` });
    await p2.evaluate(() => window.scrollTo(0, 900)); await p2.waitForTimeout(400);
    await p2.screenshot({ path: `${OUT}index-pc-scrolled-header.png` });
    await ctx.close(); await ctx2.close();
  }
  fs.writeFileSync(OUT + 'playwright-log.txt', log.join('\n') + '\n');
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
