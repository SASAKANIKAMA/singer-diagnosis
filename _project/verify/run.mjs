// 歌魂GP サイト 自動検証ランナー
// 使い方: node _project/verify/run.mjs   （リポジトリルートで実行）
// checks.json の全チェックを毎回実行する（過去の修正の後戻り検知のため、チェックは消さない）。
// 出力: 各チェックの PASS/FAIL と、スクショ _project/evidence/latest/{page}-{pc|sp}.png
import { readFileSync, mkdirSync, existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { join, extname, resolve } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const ROOT = resolve(process.cwd());
const checks = JSON.parse(readFileSync(join(ROOT, '_project/verify/checks.json'), 'utf8'));
const OUT = join(ROOT, '_project/evidence/latest');
mkdirSync(OUT, { recursive: true });

const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.json': 'application/json' };
const server = createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT) || !existsSync(f)) { res.writeHead(404); return res.end('404'); }
  res.writeHead(200, { 'Content-Type': MIME[extname(f)] || 'application/octet-stream' });
  res.end(readFileSync(f));
});
await new Promise(r => server.listen(0, r));
const BASE = `http://localhost:${server.address().port}`;

const VIEWPORTS = { pc: { width: 1280, height: 800 }, sp: { width: 390, height: 844 } };
const browser = await chromium.launch();
const results = [];
const pageCache = {};

async function open(path, vp) {
  const key = path + vp;
  if (pageCache[key]) return pageCache[key];
  const ctx = await browser.newContext({ viewport: VIEWPORTS[vp] });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  const failed = [];
  page.on('response', r => { if (r.status() >= 400 && r.url().startsWith(BASE)) failed.push(`${r.status()} ${r.url()}`); });
  await page.goto(BASE + path, { waitUntil: 'networkidle' });
  const name = path.replace(/[\/]/g, '_').replace(/^_|_$/g, '') || 'root';
  await page.screenshot({ path: join(OUT, `${name}-${vp}.png`), fullPage: true });
  pageCache[key] = { page, errors, failed };
  return pageCache[key];
}

for (const c of checks) {
  const vps = c.viewports || ['pc', 'sp'];
  for (const vp of vps) {
    let ok = false, detail = '';
    try {
      const { page, errors, failed } = await open(c.page, vp);
      switch (c.type) {
        case 'text': {          // ページ内に文字列が見えている
          const body = await page.evaluate(() => document.body.innerText);
          ok = body.includes(c.text); detail = ok ? '' : `"${c.text}" が見つからない`; break;
        }
        case 'not-text': {      // 文字列が存在しない（削除依頼など）
          const body = await page.evaluate(() => document.body.innerText);
          ok = !body.includes(c.text); detail = ok ? '' : `"${c.text}" が残っている`; break;
        }
        case 'selector': {      // 要素が存在し表示されている
          const el = page.locator(c.selector).first();
          ok = (await el.count()) > 0 && await el.isVisible(); detail = ok ? '' : `${c.selector} が無い/非表示`; break;
        }
        case 'exists': {        // 要素が DOM に存在する（head 内 meta など非表示要素用）
          ok = (await page.locator(c.selector).count()) > 0; detail = ok ? '' : `${c.selector} が無い`; break;
        }
        case 'css': {           // 要素の computed style
          const v = await page.locator(c.selector).first().evaluate((e, prop) => getComputedStyle(e)[prop], c.property);
          ok = v === c.equals; detail = `${c.property}=${v}（期待 ${c.equals}）`; break;
        }
        case 'no-hscroll': {    // 横スクロールが出ない
          const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
          ok = sw <= cw; detail = `scrollWidth=${sw} clientWidth=${cw}`; break;
        }
        case 'no-errors': {     // JSエラー・404 が無い
          ok = errors.length === 0 && failed.length === 0; detail = [...errors, ...failed].join(' | '); break;
        }
        default: detail = `未知の type: ${c.type}`;
      }
    } catch (e) { detail = String(e).slice(0, 200); }
    results.push({ id: c.id, vp, ok, desc: c.desc, detail });
  }
}

await browser.close();
server.close();

let fail = 0;
for (const r of results) {
  if (!r.ok) fail++;
  console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.id.padEnd(10)} [${r.vp}] ${r.desc}${r.ok ? '' : '  ← ' + r.detail}`);
}
console.log(`\n${results.length - fail}/${results.length} PASS  （スクショ: _project/evidence/latest/）`);
process.exit(fail ? 1 : 0);
