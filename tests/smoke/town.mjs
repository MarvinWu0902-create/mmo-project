// 走進餘燈街角：推門、說話、25 種互動、日夜天氣與手機操作。用法：npm run build && npm run smoke:town
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const shots = new URL('../../test-results/', import.meta.url).pathname;
mkdirSync(shots, { recursive: true });
const server = await preview({ root: new URL('../../apps/client', import.meta.url).pathname, preview: { port: 5312, host: '127.0.0.1' } });
const url = 'http://127.0.0.1:5312/';
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const errors = [];
async function open(options) {
  const page = await (await browser.newContext(options)).newPage();
  page.setDefaultTimeout(120000);
  page.on('pageerror', (e) => errors.push(e.stack ?? e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text().slice(0, 600)); });
  page.on('response', (r) => { if (r.url().startsWith(url) && r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
  await page.goto(`${url}#test`);
  await page.waitForFunction('document.body.dataset.ready');
  const b = page.getByRole('button', { name: '走進餘燈街角' });
  await (options.hasTouch ? b.tap() : b.click());
  await page.waitForFunction("game.town && game.phase === 'play'");
  return page;
}
try {
  const pc = await open({ viewport: { width: 420, height: 260 } });
  // 朝門走，門會自己被推開，人走進屋裡
  await pc.evaluate('game.town.place([0.6, 0, 5.2], 0)');
  await pc.keyboard.down('KeyW');
  await pc.waitForFunction('game.town.town.indoors');
  await pc.keyboard.up('KeyW');
  // 不動滑鼠時，視角不會自己轉
  const turn = await pc.evaluate(async () => { const a = game.camera.rotation.clone(); game.input.hit(null); await new Promise((r) => setTimeout(r, 1500)); return Math.hypot(game.camera.rotation.x - a.x, game.camera.rotation.y - a.y); });
  assert.ok(turn < 0.01, `視角自己轉了 ${turn}`);
  // 逐一做過全部互動。只推進規則與動作，不畫出來，速度比較快
  const left = await pc.evaluate(() => {
    const t = game.town, run = (s) => { for (let i = 0; i < s * 20; i++) t.advance(0.05, true); };
    const home = { potlid: [-4.4, 0.34, -2.5], chest: [-2.6, 3.54, -0.3], basin: [-0.6, 3.54, -2.6], bedlamp: [-3.1, 3.54, -2.3], lute: [1.3, 3.54, 2.5], journal: [-3.4, 3.54, 2.6] };
    const names = ['door', 'knock', 'sit', 'talk', 'lift', 'stoke', 'drink', 'eat', 'bowl', 'lamp', 'doorlamp', 'read', 'strum', 'wash', 'chest', 'badge', 'pet', 'draw', 'ring', 'notice', 'touch', 'apple', 'push', 'smell', 'tree'];
    for (const u of names) {
      const q = t.targets().find((z) => z.use === u);
      if (!q) continue;
      const p = home[q.id] ?? [q.pos.x, q.pos.y > 3 ? 3.54 : 0, q.pos.z + 0.8];
      t.place(p, 0);
      run(0.2); q.go(); run(5);
      if (t.chat) { for (let i = 0; i < 9 && t.chat; i++) { t.use(); run(0.5); } }
      if (!document.getElementById('page').hidden) document.getElementById('page').click();
      if (t.town.player.seat !== null) t.town.sit(null);
      if (t.motion) return [`${u} 沒有結束`];
    }
    return names.filter((n) => !t.done.has(n));
  });
  assert.deepEqual(left, [], '還有沒做成的互動');
  // 四種時段 × 四種天氣都畫得出來
  for (const [i, [h, w]] of [[7.4, 'fog'], [12.5, 'clear'], [17.4, 'wind'], [21, 'rain']].entries()) {
    await pc.evaluate(([h, w]) => { const t = game.town; t.setHour(h); t.setWeather(w); t.place([2.5, 0, 11.8], 0.5); for (let i = 0; i < 300; i++) t.advance(0.05, true); }, [h, w]);
    await pc.waitForTimeout(700);
    await pc.screenshot({ path: `${shots}town-${i}.png` });
  }
  const info = await pc.evaluate('game.info()');
  assert.ok(info.triangles < 1400000 && info.calls < 420, `負擔過重：${JSON.stringify(info)}`);
  await pc.evaluate("document.getElementById('stop').click()");
  await pc.getByRole('button', { name: '回主選單' }).click();
  await pc.getByRole('button', { name: '先去練習場' }).click();
  await pc.waitForFunction("game.phase === 'play' && document.body.classList.contains('town') === false");
  await pc.close();

  const phone = await open({ viewport: { width: 740, height: 340 }, hasTouch: true, isMobile: true });
  await phone.evaluate(() => { const t = game.town, r = t.town.residents.find((q) => q.id === 'yadou'); for (const q of t.town.residents) if (q !== r) { q.pos = [9, 0, 14]; } r.path = []; r.seat = null; r.task = { at: 'plaza', act: 'idle', time: 999 }; r.act = 'idle'; r.pos = [0, 0, 9]; t.place([r.pos[0], r.pos[1], r.pos[2] - 1.5], Math.PI, -0.3); });
  await phone.locator('#use').tap();
  await phone.waitForFunction("!document.getElementById('say').hidden");
  await phone.waitForTimeout(600);
  await phone.screenshot({ path: `${shots}town-phone.png` });
  await phone.locator('#stop').tap();
  await phone.waitForFunction("game.phase === 'pause'");
  await phone.screenshot({ path: `${shots}town-pause.png` });
  await phone.getByRole('button', { name: '繼續' }).tap();
  await phone.waitForFunction("game.phase === 'play'");
  await phone.waitForTimeout(500);
  const light = await phone.evaluate('game.info()');
  assert.ok(light.triangles < 800000, `手機三角形過多：${light.triangles}`);
  assert.deepEqual(errors, []);
  console.log('街角試玩通過', info, light);
} finally {
  await browser.close();
  await server.close();
}
