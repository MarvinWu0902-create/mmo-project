// 逐格拍下一場戰鬥，用來檢查每個瞬間的畫面。輸出在 test-results/film。
// 用法：node tests/smoke/film.mjs [寬x高] [波數] [秒數] [reader|masher] [touch]
import { mkdirSync, rmSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const [size = '640x400', wave = '1', seconds = '10', bot = 'reader', touch] = process.argv.slice(2);
const [width, height] = size.split('x').map(Number);
const root = new URL('../../', import.meta.url).pathname, out = `${root}test-results/film/`;
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const server = await createServer({ root: `${root}apps/client`, server: { port: 5320, host: '127.0.0.1' } });
await server.listen();
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await (await browser.newContext({ viewport: { width, height }, hasTouch: !!touch, isMobile: !!touch })).newPage();
  await page.goto('http://127.0.0.1:5320/#test');
  await page.waitForFunction('document.body.dataset.ready', undefined, { timeout: 90000 });
  await page.evaluate(async ({ path, wave, bot }) => {
    const bots = await import(path);
    game.begin('hunt');
    const a = game.arena, step = a.step.bind(a), play = bots[bot](3);
    a.wave = wave - 1;
    let events = [];
    a.step = (dt) => {
      const i = play(a, dt, events);
      game.input.yaw = i.yaw;
      game.input.pitch += (i.pitch - game.input.pitch) * Math.min(1, dt * 6);
      events = step(dt, { ...i, pitch: game.input.pitch });
      return events;
    };
  }, { path: `/@fs${root}tests/bots.ts`, wave: Number(wave), bot });
  for (let i = 0; i < Number(seconds) * 12; i++) {
    await page.evaluate(() => { for (let k = 0; k < 5; k++) game.film(1 / 60); });
    await page.screenshot({ path: `${out}${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 85 });
  }
  console.log(`畫面在 ${out}`);
} finally {
  await browser.close();
  await server.close();
}
