// 手機上第一次玩：兩手一起按、看地圖時世界停住、提示排隊、版面不打架、重新整理後接著玩。用法：npm run build && npm run smoke:phone
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const shots = new URL('../../test-results/', import.meta.url).pathname;
mkdirSync(shots, { recursive: true });
const server = await preview({ root: new URL('../../apps/client', import.meta.url).pathname, preview: { port: 5314, host: '127.0.0.1' } });
const url = 'http://127.0.0.1:5314/';
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const errors = [];
const sizes = process.env.ONLY ? [process.env.ONLY.split('x').map(Number)] : [[844, 390], [667, 375], [390, 844]];
async function enter(page, label) {
  await page.waitForFunction('document.body.dataset.ready', undefined, { timeout: 120000 });
  await page.getByRole('button', { name: label }).tap(); await page.waitForFunction("game.town && game.phase === 'play'", undefined, { timeout: 180000 });
}
const rect = (page, q) => page.evaluate((q) => { const e = document.querySelector(q); if (!e || !e.offsetParent && getComputedStyle(e).position !== 'fixed') return null; const r = e.getBoundingClientRect(); return r.width && r.height ? [r.left, r.top, r.right, r.bottom].map(Math.round) : null; }, q);
const hits = (a, b) => a && b && a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
try {
  for (const [width, height] of sizes) {
    const name = `${width}x${height}`, shot = (page, k) => page.screenshot({ path: `${shots}phone-${name}-${k}.png` });
    const page = await (await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true })).newPage(); page.setDefaultTimeout(60000);
    page.on('pageerror', (e) => errors.push(e.stack ?? e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text().slice(0, 600)); });
    await page.goto(`${url}#test`); await page.waitForFunction('document.body.dataset.ready', undefined, { timeout: 120000 }); await shot(page, 'title');
    const cdp = await page.context().newCDPSession(page), touch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    const mid = async (s) => { const r = await rect(page, s); assert.ok(r, `${name} 看不到 ${s}`); return { x: (r[0] + r[2]) / 2, y: (r[1] + r[3]) / 2 }; };
    await enter(page, '走進根前城'); await page.waitForTimeout(900); await shot(page, 'first');
    assert.ok(await page.evaluate('game.town.town.hour > 7 && game.town.town.hour < 9'), '第一次來應該是早上');
    const face = await page.evaluate(() => { const t = game.town, f = t.stage.camera.getWorldDirection(t.eye.clone()); return t.town.residents.filter((r) => { const x = r.pos[0] - t.eye.x, z = r.pos[2] - t.eye.z, d = Math.hypot(x, z); return d < 3.5 && (x * f.x + z * f.z) / d > 0.6; }).map((r) => r.id); });
    assert.deepEqual(face, [], '開場不該有人擋在臉前');
    // 第一句話要留到讀得完，第二句排在後面
    const said = [await page.evaluate("document.getElementById('tip').textContent")]; assert.match(said[0], /慢慢走就好/); await page.waitForFunction("/四座城門/.test(document.getElementById('tip').textContent)"); assert.ok(await page.evaluate('game.town.town.time > 3.5'), '第一句太快被蓋掉');

    // 左手按著搖桿，右手點按鈕
    const pad = await mid('#pad'), stick = { x: pad.x, y: pad.y - 40, id: 1 }, both = async (q) => { await touch('touchStart', [{ ...pad, id: 1 }]); await touch('touchMove', [stick]); await page.waitForFunction('Math.hypot(game.town.town.player.vel[0], game.town.town.player.vel[2]) > 0.5'); const b = await mid(q); await touch('touchStart', [stick, { ...b, id: 2 }]); await page.waitForTimeout(120); await touch('touchEnd', [{ ...b, id: 2 }]); };
    const state = () => page.evaluate('({ hour: game.town.town.hour, time: game.town.town.time, hp: game.town.prowl.arena.player.hp, stamina: game.town.town.player.stamina })');
    await both('#mapBtn'); await page.waitForFunction('game.reading'); await page.waitForTimeout(500); assert.ok(await page.evaluate('game.reading'), '地圖一打開就被同一下點掉了');
    const a = await state(); await page.waitForTimeout(1500); assert.deepEqual(await state(), a, '看地圖時世界要停住'); await shot(page, 'map-town');
    for (const q of ['#shut', '#pageMap canvas']) { const r = await rect(page, q); assert.ok(r && r[0] >= 0 && r[1] >= 0 && r[2] <= width && r[3] <= height, `${name} ${q} 不在畫面裡：${r}`); } assert.ok(await page.evaluate("document.querySelector('#page article').scrollHeight <= document.querySelector('#page article').clientHeight + 1"), '地圖要一屏看得完');
    { const b = await mid('#shut'); await touch('touchStart', [stick, { ...b, id: 2 }]); await page.waitForTimeout(120); await touch('touchEnd', [{ ...b, id: 2 }]); await page.waitForFunction('!game.reading'); await touch('touchEnd', []); }
    await page.evaluate(() => { const t = game.town, r = t.town.residents.find((q) => q.id === 'yadou'); for (const q of t.town.residents) if (q !== r && Math.hypot(q.pos[0], q.pos[2] - 9) < 9) q.pos = [9, 0, 20]; window.still = setInterval(() => { r.path = []; r.seat = null; r.task = { at: 'plaza', act: 'idle', time: 999 }; r.act = 'idle'; r.pos = [t.now.x + 0.01, 0, t.now.z + 1.5]; }, 30); t.place([0, 0, 7], Math.PI, -0.3); });
    await page.waitForFunction("!document.getElementById('use').hidden && /說話/.test(document.getElementById('use').textContent)"); await both('#use'); await page.waitForFunction('!!game.town.chat'); await page.waitForTimeout(700); assert.equal(await page.evaluate('game.town.chat?.line'), 0, '點一下只能算一次'); await touch('touchEnd', []); await shot(page, 'talk');
    await page.evaluate('clearInterval(window.still); game.town.endTalk();');
    await both('#stop'); await page.waitForFunction("game.phase === 'pause'"); await touch('touchEnd', []); await page.waitForTimeout(300); await shot(page, 'pause'); await page.getByRole('button', { name: '怎麼操作' }).tap(); await shot(page, 'help'); await page.getByRole('button', { name: '回上一頁' }).tap(); await page.getByRole('button', { name: '其他' }).tap(); await shot(page, 'more'); await page.getByRole('button', { name: '回上一頁' }).tap(); await page.getByRole('button', { name: '繼續' }).tap(); await page.waitForFunction("game.phase === 'play'");

    // 城外：草地上的字、還沒走過的紙
    await page.evaluate('{ const t = game.town; t.setHour(11); t.setWeather("clear"); t.toGate(0); game.hints.clear(); }'); await page.waitForTimeout(1200); await shot(page, 'meadow'); await page.locator('#mapBtn').tap(); await page.waitForFunction('game.reading'); await page.waitForTimeout(400); await shot(page, 'map-wild'); await page.locator('#shut').tap();
    // 走到高處的邊緣才教葉翼，第一次蹲下才教傾聽
    await page.evaluate('{ const t = game.town; game.hints.clear(); t.place([252, t.town.ground.height(252, 272, 99), 272], Math.PI); }'); await page.waitForFunction("/葉翼就會打開/.test(document.getElementById('tip').textContent)"); await shot(page, 'high');
    await page.evaluate('game.town.toGate(0); game.hints.clear();'); await page.locator('#duck').tap(); await page.waitForFunction("/會回應你/.test(document.getElementById('tip').textContent)"); await page.locator('#duck').tap();
    // 氣力用完時，葉翼仍然打得開，只是沉得快
    await page.evaluate('{ const t = game.town, p = t.town.player; game.hints.clear(); t.place([300, t.city.map.land(300, 158) + 60, 158], 0); p.ground = false; p.air = 1; p.stamina = 0; p.tired = true; }'); await page.locator('#hop').tap(); await page.waitForFunction("game.town.town.player.mode === 'glide' && game.town.town.player.worn"); await page.waitForTimeout(700); assert.ok(await page.evaluate("document.getElementById('breath').classList.contains('empty') && /氣力用完/.test(document.getElementById('tip').textContent)"), '要說明為什麼往下沉'); await shot(page, 'worn'); assert.ok(await page.evaluate('game.town.town.player.vel[1] < -2.5'), '沒力氣時要沉得快');
    // 狼在旁邊時看地圖，血不會少；拔劍後一步一步教，字和血條不打架
    await page.evaluate(() => { const t = game.town, d = t.prowl.packs.find((q) => q.den.id === 'moss').den; t.place([d.x + 60, t.city.map.land(d.x + 60, d.z), d.z], 0); }); await page.waitForFunction("game.town.prowl.packs.find((q) => q.den.id === 'moss').wolves.length > 0");
    await page.evaluate(() => { const t = game.town, k = t.prowl.packs.find((q) => q.den.id === 'moss'), x = k.x + 9, z = k.z; game.hints.clear(); t.parcel = { item: '一疊舊樂譜', from: 'x', to: t.city.rooms.find((r) => r.kind === 'bakery').id, room: true, pay: 5 }; t.place([x, t.city.map.land(x, z), z], Math.PI / 2); }); await page.waitForFunction("/拔劍/.test(document.getElementById('tip').textContent)");
    await page.locator('#draw').tap(); await page.waitForFunction('game.town.prowl.armed'); await page.evaluate("{ const k = game.town.prowl.packs.find((q) => q.den.id === 'moss'); if (k.mood !== 'hunt') { k.mood = 'stalk'; k.t = 0.1; } }"); await page.waitForFunction('game.town.prowl.foes > 0'); await page.evaluate('game.hints.now = null'); await page.waitForFunction("/格擋/.test(document.getElementById('tip').textContent)"); await page.evaluate("document.getElementById('foe').classList.add('on')"); await shot(page, 'fight');
    const box = {}; for (const q of ['#me', '#errand', '#foe', '#tip', '#stop', '#mapBtn', '#keys', '#pad', '#draw']) box[q] = await rect(page, q);
    for (const q of ['#me', '#errand', '#foe', '#tip', '#keys']) assert.ok(box[q], `${name} 拔劍時看不到 ${q}`);
    for (const [p, q] of Object.keys(box).flatMap((p, i) => Object.keys(box).slice(i + 1).map((q) => [p, q]))) assert.ok(!hits(box[p], box[q]), `${name} ${p} ${box[p]} 和 ${q} ${box[q]} 疊在一起`);
    await page.locator('#mapBtn').tap(); await page.waitForFunction('game.reading'); const h = await state(); await page.waitForTimeout(2500); assert.deepEqual(await state(), h, '看地圖時狼也要停住'); await page.locator('#shut').tap();

    // 重新整理：時刻、位置、天氣、血量、包裹與錢袋都還在
    const left = await page.evaluate(() => { const t = game.town; t.prowl.packs.forEach((k) => { if (k.mood === 'hunt') t.prowl.dismiss(k); }); t.prowl.arena.wolves = []; t.prowl.sheath(); t.setHour(14); t.setWeather('fog'); t.place([262, t.city.map.land(262, 40), 40], 1); t.prowl.arena.player.hp = 55; t.prowl.calm = 0; t.spill([250, t.city.map.land(250, 52), 52], 7); return t.parcel; });
    await page.waitForFunction("(() => { const j = JSON.parse(localStorage.getItem('hengmu-town-now')); return j && Math.hypot(j.pos[0] - 262, j.pos[2] - 40) < 3 && j.drop; })()"); await page.reload(); await page.waitForFunction('document.body.dataset.ready', undefined, { timeout: 120000 }); await shot(page, 'back'); await enter(page, '繼續'); await page.waitForTimeout(500);
    const back = await page.evaluate('({ hour: game.town.town.hour, x: game.town.now.x, z: game.town.now.z, weather: game.town.town.weather, hp: game.town.prowl.arena.player.hp, parcel: game.town.parcel, drop: game.town.drop?.coins })');
    assert.ok(back.hour >= 14 && back.hour < 14.6, `時刻沒有接上：${back.hour}`); assert.ok(Math.hypot(back.x - 262, back.z - 40) < 3, `位置沒有接上：${back.x}, ${back.z}`); assert.equal(back.weather, 'fog'); assert.ok(back.hp >= 50 && back.hp < 90, `血量沒有接上：${back.hp}`); assert.deepEqual(back.parcel, left); assert.equal(back.drop, 7); await shot(page, 'resumed');
    await page.context().close(); console.log(`${name} 通過`);
  }
  assert.deepEqual(errors, []); console.log('手機試玩通過');
} finally { await browser.close(); await server.close(); }
