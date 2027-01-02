// 打開真正的瀏覽器玩一局：選單、鍵鼠、觸控、對戰、死亡、重來。
// 用法：npm run build && npm run smoke（可用 CHROME 指定瀏覽器路徑）
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const shots = new URL('../../test-results/', import.meta.url).pathname;
mkdirSync(shots, { recursive: true });
const server = await preview({ root: new URL('../../apps/client', import.meta.url).pathname, preview: { port: 5310, host: '127.0.0.1' } });
const url = 'http://127.0.0.1:5310/';
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const errors = [];
/** 不動視角連續揮砍，量測鏡頭。回傳每秒轉動角度與位移的最大值。 */
const steady = (page) => page.evaluate(async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  game.begin('practice');
  await wait(600);
  game.arena.player.pos = [0, 0, 3.3];
  game.input.yaw = 0.45;
  await wait(500);
  const cam = game.camera, log = [];
  let on = true;
  const tick = (t) => { log.push([t, cam.rotation.x, cam.rotation.y, cam.position.x, cam.position.y, cam.position.z]); if (on) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  for (let i = 0; i < 4; i++) { game.input.hit(null); await wait(700); }
  on = false;
  const top = { turn: 0, move: 0 };
  for (let i = 1; i < log.length; i++) {
    const a = log[i - 1], b = log[i], dt = Math.max(1 / 60, (b[0] - a[0]) / 1000);
    top.turn = Math.max(top.turn, (Math.hypot(b[1] - a[1], b[2] - a[2]) * 180) / Math.PI / dt);
    top.move = Math.max(top.move, Math.hypot(b[3] - a[3], b[4] - a[4], b[5] - a[5]) / dt);
  }
  return top;
});
async function open(options, path = '#test') {
  const page = await (await browser.newContext(options)).newPage();
  page.on('pageerror', (e) => errors.push(e.stack ?? e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  page.on('response', (r) => { if (r.url().startsWith(url) && r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
  await page.goto(url + path);
  await page.waitForFunction('document.body.dataset.ready', undefined, { timeout: 90000 });
  return page;
}
try {
  const pc = await open({ viewport: { width: 480, height: 300 } });
  await pc.getByRole('button', { name: '練習', exact: true }).click(); await pc.getByRole('button', { name: '先去練習場' }).click();
  await pc.waitForTimeout(600);
  await pc.keyboard.down('KeyW');
  await pc.waitForFunction('game.arena.player.pos[2] < 3.2', undefined, { timeout: 30000 });
  await pc.keyboard.up('KeyW');
  await pc.mouse.down(); await pc.mouse.up();
  await pc.waitForFunction('game.arena.score.hits > 0', undefined, { timeout: 30000 });
  await pc.screenshot({ path: `${shots}practice.png` });
  // 對戰：看到攻擊就格擋，平時揮砍
  await pc.evaluate(() => {
    game.begin('hunt');
    const a = game.arena, step = a.step.bind(a);
    a.step = (dt, i) => {
      const q = a.player.pos, w = a.wolves.filter((x) => x.alive).sort((x, y) => Number(y.attacking) - Number(x.attacking))[0];
      if (!w) return step(dt, i);
      const dx = w.pos[0] - q[0], dz = w.pos[2] - q[2], d = Math.hypot(dx, dz);
      game.input.yaw = Math.atan2(-dx, -dz);
      const guard = (w.state === 'bite' && w.t > w.tell - 0.06 && w.t < w.tell + 0.1) || (w.state === 'leap' && w.t > 0.14);
      const hit = w.state === 'broken' || w.state === 'land' || w.state === 'hurt';
      return step(dt, { ...i, yaw: game.input.yaw, pitch: -0.3, z: hit && d > 1.7 ? 1 : 0, block: guard, attack: hit && d < 2.3 ? 'left' : null });
    };
  });
  await pc.waitForFunction('game.arena.score.kills >= 2 || game.arena.over', undefined, { timeout: 150000 });
  assert.ok(await pc.evaluate('game.arena.score.kills >= 2 && game.arena.score.parries >= 1'), '機器人應能彈反並擊倒狼');
  const info = await pc.evaluate('game.info()');
  assert.ok(info.calls < 300, `繪製呼叫過多：${info.calls}`);
  assert.ok(info.triangles < 800000, `三角形過多：${info.triangles}`);
  await pc.evaluate(() => { const a = game.arena; delete a.step; a.player.hp = 1; });
  await pc.waitForFunction("game.phase === 'dead'", undefined, { timeout: 90000 });
  await pc.screenshot({ path: `${shots}dead.png` });
  await pc.getByRole('button', { name: '再來一次' }).click();
  await pc.waitForFunction("game.phase === 'play' && game.arena.player.hp === 100", undefined, { timeout: 30000 });

  const phone = await open({ viewport: { width: 640, height: 320 }, hasTouch: true, isMobile: true });
  await phone.getByRole('button', { name: '練習', exact: true }).tap(); await phone.getByRole('button', { name: '先去練習場' }).tap();
  await phone.waitForTimeout(500);
  const cdp = await phone.context().newCDPSession(phone);
  const touch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  const mid = async (s) => { const r = await phone.locator(s).boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
  const pad = await mid('#pad'), guard = await mid('[data-hold=block]');
  await touch('touchStart', [{ ...pad, id: 1 }]);
  await touch('touchMove', [{ x: pad.x, y: pad.y - 40, id: 1 }]);
  await phone.waitForFunction('game.arena.player.pos[2] < 5', undefined, { timeout: 30000 });
  await touch('touchStart', [{ x: pad.x, y: pad.y - 40, id: 1 }, { ...guard, id: 2 }]);
  await phone.waitForFunction('game.arena.player.blocking', undefined, { timeout: 30000 });
  await touch('touchEnd', []);
  await phone.waitForFunction('!game.arena.player.blocking', undefined, { timeout: 30000 });
  await phone.screenshot({ path: `${shots}phone.png` });
  for (const [name, page] of [['電腦', pc], ['手機', phone]]) {
    const top = await steady(page);
    console.log(`${name}攻擊時的鏡頭`, top);
    assert.ok(top.turn < 5, `${name}攻擊時鏡頭自己轉動：每秒 ${top.turn.toFixed(0)} 度`);
    assert.ok(top.move < 3, `${name}攻擊時鏡頭跳動：每秒 ${top.move.toFixed(1)} 公尺`);
  }
  await open({ viewport: { width: 480, height: 300 } }, 'samples.html');
  assert.deepEqual(errors, []);
  console.log('試玩通過', info);
} finally {
  await browser.close();
  await server.close();
}
