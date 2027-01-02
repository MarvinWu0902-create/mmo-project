// 電腦介面：推門就能轉頭、九張紙都能用鍵盤開關、Esc 一律能關、三種畫面大小不溢出、字夠大夠清楚。用法：npm run build && node tests/smoke/ui.mjs（OUT 指定截圖資料夾）
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const shots = process.env.OUT ? `${process.env.OUT}/` : new URL('../../test-results/', import.meta.url).pathname; mkdirSync(shots, { recursive: true });
const PORT = Number(process.env.PORT ?? 5316), server = await preview({ root: new URL('../../apps/client', import.meta.url).pathname, preview: { port: PORT, host: '127.0.0.1' } }), url = `http://127.0.0.1:${PORT}/`;
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const errors = [], faults = [], sizes = process.env.ONLY ? [process.env.ONLY.split('x').map(Number)] : [[1280, 720], [1920, 1080], [2560, 1440]], PAGES = [['self', 'KeyP'], ['bag', 'KeyI'], ['arts', 'KeyK'], ['quests', 'KeyJ'], ['legends', 'KeyL'], ['folk', 'KeyO'], ['trade', 'KeyB'], ['prefs', 'KeyH']];
/** 一張紙裡每個字的大小與對比，以及有沒有東西跑出去。 */
const inspect = (page, sel) => page.evaluate((sel) => {
  const root = document.querySelector(sel), bad = [], R = root.getBoundingClientRect(), rgb = (s) => { const m = s.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0, 0]; return [m[0], m[1], m[2], m[3] ?? 1]; }, lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  if (R.left < -1 || R.top < -1 || R.right > innerWidth + 1 || R.bottom > innerHeight + 1) bad.push(`整張超出畫面 ${[R.left, R.top, R.right, R.bottom].map(Math.round)}`);
  const under = (e) => { const l = []; for (let q = e; q; q = q.parentElement) { const c = rgb(getComputedStyle(q).backgroundColor); if (c[3] > 0) l.push(c); if (c[3] >= 1 || q === root) break; } let b = [253, 244, 223]; for (const c of l.reverse()) b = b.map((v, i) => v * (1 - c[3]) + c[i] * c[3]); return b; };
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), name = (e) => `${e.tagName.toLowerCase()}.${typeof e.className === 'string' ? e.className : ''}「${e.textContent.trim().slice(0, 12)}」`; let least = 99, low = 99;
  for (let n; (n = walk.nextNode());) { const e = n.parentElement; if (!n.data.trim() || e.closest('svg') || !e.checkVisibility({ opacityProperty: true })) continue; const s = getComputedStyle(e), px = parseFloat(s.fontSize); least = Math.min(least, px); if (px < 14.95) bad.push(`字太小 ${px.toFixed(1)} ${name(e)}`); const a = lum(rgb(s.color)), b = lum(under(e)), k = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); low = Math.min(low, k); if (k < 4.5) bad.push(`對比 ${k.toFixed(2)} ${name(e)}`); }
  for (const e of root.querySelectorAll('*')) { if (e.closest('svg') || e.closest('.stamp') || e.closest('.rings')) continue; const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue; if (r.right > R.right + 2 || r.left < R.left - 2) bad.push(`跑到紙外 ${name(e)}`); const s = getComputedStyle(e); if (e.scrollWidth > e.clientWidth + 3 && e.clientWidth && s.display !== 'inline' && s.textOverflow !== 'ellipsis' && !e.querySelector('.rings')) bad.push(`橫向溢出 ${e.scrollWidth}>${e.clientWidth} ${name(e)}`); }
  return { bad: [...new Set(bad)], least, low };
}, sel);
try {
  for (const [width, height] of sizes) {
    const page = await (await browser.newContext({ viewport: { width, height } })).newPage(), size = `${width}x${height}`, snap = (k) => (width === 1920 || process.env.ALL ? page.screenshot({ path: `${shots}${k}${width === 1920 ? '' : `-${width}`}.png` }) : null); page.setDefaultTimeout(180000);
    page.on('pageerror', (e) => errors.push(e.stack ?? e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text().slice(0, 500)); });
    await page.goto(`${url}#test`); await page.waitForFunction('document.body.dataset.ready'); await page.waitForFunction("document.getElementById('menu').classList.contains('lit')"); await page.waitForTimeout(4000); await snap('01-title');
    // 按一下任何地方：門開了，同一下滑鼠就在手上
    await page.mouse.click(width * 0.7, height * 0.4); await page.waitForFunction("game.phase === 'play' && game.locked"); const yaw = await page.evaluate('game.input.yaw'); await page.mouse.move(width * 0.7 + 90, height * 0.4); await page.waitForFunction((y) => Math.abs(game.input.yaw - y) > 0.05, yaw); assert.ok(await page.evaluate("document.getElementById('gate').hidden"), '已經鎖住就不該再說要點');
    await page.evaluate('game.demo()'); await page.waitForTimeout(2500); await snap('02-hud-town');
    const key = (k) => page.keyboard.press(k), open = (id) => page.waitForFunction((id) => !!document.querySelector(`.paper.${id}`), id), count = () => page.evaluate("document.querySelectorAll('.paper').length"), least = {};
    for (const [i, [id, k]] of PAGES.entries()) {
      await key(k); await open(id); await page.mouse.move(3, height - 3); await page.waitForTimeout(250); if (id === 'bag') { for (const q of ['ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter']) await key(q); await page.waitForTimeout(450); assert.equal(await count(), 1, '在紙上按 Enter 是選東西，不是說話'); } if (id === 'trade') { await page.evaluate("game.face.open('trade', { at: 'place:b29' })"); await page.waitForTimeout(250); } assert.equal(await page.evaluate('game.locked'), false, `${id} 打開後滑鼠要放開`); await snap(`${String(i + 3).padStart(2, '0')}-${id}`);
      const q = await inspect(page, `.paper.${id}`); least[id] = `${q.least.toFixed(1)}px ${q.low.toFixed(1)}`; faults.push(...q.bad.map((b) => `${size} ${id}` + `：${b}`));
      await key(i % 2 ? k : 'Escape'); await page.waitForFunction((id) => !document.querySelector(`.paper.${id}`), id); assert.equal(await page.evaluate('game.phase'), 'play', `${id} 關掉後要接著走`); await page.waitForFunction('game.locked');
    }
    for (const [n, go] of [['12-board', "game.face.open('quests', { board: 'place:town.board' })"], ['13-bench', "game.face.open('trade', { bench: 'forge' })"]]) { await page.evaluate(go); await page.waitForTimeout(250); await snap(n); const q = await inspect(page, '.paper'); faults.push(...q.bad.map((b) => `${size} ${n}` + `：${b}`)); await key('Escape'); }
    // 地圖也是一張紙：同一個鍵開、同一個鍵關，世界不停
    await key('KeyM'); await page.waitForFunction("!!document.querySelector('#page:not([hidden]) canvas.map')"); const t = await page.evaluate('game.town.town.time'); await page.waitForFunction((t) => game.town.town.time > t, t); await page.waitForTimeout(300); await snap('11-map'); faults.push(...(await inspect(page, '#page article')).bad.map((b) => `${size} 地圖` + `：${b}`)); await key('KeyM'); await page.waitForFunction("document.getElementById('page').hidden"); await page.waitForFunction('game.locked');
    // 兩張並排，Tab 全收；沒東西可關的時候 Esc 才是暫停，再按就回來
    await key('KeyP'); await key('KeyI'); assert.equal(await count(), 2); await page.waitForTimeout(200); await snap('14-two'); await key('KeyK'); assert.equal(await count(), 2, '最多兩張'); await key('Tab'); assert.equal(await count(), 0); await page.waitForFunction('game.locked');
    await page.evaluate("game.host.grab(true)"); await page.evaluate("game.host.grab(false)"); await page.evaluate('document.exitPointerLock()'); await page.waitForFunction("game.phase === 'pause'"); await page.waitForTimeout(300); await snap('15-pause'); faults.push(...(await inspect(page, '#panel')).bad.map((b) => `${size} 暫停` + `：${b}`));
    await page.getByRole('button', { name: '怎麼操作' }).click(); await key('Escape'); assert.equal(await page.evaluate("document.getElementById('title').textContent"), '暫停', 'Esc 先回上一頁'); await key('Escape'); await page.waitForFunction("game.phase === 'play'");
    // 滑鼠沒有交到手上，一定說得出來
    await page.evaluate("game.input.lock = () => {}; document.exitPointerLock()"); await page.waitForFunction("game.phase === 'pause'"); await key('Escape'); await page.waitForFunction("game.phase === 'play' && !document.getElementById('gate').hidden"); await snap('16-gate'); await page.evaluate('delete game.input.lock'); await page.mouse.click(width / 2, height / 2); await page.waitForFunction("game.locked && document.getElementById('gate').hidden");
    // 被攻擊時，紙自己收起來
    await key('KeyI'); await open('bag'); await page.evaluate("game.town.duel.hear([{ type: 'warn', at: [0, 0, 0] }])"); await page.waitForFunction("!document.querySelector('.paper') && game.locked");
    // 說話、表情、隨身
    await key('Enter'); await page.keyboard.type('有人嗎'); await key('Enter'); assert.match(await page.evaluate("document.querySelector('.log').textContent"), /有人嗎/); assert.equal(await page.evaluate('game.input.paper'), false); await page.keyboard.down('KeyZ'); await page.mouse.move(width * 0.7, height * 0.4); await page.mouse.move(width * 0.7 + 60, height * 0.4); await page.waitForTimeout(100); await snap('17-emote'); await page.keyboard.up('KeyZ'); assert.ok(await page.evaluate("document.getElementById('gestures').hidden")); await page.keyboard.down('KeyZ'); assert.ok(await page.evaluate("!document.getElementById('gestures').hidden"), '按住 Z 是表情輪'); await key('Digit1'); await page.keyboard.up('KeyZ'); assert.match(await page.evaluate("document.querySelector('.log').textContent"), /揮手/);
    // 說話的紙、眼前能做的事
    await page.evaluate(() => { const t = game.town, r = t.town.residents.find((q) => q.id === 'heling'); r.path = []; r.seat = null; r.task = { at: 'plaza', act: 'idle', time: 999 }; r.act = 'idle'; r.pos = [0, 0, 9]; t.place([0.1, 0, 10.6], 0, 0); }); await page.waitForFunction("/說話/.test(document.getElementById('use').textContent)"); await page.waitForTimeout(400); await snap('18-prompt'); await key('KeyF'); await page.waitForFunction('!!game.town.chat'); await page.waitForTimeout(500); await snap('19-talk'); await page.evaluate('game.town.endTalk()');
    // 空白鍵是跳，Q 在城裡不會跳
    await page.evaluate('game.town.place([0, 0, 12], 0)'); await page.waitForTimeout(400); await key('KeyQ'); await page.waitForTimeout(150); assert.ok(await page.evaluate('game.town.town.player.ground'), 'Q 不是跳'); await key('Space'); await page.waitForFunction('!game.town.town.player.ground');
    // 城外拔劍：血、劍技、隨身都看得到，不擋中間
    await page.evaluate("{ const t = game.town; t.toGate(0); }"); await page.waitForTimeout(700); await snap('20-hud-wild'); await key('KeyR'); await page.waitForFunction('game.town.prowl.armed'); await page.waitForTimeout(900); await snap('21-hud-armed'); const arts = await page.evaluate("[...document.querySelectorAll('#belt .spot')].map((e) => { const r = e.getBoundingClientRect(); return r.bottom <= innerHeight && r.top > innerHeight * 0.8; })"); assert.equal(arts.length, 8); assert.ok(arts.every(Boolean), '劍技與隨身要在畫面下緣'); await key('KeyR');
    // 舊的按鍵一鍵換回來
    await key('KeyH'); await open('prefs'); await page.locator('.paper.prefs button', { hasText: '沿用以前的' }).click(); assert.deepEqual(await page.evaluate('[game.set.keys.jump, game.set.keys.dodge, game.set.keys.art1]'), ['KeyV', 'Space', 'KeyQ']); await page.locator('.paper.prefs button', { hasText: '新的排法' }).click(); assert.equal(await page.evaluate('game.set.keys.jump'), 'Space'); await key('Escape');
    await page.context().close(); console.log(`${size} 通過`, least);
  }
  assert.deepEqual(faults, []); assert.deepEqual(errors, []); console.log('介面通過');
} finally { await browser.close(); await server.close(); }
