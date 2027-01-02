// 走進根前城：推門、說話、34 種互動、日夜天氣與手機操作。用法：npm run build && npm run smoke:town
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
  const b = page.getByRole('button', { name: '走進根前城' });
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
    const at = { door: [0.6, 3.6], knock: [-0.1, 3.9], sit: [-2.4, 4.75], stoke: [-4, 1.5], drink: [-2.2, 1.9], eat: [-2.8, 1.5], bowl: [1.6, -2], doorlamp: [1.75, 4.05], pet: [-3.9, 5.6], draw: [-6.6, 10.4], ring: [1.6, 10.6], notice: [-8.9, 5.1], touch: [5, 11.9], apple: [9.3, 11.3], push: [3.7, 5.35], smell: [2, 4.5], tree: [-10.9, 4.1], talk: null, badge: [-2.6, -1] };
    t.setHour(12);
    for (const u of names) {
      // 先走到附近，眼前才會出現可以做的事
      const g = at[u], who = t.town.residents.find((r) => r.id === 'azhen');
      if (u === 'talk') { who.path = []; who.seat = null; who.task = { at: 'plaza', act: 'idle', time: 999 }; who.act = 'idle'; who.pos = [0, 0, 9]; }
      const key = { lift: 'potlid', wash: 'basin', lamp: 'bedlamp', strum: 'lute', read: 'journal', chest: 'chest' }[u];
      t.place(key ? home[key] : u === 'talk' ? [0, 0, 10] : [g[0], u === 'badge' ? 3.54 : 0, g[1] + 0.8], 0);
      const q = t.targets().find((z) => z.use === u);
      if (!q) continue;
      run(0.2); q.go(); run(5);
      if (t.chat) { for (let i = 0; i < 9 && t.chat; i++) { t.use(); run(0.5); } }
      if (!document.getElementById('page').hidden) document.getElementById('page').click();
      if (t.town.player.seat !== null) t.town.sit(null);
      if (t.motion) return [`${u} 沒有結束`];
    }
    return names.filter((n) => !t.done.has(n));
  });
  assert.deepEqual(left, [], '還有沒做成的互動');
  // 城裡的事：六種店各走一間，買東西、接跑腿、送到、送禮、看地圖
  const deeds = await pc.evaluate(async () => {
    const t = game.town, run = (s) => { for (let i = 0; i < s * 20; i++) t.advance(0.05, true); }, page = document.getElementById('page'), rows = () => [...page.querySelectorAll('.row')], log = [];
    t.setHour(10);
    const near = (pos) => t.place([pos[0], t.city.map.land(pos[0], pos[2]) + 0.2, pos[2]], 0);
    for (const kind of ['bakery', 'smithy', 'herbs', 'tailor', 'books']) {
      const r = t.city.rooms.find((q) => q.kind === kind);
      t.purse.coins = 30; t.parcel = null;
      const n = t.city.map.nodes[`t${r.id}`];
      near([n[0], 0, n[1]]); run(0.3);
      if (t.town.room?.id !== r.id) { log.push(`${kind} 不在店內`); continue; }
      const uses = { bakery: 'eat', smithy: 'hammer', herbs: 'brew', tailor: 'cloth', books: 'tome' }[kind], s = t.city.map.spots.find((q) => q.use === uses && q.id.endsWith(`@${r.id}`));
      near(s.pos); const g = t.targets().find((q) => q.use === uses); if (!g) log.push(`${kind} 沒有 ${uses}`); else { g.go(); run(4); if (!page.hidden) page.click(); }
      near([n[0], 0, n[1]]); run(0.2);
      t.targets().find((q) => q.use === 'shop').go();
      if (page.hidden) { log.push(`${kind} 沒有老闆`); continue; }
      const before = t.purse.coins;
      rows()[0].click();
      if (t.purse.coins >= before) log.push(`${kind} 買東西沒扣錢`);
      rows().find((b) => b.textContent.startsWith('接跑腿')).click();
      if (!t.parcel) log.push(`${kind} 沒接到跑腿`);
      run(0.2);
      const p = { ...t.parcel }, coins = t.purse.coins;
      if (p.room) {
        const q = t.city.map.nodes[`t${p.to}`]; near([q[0], 0, q[1]]); run(0.2);
        t.targets().find((z) => z.use === 'shop').go();
        rows().find((b) => b.textContent.startsWith('交出'))?.click();
      } else { const w = t.resident(p.to); w.act = 'idle'; w.path = []; w.seat = null; w.task = { at: 'plaza', act: 'idle', time: 99 }; w.pos = [-0.5, 0, 8]; t.place([-0.5, 0, 9], 0); t.say(p.to); }
      for (let i = 0; i < 6 && t.chat; i++) { t.use(); run(0.5); }
      if (t.purse.coins !== coins + p.pay) log.push(`${kind} 送到後沒拿到錢：${JSON.stringify(p)}`);
    }
    const c = [...t.who.values()].find((q) => t.resident(q.id).act !== 'home'), w = t.resident(c.id);
    w.act = 'idle'; w.path = []; w.seat = null; w.task = { at: 'plaza', act: 'idle', time: 99 }; w.pos = [-0.5, 0, 8]; t.place([-0.5, 0, 9], 0);
    t.say(c.id); for (let i = 0; i < 8 && t.chat; i++) { t.use(); run(0.4); }
    if (!t.offer) log.push('說完話沒有送禮的選項'); else { const was = t.purse.bond[c.id] ?? 0; t.gift(c.id); rows()[0].click(); run(0.5); if (!(t.purse.bond[c.id] > was)) log.push('送禮沒有增加交情'); }
    for (let i = 0; i < 6 && t.chat; i++) { t.use(); run(0.4); }
    // 收件人已經回家，在門口敲門也送得到
    { t.setHour(2); const s = [...t.who.values()].find((q) => t.resident(q.id).away ), r = t.resident(s.id), coins = t.purse.coins; t.parcel = { item: '信', from: 'x', to: s.id, room: false, pay: 5 }; t.place([r.pos[0], r.pos[1], r.pos[2] + 0.1], 0); run(0.1); t.targets().find((q) => q.id === 'parcel')?.go(); if (t.purse.coins !== coins + 5) log.push('敲門送不到'); t.setHour(12); }
    const rail = t.city.map.spots.find((q) => q.use === 'bridge'); t.place([rail.pos[0], 0.95, rail.pos[2] - 0.8], Math.PI); t.targets().find((q) => q.use === 'bridge').go(); run(3);
    // 街頭場景可以停下來看
    { t.setHour(12); const s = t.city.scenes.find((q) => q.from < 11 && q.to > 13); t.place([s.x + 0.6, s.y, s.z + 2], 0); run(0.1); const g = t.targets().find((q) => q.use === 'scene'); if (!g) log.push('場景看不到'); else { g.go(); if (!t.done.has('scene')) log.push('場景沒有反應'); } }
    // 每間店的怪東西、每座地標都看得到；每種場景都能幫忙，而且隔天換新
    t.setWeather('clear'); t.town.rain = 0;
    for (const r of t.city.rooms) { if (r.id === 'inn') continue; const q = t.city.map.spots.find((z) => z.id === `curio@${r.id}`); near(q.pos); run(0.05); const g = t.targets().find((z) => z.id === q.id); if (!g) { log.push(`${r.name} 的怪東西碰不到`); continue; } g.go(); run(1.5); }
    for (const k of t.city.landmarks) { const q = t.city.map.spots.find((z) => z.id === `mark#${k.id}`); near(q.pos); run(0.05); const g = t.targets().find((z) => z.id === q.id); if (!g) log.push(`${k.name} 碰不到`); else g.go(); }
    const helped = new Set(), yesterday = JSON.stringify(t.city.scenes.map((q) => q.kind));
    for (let d = 0; d < 6; d++) {
      for (const h of [8, 13, 18.5]) {
        t.setHour(h); t.town.rain = 0; t.setWeather('clear');
        for (const q of t.city.scenes) {
          if (helped.has(q.kind) || h < q.from + 0.3 || h >= q.to - 0.3) continue;
          t.purse.coins = 20; near([q.x, 0, q.z + 0.4]); run(0.05);
          t.targets().find((z) => z.id === q.id)?.go(); run(0.1);
          const g = t.targets().find((z) => z.id === q.id && z.use === 'help'); if (!g) continue;
          g.go(); run(2.6); if (t.helped.has(q.id)) helped.add(q.kind);
        }
      }
      if (t.festival.today) { t.setHour(t.festival.today === '提燈節' ? 20.5 : 12.5); const r = t.town.residents.find((q) => q.task?.out && ['kite', 'lantern', 'dance'].includes(q.act)); if (!r) log.push(`${t.festival.today} 沒有人過節`); else { t.place([r.pos[0], r.pos[1], r.pos[2] + 1.5], 0); run(0.2); } }
      t.nextDay();
    }
    if (JSON.stringify(t.city.scenes.map((q) => q.kind)) === yesterday) log.push('隔天街上沒有變化');
    if (helped.size < 27) log.push(`只有 ${helped.size} 種場景幫得上忙：${[...helped]}`);
    for (const k of ['scene', 'help', 'curio', 'landmark', 'feast']) if (!t.done.has(k)) log.push(`${k} 沒有完成`);
    t.town.day = 1; t.turn(); t.setHour(12);
    t.openMap(); if (!page.querySelector('canvas')) log.push('沒有地圖'); page.click();
    return { log, done: t.done.size };
  });
  assert.deepEqual(deeds.log, []);
  await pc.waitForTimeout(1000);
  // 在城裡各處走動時的負擔
  for (const [n, p, yaw, h, day] of [['laundry', [14, 0, -13], 1.6, 15], ['backyard', [20, 0, 3], 2.79, 12], ['street', [30, 0, 11.5], -1.5, 12], ['plaza', [62, 0, 23], -1.9, 12], ['bridge', [103.5, 0.95, 22], 0.3, 17.5], ['chapel', [165, 11, -16], 0, 8], ['hill', [150, 6.5, 10.5], -0.8, 18], ['forge', [42, 1, -19], -1.0, 9], ['roots', [40, 3, -89], -1.3, 14], ['wheat', [30, 0.5, 50], 1.6, 10], ['night', [62, 0, 40], 0.3, 21], ['lanterns', [26, 0, 13.4], -1.3, 20.5, 6], ['flowers', [62, 0, 23], -1.9, 12, 4], ['kites', [150, 2, 62], -2.4, 12.4, 2]]) {
    await pc.evaluate(([p, yaw, h, day]) => { const t = game.town; if (t.town.day !== (day ?? 1)) { t.town.day = day ?? 1; t.turn(); } t.setHour(h); t.setWeather('clear'); t.place(p, yaw); for (let i = 0; i < 60; i++) t.advance(0.05, true); }, [p, yaw, h, day]);
    await pc.waitForTimeout(900);
    await pc.screenshot({ path: `${shots}city-${n}.png` });
    assert.equal(await pc.evaluate("game.phase === 'play' ? 'play' : `pause by ${game.why}`"), 'play', '關掉清單後不該跳出暫停');
    // 連影子一起更新的那一格最重，固定量它
    const i = await pc.evaluate(() => { const { renderer: g, scene, camera } = game.town.stage; g.shadowMap.needsUpdate = true; g.info.reset(); g.render(scene, camera); return { calls: g.info.render.calls, triangles: g.info.render.triangles }; });
    console.log(n, i.calls, i.triangles);
    assert.ok(i.triangles < 2000000 && i.calls < 650, `${n} 負擔過重：${i.calls} 次、${i.triangles} 面`);
  }
  // 四種時段 × 四種天氣都畫得出來
  for (const [i, [h, w]] of [[7.4, 'fog'], [12.5, 'clear'], [17.4, 'wind'], [21, 'rain']].entries()) {
    await pc.evaluate(([h, w]) => { const t = game.town; t.setHour(h); t.setWeather(w); t.place([2.5, 0, 11.8], 0.5); for (let i = 0; i < 300; i++) t.advance(0.05, true); }, [h, w]);
    await pc.waitForTimeout(700);
    await pc.screenshot({ path: `${shots}town-${i}.png` });
  }
  // 走近聊天的兩個人，聽得到他們在說什麼
  const heard = await pc.evaluate(() => {
    const t = game.town; t.setHour(12.5); t.setWeather('clear'); t.town.rain = 0; t.place([78, 0, 12], 0);
    for (let n = 0; n < 2400; n++) {
      t.advance(0.05, true);
      const c = t.town.chats.find((q) => q.turn === 0 && q.t < 0.1);
      if (!c) continue;
      const a = c.a.pos, b = c.b.pos, x = (a[0] + b[0]) / 2, z = (a[2] + b[2]) / 2, dx = b[2] - a[2], dz = a[0] - b[0], l = Math.hypot(dx, dz), px = x + (dx / l) * 2.9, pz = z + (dz / l) * 2.9;
      t.place([px, t.city.map.land(px, pz), pz], Math.atan2(px - x, pz - z), 0);
      for (let i = 0; i < 6; i++) t.advance(0.05, true);
      const e = [...document.querySelectorAll('.hush')].find((q) => !q.hidden);
      if (e) return e.textContent;
    }
    return '';
  });
  assert.ok(heard.length > 1, '聽不到別人聊天');
  console.log('聽見：', heard);
  const info = await pc.evaluate('game.info()');
  assert.ok(info.triangles < 2000000 && info.calls < 650, `負擔過重：${JSON.stringify(info)}`);
  await pc.evaluate("document.getElementById('stop').click()");
  await pc.getByRole('button', { name: '回主選單' }).dispatchEvent('click');
  await pc.getByRole('button', { name: '練習', exact: true }).dispatchEvent('click'); await pc.getByRole('button', { name: '先去練習場' }).dispatchEvent('click');
  await pc.waitForFunction("game.phase === 'play' && document.body.classList.contains('town') === false");
  await pc.close();

  const phone = await open({ viewport: { width: 740, height: 340 }, hasTouch: true, isMobile: true });
  await phone.evaluate(() => { const t = game.town, r = t.town.residents.find((q) => q.id === 'yadou'); for (const q of t.town.residents) if (q !== r) { q.pos = [9, 0, 14]; } r.path = []; r.seat = null; r.task = { at: 'plaza', act: 'idle', time: 999 }; r.act = 'idle'; r.pos = [0, 0, 9]; t.place([r.pos[0], r.pos[1], r.pos[2] - 1.5], Math.PI, -0.3); });
  await phone.locator('#use').tap();
  await phone.waitForFunction("!document.getElementById('say').hidden");
  await phone.waitForTimeout(600);
  await phone.screenshot({ path: `${shots}town-phone.png` });
  await phone.evaluate(() => { const t = game.town; t.endTalk(); t.setHour(12); t.place([62, 0, 23], -1.9, 0.1); });
  await phone.waitForTimeout(1500);
  const busy = await phone.evaluate('game.info()');
  console.log('手機在廣場', busy.calls, busy.triangles);
  assert.ok(busy.triangles < 900000 && busy.calls < 480, `手機負擔過重：${JSON.stringify(busy)}`);
  await phone.locator('#mapBtn').tap();
  await phone.waitForFunction("!document.getElementById('page').hidden");
  await phone.screenshot({ path: `${shots}city-phone-map.png` });
  await phone.locator('#shut').tap();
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
