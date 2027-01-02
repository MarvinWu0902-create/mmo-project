// 走出城門：爬崖、滑翔、乘氣流、找根粒、聽路、看地圖。用法：npm run build && npm run smoke:wild
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const shots = new URL('../../test-results/', import.meta.url).pathname;
mkdirSync(shots, { recursive: true });
const server = await preview({ root: new URL('../../apps/client', import.meta.url).pathname, preview: { port: 5313, host: '127.0.0.1' } });
const url = 'http://127.0.0.1:5313/';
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
  const b = page.getByRole('button', { name: '走進根前城' });
  await (options.hasTouch ? b.tap() : b.click());
  await page.waitForFunction("game.town && game.phase === 'play'");
  return page;
}
const tick = (page, sec, i, stop = 'false') => page.evaluate(([sec, i, stop]) => { const t = game.town, p = t.town.player; for (let k = 0; k < sec * 30; k++) { for (let q = 0; q < 2; q++) { const e = t.town.step(1 / 60, { x: 0, z: 0, yaw: t.input.yaw, pitch: t.input.pitch, sprint: false, crouch: false, jump: false, ...i }); for (const z of e) t.react(z); } t.now.set(...p.pos); t.prev.copy(t.now); t.advance(1 / 30, false); t.outing.update(1 / 30, t.now, t.eye); if (eval(stop)) return true; } return false; }, [sec, i, stop]);
const load = (page, name, calls, tris) => page.evaluate(() => { const { renderer: g, scene, camera } = game.town.stage; g.shadowMap.needsUpdate = true; g.info.reset(); g.render(scene, camera); return { calls: g.info.render.calls, triangles: g.info.render.triangles }; }).then((i) => { console.log(name, i.calls, i.triangles); assert.ok(i.calls < calls && i.triangles < tris, `${name} 負擔過重：${JSON.stringify(i)}`); });
try {
  const pc = await open({ viewport: { width: 640, height: 360 } });
  // 從城裡走出草原門
  await pc.evaluate('{ const t = game.town; t.setHour(10); t.setWeather("clear"); t.place([209, t.city.map.land(209, -3), -3], -Math.PI / 2); }');
  await pc.keyboard.down('KeyW'); await pc.waitForFunction('game.town.town.outside', undefined, { timeout: 120000 }); await pc.keyboard.up('KeyW');
  await pc.waitForTimeout(1200); await pc.screenshot({ path: `${shots}wild-gate.png` });
  await load(pc, '草原', 650, 2000000);
  // 爬上獨牙
  await pc.evaluate('{ const t = game.town; t.place([252, t.city.map.land(252, 293), 293], 0); }');
  assert.ok(await tick(pc, 8, { z: 1 }, "p.mode === 'climb'"), '推著崖壁走應該會開始爬');
  assert.ok(await pc.evaluate("!document.getElementById('breath').hidden"), '爬的時候要看得到體力');
  await pc.screenshot({ path: `${shots}wild-climb.png` });
  assert.ok(await tick(pc, 60, { z: 1 }, "(p.stamina < 0.3 && (p.stamina = 1)), p.mode === 'walk' && p.pos[1] > 36"), '應該爬得到頂');
  // 從頂上跳下去，張開葉翼
  await pc.evaluate('{ const t = game.town; t.input.yaw = Math.PI * 0.75; }');
  await tick(pc, 9, { z: 1, sprint: true }, '!p.ground && p.air > 0.6'); await pc.evaluate('game.town.town.step(1 / 60, { x: 0, z: 1, yaw: game.town.input.yaw, pitch: 0, sprint: true, crouch: false, jump: true })');
  assert.equal(await pc.evaluate('game.town.town.player.mode'), 'glide', '空中按跳躍要張開葉翼');
  const from = await pc.evaluate('game.town.town.player.pos.slice()'); await tick(pc, 2.5, { z: 1 }); const to = await pc.evaluate('game.town.town.player.pos.slice()');
  assert.ok(Math.hypot(to[0] - from[0], to[2] - from[2]) > 14, '滑翔應該往前飛');
  await pc.screenshot({ path: `${shots}wild-glide.png` }); await load(pc, '滑翔', 650, 2000000);
  // 山裡的洞：按著往前走進去，不換場景；穿過大廳從另一頭出來，再走下面那一層。風喉走到窗邊撿草帽，空牙乘著那口氣上去
  await pc.evaluate('{ const t = game.town; t.setHour(11); t.setWeather("clear"); t.place([-165, t.city.map.land(-165, -179.5), -179.5], 1.34, 0); }'); await pc.keyboard.down('KeyW'); await pc.waitForFunction("game.town.hollows.inside?.id === 'lone'", undefined, { timeout: 120000 }); await pc.keyboard.up('KeyW');
  const tour = (id, n, back = false) => pc.evaluate(([id, n, back]) => { const t = game.town, w = t.hollows.dens.find((q) => q.w.id === id).w, way = back ? [...w.ways[n]].reverse() : w.ways[n], p = t.town.player; t.place([...way[0]], 0); let i = 1, dark = 1, seen = 0, climb = 0, shown = false; for (let k = 0; k < 30 * 60 && i < way.length; k++) { const g = way[i], dx = g[0] - p.pos[0], dz = g[2] - p.pos[2]; if (Math.hypot(dx, dz) < 1.2) { i++; continue; } t.input.yaw = Math.atan2(-dx, -dz); for (let q = 0; q < 2; q++) for (const z of t.town.step(1 / 60, { x: 0, z: 1, yaw: t.input.yaw, pitch: 0, sprint: true, crouch: false, jump: false })) t.react(z); t.now.set(...p.pos); t.prev.copy(t.now); t.eyeY = p.pos[1] + 1.6; t.advance(1 / 30, false); t.part(1 / 30); if (p.mode === 'climb') climb++; if (t.hollows.inside?.id === id) { seen++; dark = Math.min(dark, t.hollows.light); shown ||= !!t.hollows.root.getObjectByName(`rock-${id}`)?.parent.visible; } } return { through: i === way.length, seen, dark, climb, shown, out: !t.hollows.inside }; }, [id, n, back]);
  for (const [id, n, back] of [['lone', 0, false], ['lone', 0, true], ['lone', 1, false], ['throat', 0, false], ['throat', 0, true]]) { const q = await tour(id, n, back); assert.ok(q.through && q.out && q.shown && q.seen > 40 && q.dark < 0.5 && q.climb === 0, `${id} 走進去要走得出來：${JSON.stringify(q)}`); }
  for (const [id, p, yaw] of [['lone', [-209, 1.3, -210], -2.3], ['lone', [-218, -9.3, -187.6], -0.2], ['throat', [407, 9.6, 103], 0.35], ['tooth', [258, 1.2, 257], 2.2]]) { await pc.evaluate(([p, yaw]) => { const t = game.town; t.place(p, yaw, 0.15); }, [p, yaw]); await pc.waitForFunction((id) => game.town.hollows.inside?.id === id && game.town.hollows.root.getObjectByName(`rock-${id}`), id); await pc.waitForTimeout(1500); await pc.screenshot({ path: `${shots}wild-hollow-${id}${p[1] < 0 ? '-under' : ''}.png` }); await load(pc, `${id} 裡面`, 650, 2000000); }
  await pc.evaluate("{ const t = game.town; t.place([389.4, 13.6, 86.2], -1.9, -0.5); }"); await pc.waitForFunction("game.town.target?.id === 'hat'"); await pc.keyboard.press('KeyF'); await pc.waitForFunction("game.town.outing.deeds.has('hat') && !game.town.hollows.root.getObjectByName('hat').visible && JSON.parse(localStorage.getItem('hengmu-wild')).deeds.includes('hat')");
  await pc.evaluate("{ const t = game.town; t.town.time = 34.6; t.place([245.6, 15, 265.6], 0, 0); t.town.player.ground = false; t.town.player.mode = 'glide'; }"); assert.ok(await tick(pc, 10, {}, 'p.pos[1] > 46'), '空牙吐氣時要把葉翼送出牙尖');
  // 每一種躲法都找得到根粒
  const found = await pc.evaluate(async () => {
    const t = game.town, o = t.outing, log = []; t.setHour(22); t.purse.bag.ration = 9;
    const GRAINS = o.all, pass = (n) => { for (let i = 0; i < n; i++) { t.advance(0.05, true); o.update(0.05, t.now, t.eye); } };
    for (const kind of ['stone', 'petal', 'ring', 'bowl', 'glow', 'chime']) {
      const g = GRAINS.find((q) => q.kind === kind && !o.grains.has(q.id)), before = o.count, go = (p, label) => { t.place([p[0] + 0.9, p[1], p[2] + 0.9], Math.PI / 4, -0.6); t.town.player.pos[1] = t.now.y = p[1]; pass(3); const s = o.spots(t.now).find((q) => q.id.startsWith(g.id) && (!label || q.label === label)); if (!s) { log.push(`${g.id} 沒有可以做的事 ${label ?? ''}`); return; } s.go(); pass(30); };
      if (kind === 'petal') { for (const p of [g.at, ...g.more]) { t.place([...p], 0); pass(4); } go(g.more.at(-1)); }
      else if (kind === 'ring') { go(g.more[1], '撿起石頭'); go(g.more[0], '把石頭放回去'); }
      else if (kind === 'chime') { go(g.at); t.place([...g.more[0]], 0); t.town.player.ground = false; pass(2); }
      else go(g.at);
      pass(110); if (o.count !== before + 1) log.push(`${g.id} 沒有找到`);
    }
    return log;
  });
  assert.deepEqual(found, []);
  // 居民會說路，走到之後手記會補上
  const told = await pc.evaluate(() => {
    const t = game.town, o = t.outing, n = o.state.notes; t.setHour(11); t.place([78, 0, 12], 0);
    for (const r of t.town.residents.filter((q) => q.id.startsWith('n')).slice(0, 60)) for (let k = 0; k < 4; k++) { t.say(r.id); if (t.telling) { for (let i = 0; i < 9 && t.chat; i++) { t.chat.t = 1; t.nextLine(); } return { more: o.state.notes - n, book: o.journal().length }; } t.chat = null; t.ui.talk('', ''); }
    return { more: 0, book: 0 };
  });
  assert.equal(told.more, 1, '聽完路應該寫進手記'); assert.ok(told.book > 1);
  await pc.evaluate('{ const t = game.town; t.place([300, t.town.ground.height(300, 158, 99) + 27, 158], 0); t.now.y = t.city.map.land(300, 158); for (let i = 0; i < 80; i++) t.outing.update(0.05, t.now, t.eye); }');
  assert.ok(await pc.evaluate("game.town.outing.state.places > 0"), '走到望風丘應該記下來');
  // 馱山獸：從背上被帶著走
  const ride = await pc.evaluate(() => { const t = game.town, q = t.town.titan, c = Math.cos(q.yaw), s = Math.sin(q.yaw); t.setHour(10); q.rest = 0; t.place([q.x - 4 * s, q.y + 17, q.z - 4 * c], 0); return [q.x, q.z]; });
  await tick(pc, 12, {}); const rode = await pc.evaluate(() => { const t = game.town, q = t.town.titan, p = t.town.player.pos; return { riding: t.town.riding, moved: [q.x, q.z], off: Math.hypot(p[0] - q.x, p[2] - q.z) }; });
  assert.ok(rode.riding && rode.off < 9, '站在馱山獸背上要跟著走'); assert.ok(Math.hypot(rode.moved[0] - ride[0], rode.moved[1] - ride[1]) > 2, '馱山獸要在走');
  await pc.waitForTimeout(400); await pc.screenshot({ path: `${shots}wild-ride.png` }); await load(pc, '獸背上', 650, 2000000);
  // 路上的事：推車要推三次，賽跑答應了才開始
  const event = (kind, off, up) => pc.evaluate(([kind, off, up]) => { const t = game.town, H = t.happen; t.setHour(11); H.close(); t.place([262, t.city.map.land(262, 40), 40], 0); t.advance(0.02, true); for (let i = 0; i < 20 && !H.now; i++) H.start(kind); const h = H.now, x = h.x + Math.sin(h.yaw) * off, z = h.z + Math.cos(h.yaw) * off; t.place([x, t.town.ground.height(x, z, 400), z], Math.atan2(-(h.x - x), -(h.z - z)), up); }, [kind, off, up]);
  await event('stuck', -2.6, -0.3); for (let i = 1; i < 4; i++) { await pc.waitForFunction("game.town.target?.id === 'road' && !game.town.motion"); await pc.keyboard.press('KeyF'); await pc.waitForFunction(`!game.town.happen.now || game.town.happen.now.work >= ${i}`); }
  await pc.waitForFunction("game.town.happen.now?.stage === 'won'"); assert.ok(await pc.evaluate("game.town.done.has('road')"), '推出推車應該留下紀錄'); await pc.screenshot({ path: `${shots}wild-cart.png` });
  await event('race', 2.2, 0); await pc.waitForFunction("game.town.target?.id === 'road'"); await pc.keyboard.press('KeyF'); for (let i = 0; i < 60 && await pc.evaluate("game.town.happen.now?.stage !== 'busy'"); i++) { await pc.waitForTimeout(600); if (await pc.evaluate('!!game.town.chat')) await pc.keyboard.press('KeyF'); }
  await pc.waitForFunction("game.town.happen.now?.stage === 'busy'"); await pc.evaluate('{ const t = game.town, [x, z] = t.happen.now.goal; t.place([x + 1, t.city.map.land(x + 1, z), z], 0); }'); await pc.waitForFunction("game.town.happen.now?.stage === 'won'"); await pc.evaluate('game.town.happen.close(); game.town.happen.next = 999;');
  // 熟練：練到會之後，蹲著不動就是在聽；滑翔時可以聚風
  await pc.evaluate(() => { const t = game.town; t.outing.train('listen', 14); t.outing.train('glide', 1300); const g = t.outing.all.find((q) => q.kind === 'stone' && !t.outing.grains.has(q.id) && q.at[0] < 1200), x = g.at[0] + 12, z = g.at[2]; t.place([x, t.town.ground.height(x, z, 400), z], 0); });
  await pc.keyboard.down('KeyC'); await pc.waitForFunction('game.town.outing.beams.length > 0', undefined, { timeout: 120000 }); await pc.keyboard.up('KeyC');
  await pc.evaluate("{ const t = game.town; t.place([262, t.city.map.land(262, 40) + 40, 40], 0); t.town.player.ground = false; t.town.player.mode = 'glide'; }"); await pc.waitForTimeout(300); await pc.keyboard.press('KeyR'); await pc.waitForFunction('game.town.town.player.puffs === 1', undefined, { timeout: 60000 }); assert.ok(await pc.evaluate('!game.town.prowl.armed'), '滑翔時那個鍵是聚風，不是拔劍');
  // 石歌：照聽石唱的順序敲完草原那一圈；敲錯會從頭來
  const circle = () => pc.evaluate("(() => { const s = game.town.outing.songs, c = game.town.songview.rings[0].c; return { done: s.done.size, run: s.run.get(c.land) ?? 0, n: c.order.length }; })()");
  const knock = async (k) => { await pc.evaluate((k) => { const t = game.town, c = t.songview.rings[0].c, i = c.stones.findIndex((q) => q.deg === c.order[k]), s = c.stones[i], x = s.x + Math.sin(s.yaw) * 1.7, z = s.z + Math.cos(s.yaw) * 1.7; t.place([x, t.city.map.land(x, z), z], s.yaw, 0); window.want = `stone-${c.land}-${i}`; }, k); await pc.waitForFunction('game.town.target?.id === window.want && !game.town.motion', undefined, { timeout: 60000 }); await pc.keyboard.press('KeyF'); await pc.waitForFunction('!!game.town.motion'); await pc.waitForFunction('!game.town.motion', undefined, { timeout: 60000 }); };
  await knock(0); assert.equal((await circle()).run, 1, '第一個音敲對'); await knock(2); assert.ok((await circle()).run <= 1, '敲錯要從頭來');
  for (let k = 0, n = (await circle()).n; k < n; k++) { if (k === 0 && (await circle()).run === 1) continue; await knock(k); }
  assert.equal((await circle()).done, 1, '敲完要解開'); await pc.waitForFunction('game.town.songview.bands[0].k > 0.3', undefined, { timeout: 120000 }); await pc.screenshot({ path: `${shots}wild-song.png` }); await load(pc, '石歌', 650, 2000000);
  // 獸背上的住戶跟著馱山獸走
  const host = await pc.evaluate("(() => { const t = game.town, k = t.town.keeper, q = t.town.titan; t.setHour(11); q.rest = 0; return [Math.hypot(k.pos[0] - q.x, k.pos[2] - q.z), k.pos[0], k.pos[2]]; })()"); await pc.evaluate('{ const t = game.town; for (let i = 0; i < 200; i++) t.advance(0.05, true); }');
  const went = await pc.evaluate("(() => { const k = game.town.town.keeper, q = game.town.town.titan; return [Math.hypot(k.pos[0] - q.x, k.pos[2] - q.z), k.pos[0], k.pos[2]]; })()"); assert.ok(went[0] < 12 && Math.hypot(went[1] - host[1], went[2] - host[2]) > 2, '獸背上的人要跟著走');
  // 樹脂雲：走到底下會下雨，走過的地方撿得到凝露
  await pc.evaluate("{ const t = game.town; t.town.day = 1; t.setHour(18.6); t.place([300, t.city.map.land(300, 158), 158], 0); }"); await pc.waitForFunction('game.town.stormview.list.length > 3'); await load(pc, '樹脂雲', 650, 2000000);
  await pc.evaluate("{ const t = game.town, q = t.stormview.list.find((d) => !t.dewGone.has(d.id)); t.place([q.x + 0.3, q.y, q.z], 0); }"); await pc.waitForFunction('game.town.purse.bag.dew > 0');
  // 狼群：先瞪你，再跟著你，然後撲上來；拔劍就在原地打
  await pc.evaluate(() => { const t = game.town, d = t.prowl.packs.find((q) => q.den.id === 'moss').den; t.setHour(11); t.place([d.x + 60, t.city.map.land(d.x + 60, d.z), d.z], 0); }); await pc.waitForFunction("game.town.prowl.packs.find((q) => q.den.id === 'moss').wolves.length > 0");
  await pc.evaluate(() => { const t = game.town, k = t.prowl.packs.find((q) => q.den.id === 'moss'), x = k.x + 10, z = k.z; t.place([x, t.city.map.land(x, z), z], Math.PI / 2); }); await pc.waitForFunction("['watch', 'stalk', 'hunt'].includes(game.town.prowl.packs.find((q) => q.den.id === 'moss').mood)");
  await pc.keyboard.press('KeyR'); await pc.waitForFunction('game.town.prowl.armed'); await pc.evaluate("{ const k = game.town.prowl.packs.find((q) => q.den.id === 'moss'); if (k.mood !== 'hunt') { k.mood = 'stalk'; k.t = 0.1; } }"); await pc.waitForFunction("game.town.prowl.foes > 0", undefined, { timeout: 120000 });
  await pc.waitForTimeout(1500); await pc.screenshot({ path: `${shots}wild-wolves.png` }); await load(pc, '野外戰鬥', 650, 2000000);
  await pc.evaluate('game.arena.player.hp = 1; for (const w of game.arena.wolves) w.hp = 1;'); await pc.waitForFunction("game.town.prowl.packs.find((q) => q.den.id === 'moss').mood !== 'hunt' || (game.input.hit(null), game.arena.player.act === 'dead')", undefined, { timeout: 120000, polling: 250 });
  await pc.evaluate('{ const t = game.town; if (game.arena.player.act !== "dead") { t.prowl.draw(); game.arena.player.act = "dead"; t.fall(); } }'); await pc.waitForFunction('game.arena.player.hp === 60 || game.arena.player.hp > 60', undefined, { timeout: 120000 });
  assert.ok(await pc.evaluate('!game.town.prowl.armed && game.town.city.outland.camps.some((c) => Math.hypot(c.x - game.town.now.x, c.z - game.town.now.z) < 6)'), '倒下後要在營火邊醒來');
  // 跳進風井，掉到根底；點亮一盞燈；五盞都亮，北邊的門會開
  await pc.evaluate('{ const t = game.town; t.setHour(11); t.place([-140, 3, -160], 0); t.town.player.ground = false; }'); await pc.waitForFunction('game.town.town.player.pos[0] > 1200 && game.town.town.player.ground', undefined, { timeout: 120000 });
  assert.ok(await pc.evaluate('game.town.air.deep > 0.9 && !game.town.wild.root.visible'), '到了根底，地面上的東西要收起來'); await pc.waitForTimeout(600); await pc.screenshot({ path: `${shots}wild-deep.png` }); await load(pc, '根底', 650, 2000000);
  await pc.evaluate('{ const t = game.town, y = t.city.map.land(1484, 124); t.place([1484, y, 128.2], 0, 0); }'); await pc.waitForFunction("game.town.target?.id === 'l2'"); await pc.keyboard.press('KeyF'); await pc.waitForFunction('game.town.outing.lit.size === 1');
  await pc.evaluate("for (const i of ['l0', 'l1', 'l3', 'l4']) game.town.outing.lit.add(i); game.town.place([1500, 9, -141], 0, 0);"); await pc.waitForFunction("game.town.target?.id === 'gate'"); await pc.waitForFunction('game.town.deep.glow > 0.98'); await pc.keyboard.press('KeyF'); await pc.waitForFunction('game.town.outing.gate && game.town.town.player.soar === 1'); await pc.waitForTimeout(900); await pc.screenshot({ path: `${shots}wild-pith.png` }); await pc.keyboard.press('Escape');
  // 順著風回到地面
  await pc.evaluate("{ const t = game.town; t.place([1415, 90, -62], 0); t.town.player.ground = false; t.town.player.mode = 'glide'; }"); await pc.waitForFunction('game.town.town.player.pos[0] < 1200', undefined, { timeout: 120000 });
  // 塔腹：門開了就走得進去；喚醒草架，中央的風吹得更高；六層都醒了會從塔頂衝出去
  await pc.evaluate("{ const t = game.town; t.setHour(11); t.town.ajar = true; const y = t.city.map.land(130, -424); t.place([130, y, -424], 0, 0); }"); await pc.keyboard.down('KeyW'); await pc.waitForFunction('game.town.town.player.pos[0] > 2000', undefined, { timeout: 120000 }); await pc.waitForTimeout(600); await pc.keyboard.up('KeyW');
  assert.ok(await pc.evaluate('!game.town.wild.root.visible && game.town.spireview.root.visible'), '進了塔腹要看得到塔腹'); await pc.waitForTimeout(400); await pc.screenshot({ path: `${shots}wild-spire.png` }); await load(pc, '塔腹', 650, 2000000);
  const low = await pc.evaluate("(() => { const t = game.town, q = t.spireview.spots[0]; t.place([q.x, q.y, q.z], q.yaw, -0.1); return t.town.spire.lift; })()"); await pc.waitForFunction("game.town.target?.id === 'heart-meadow'"); await pc.keyboard.press('KeyF'); await pc.waitForFunction("game.town.town.spire.woken.has('meadow')"); assert.ok(await pc.evaluate('game.town.town.spire.lift') > low + 20, '醒了一層，風要吹得更高');
  for (const [n, name] of [[2, '水架'], [5, '髓架']]) { await pc.evaluate((n) => { const t = game.town, q = t.spireview.spots[n]; t.place([q.x + (2300 - q.x) * 0.35, q.y + 0.6, q.z * 0.65], q.yaw, -0.05); }, n); await pc.waitForTimeout(700); await load(pc, name, 650, 2000000); }
  await pc.evaluate("{ const t = game.town; for (const l of ['forest', 'marsh', 'high', 'ruin', 'pith']) t.town.spire.woken.add(l); t.place([2300, 236, 1], Math.PI, -0.2); t.town.player.ground = false; t.town.player.mode = 'glide'; }"); await pc.waitForFunction("game.town.town.player.pos[0] < 2000 && game.town.done.has('crown')", undefined, { timeout: 120000 }); await pc.waitForTimeout(900); await pc.screenshot({ path: `${shots}wild-crown.png` }); await load(pc, '斷冠', 650, 2000000);
  // 數輪者：走近會站起來；沒拔劍也會被逼著拔；打到跪下，陪他數完，塔頂的風就一直吹上去
  await pc.evaluate("{ const t = game.town, g = t.prowl.warden; t.setHour(11); t.place([g.pos[0], g.pos[1] + 0.1, g.pos[2] + 7.5], 0, 0.1); }"); await pc.waitForFunction("game.town.prowl.warden.fighting && game.town.prowl.armed", undefined, { timeout: 60000 }); await pc.waitForFunction("game.town.prowl.warden.attacking", undefined, { timeout: 120000 });
  assert.ok(await pc.evaluate("document.querySelector('#foe').classList.contains('giant')"), '要看得到數輪者的體力'); await pc.screenshot({ path: `${shots}wild-warden.png` }); await load(pc, '數輪者', 650, 2000000);
  await pc.evaluate("{ const g = game.town.prowl.warden; g.hp = g.max * 0.5; g.state = 'rings'; g.t = 0; g.struck = false; g.lit = [1, 3]; }"); await pc.waitForTimeout(900); await pc.screenshot({ path: `${shots}wild-rings.png` });
  await pc.evaluate('{ const a = game.town.prowl.arena, g = a.boss; a.player.hp = 100; g.shock(); g.hp = 1; window.keep = setInterval(() => { if (a.player.hp > 0) a.player.hp = 100; }, 50); }'); await pc.waitForFunction("game.town.prowl.warden.state === 'kneel' || ((() => { const a = game.arena, g = game.town.prowl.warden, p = a.player.pos, h = g.limbs().find((l) => l.part === 'head').a; game.input.yaw = Math.atan2(-(h[0] - p[0]), -(h[2] - p[2])); if (Math.hypot(h[0] - p[0], h[2] - p[2]) > 2.2) { p[0] += (h[0] - p[0]) * 0.1; p[2] += (h[2] - p[2]) * 0.1; } game.input.hit(null); })(), false)", undefined, { timeout: 120000, polling: 300 });
  await pc.evaluate('clearInterval(window.keep)'); await pc.waitForFunction('!game.town.prowl.armed', undefined, { timeout: 60000 }); await pc.evaluate("{ const t = game.town, g = t.prowl.warden, h = g.limbs().find((l) => l.part === 'head').a, x = h[0] + Math.sin(g.yaw) * 2.2, z = h[2] + Math.cos(g.yaw) * 2.2; t.place([x, g.pos[1] + 0.1, z], g.yaw, 0); }");
  await pc.waitForFunction("game.town.target?.id === 'warden'", undefined, { timeout: 60000 }); await pc.keyboard.press('KeyF'); await pc.waitForFunction("game.town.prowl.warden.state === 'calm' && game.town.done.has('warden')", undefined, { timeout: 120000 }); assert.ok(await pc.evaluate('game.town.town.aloft && JSON.parse(localStorage.getItem("hengmu-wild")).warden === true'), '陪他數完要記住'); await pc.waitForFunction("game.town.news.has('bright')", undefined, { timeout: 60000 });
  // 昨日街：鑽進屋頂，敲鐘回到那一天，聽人說話，再回來替他做完
  await pc.evaluate("{ const t = game.town; t.setHour(11); t.place([-58, t.city.map.land(-58, -299), -299], 0, 0); }"); await pc.keyboard.down('KeyW'); await pc.waitForFunction('game.town.town.player.pos[0] > 2800', undefined, { timeout: 120000 }); await pc.waitForTimeout(400); await pc.keyboard.up('KeyW');
  const toll = async (era) => { await pc.evaluate("{ const t = game.town; t.place([3206.5, t.city.map.land(3206.5, 17.2), 17.2], 0, 0); }"); await pc.waitForFunction("game.town.target?.id === 'toll-0' && !game.town.motion", undefined, { timeout: 60000 }); await pc.keyboard.press('KeyF'); await pc.waitForFunction((k) => game.town.oldview.shown === k, era, { timeout: 60000 }); await pc.waitForTimeout(900); };
  await pc.evaluate("{ const t = game.town; t.place([3200, t.city.map.land(3200, 41), 41], 0, 0); }"); await pc.waitForTimeout(500); await load(pc, '昨日街', 650, 2000000); await toll(1); await pc.evaluate("{ const t = game.town; t.place([3200, t.city.map.land(3200, 41), 41], 0, 0); }"); await pc.waitForTimeout(700); await pc.screenshot({ path: `${shots}wild-yesterday.png` }); await load(pc, '那一天', 650, 2000000);
  const stand = (id, part, far) => pc.evaluate(([id, part, far]) => { const t = game.town, q = t.oldview.pauses.find((m) => m.id === id)[part], x = 3200 + q[0] + Math.sin(q[2]) * far, z = q[1] + Math.cos(q[2]) * far; t.place([x, t.city.map.land(x, z), z], q[2], 0); }, [id, part, far]);
  await stand('baker', 'who', -1.6); await pc.waitForFunction("game.town.town.yesterday.heard.has('baker')", undefined, { timeout: 60000 }); await toll(0); await stand('baker', 'thing', 2.6); await pc.waitForFunction("game.town.target?.id === 'keep-baker'", undefined, { timeout: 60000 }); await pc.keyboard.press('KeyF'); await pc.waitForFunction("game.town.town.yesterday.mended.has('baker')", undefined, { timeout: 60000 }); assert.ok(await pc.evaluate("JSON.parse(localStorage.getItem('hengmu-wild')).old.mended.includes('baker')"), '做完的事要記住');
  await pc.evaluate("{ const t = game.town; t.place([3200, t.city.map.land(3200, 62), 62], Math.PI, 0); }"); await pc.keyboard.down('KeyW'); await pc.waitForFunction('game.town.town.player.pos[0] < 1000', undefined, { timeout: 120000 }); await pc.keyboard.up('KeyW');
  // 入夜：營火邊有人，根潮會經過
  const camp = await pc.evaluate(() => { const t = game.town, c = t.city.outland.camps[0]; t.setHour(22.2); t.place([c.x, t.city.map.land(c.x, c.z + 12), c.z + 12], 0, -0.1); for (let i = 0; i < 40; i++) t.advance(0.05, true); return t.town.residents.filter((r) => t.city.outland.camps.some((q) => Math.hypot(q.x - r.pos[0], q.z - r.pos[2]) < 9)).length; });
  assert.ok(camp >= 4, `夜裡的營火邊應該有人，現在 ${camp} 位`);
  await pc.evaluate('{ const t = game.town; t.surge = Math.hypot(t.now.x - 130, t.now.z + 462) - 30; t.surgeHour = Math.floor(t.town.hour); }'); await pc.waitForFunction('!!game.town.done.has("tide")', undefined, { timeout: 120000 });
  await pc.screenshot({ path: `${shots}wild-tide.png` }); await load(pc, '夜裡營火', 650, 2000000);
  await pc.evaluate("game.town.place([300, game.town.city.map.land(300, 158), 158], 0)"); await pc.keyboard.press('KeyM'); await pc.waitForFunction("!!document.querySelector('#page:not([hidden]) canvas.map')");
  await pc.waitForTimeout(300); await pc.screenshot({ path: `${shots}wild-map.png` }); await pc.keyboard.press('Escape');
  await pc.close();
  const phone = await open({ viewport: { width: 740, height: 340 }, hasTouch: true, isMobile: true });
  await phone.evaluate('game.town.setHour(12); game.town.toGate(3)'); await phone.waitForTimeout(1200); assert.ok(await phone.locator('#hop').isVisible(), '手機要有跳的按鈕');
  await phone.screenshot({ path: `${shots}wild-phone.png` });
  await phone.locator('#hop').tap(); await phone.waitForFunction('!game.town.town.player.ground', undefined, { timeout: 60000 }); await phone.waitForTimeout(900);
  await phone.locator('#duck').tap(); await phone.waitForFunction('game.town.town.player.crouched > 0.9', undefined, { timeout: 60000 }); await phone.locator('#duck').tap(); await phone.waitForFunction('game.town.town.player.crouched < 0.1', undefined, { timeout: 60000 });
  await phone.locator('#draw').tap(); await phone.waitForFunction('game.town.prowl.armed', undefined, { timeout: 60000 }); assert.ok(await phone.locator('#strike').isVisible(), '拔劍後要看得到揮砍'); await phone.waitForTimeout(500); await phone.screenshot({ path: `${shots}wild-phone-sword.png` });
  await phone.locator('#draw').tap(); await phone.waitForFunction('!game.town.prowl.armed', undefined, { timeout: 60000 }); await load(phone, '手機在林門外', 480, 900000);
  await phone.evaluate('{ const t = game.town; t.place([14, t.city.map.land(14, -13), -13], 1.6); }'); await phone.waitForTimeout(1500); await load(phone, '手機在晾衣巷', 480, 1000000); // 這裡量的是連影子一起更新的那一格，比平均重約三成
  assert.deepEqual(errors, []);
  console.log('野外試玩通過');
} finally {
  await browser.close();
  await server.close();
}
