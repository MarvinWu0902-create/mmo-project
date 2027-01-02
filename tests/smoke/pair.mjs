// 兩個人真的看得見彼此嗎：npm run build && node tests/smoke/pair.mjs --link server|room
// server 會自己開本機伺服器；room 用假的 claude.use 把兩頁串起來（行為照平台文件寫），真的平台要另外驗證。
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const link = process.argv[process.argv.indexOf('--link') + 1] ?? 'server'; assert.ok(['server', 'room'].includes(link), '--link 要是 server 或 room');
const root = new URL('../../', import.meta.url).pathname, shots = process.env.OUT ?? `${root}test-results`; mkdirSync(shots, { recursive: true });
const PORT = 5371, WS = Number(process.env.PORT ?? 5372), url = `http://127.0.0.1:${PORT}/`, wait = (ms) => new Promise((r) => setTimeout(r, ms));
const site = await preview({ root: `${root}apps/client`, preview: { port: PORT, strictPort: true, host: '127.0.0.1' } });
let server = null;
if (link === 'server') { server = spawn(process.execPath, ['--experimental-transform-types', '--disable-warning=ExperimentalWarning', 'apps/server/src/main.ts'], { cwd: root, env: { ...process.env, PORT: String(WS) }, stdio: ['ignore', 'pipe', 'inherit'] }); await new Promise((ok, no) => { server.stdout.on('data', (d) => { if (String(d).includes('伺服器已開')) ok(); }); server.on('exit', () => no(new Error('伺服器沒有開起來'))); }); }
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const errors = [], pages = new Map();

/** 假的平台：presence 合併、合批、凍結，自己也在名單裡，進出會通知；資料在中間轉成 JSON，和真的一樣只剩純資料。 */
function fake({ me, none }) {
  const frozen = (q) => { if (q && typeof q === 'object') { Object.values(q).forEach(frozen); Object.freeze(q); } return q; };
  let mine = {}, dirty = false, list = [], subs = []; const all = new Map();
  const sender = (peer) => ({ peer, by: null, isMe: peer === me, sameTab: peer === me, kind: 'viewer', guest: false });
  const show = () => { const next = []; for (const [peer, presence] of all) { const old = list.find((q) => q.peer === peer); next.push(old && JSON.stringify(old.presence) === JSON.stringify(presence) ? old : frozen({ ...sender(peer), presence, updatedAt: Date.now() })); } const was = list; list = Object.freeze(next); const change = { peers: list, joined: list.filter((q) => !was.some((w) => w.peer === q.peer)), left: was.filter((q) => !list.some((w) => w.peer === q.peer)), updated: list.filter((q) => was.some((w) => w.peer === q.peer && w !== q)) }; if (change.joined.length || change.left.length || change.updated.length) for (const f of subs) f(change); };
  window.__hear = (peer, text) => { if (text === null) all.delete(peer); else all.set(peer, JSON.parse(text)); show(); };
  const room = Object.freeze({
    presence: async (patch) => { const next = { ...mine }; for (const [k, v] of Object.entries(patch)) if (v === null) delete next[k]; else next[k] = v; if (JSON.stringify(next).length > 4096) throw Object.assign(new Error('太大'), { code: 'invalid_argument' }); mine = next; all.set(me, JSON.parse(JSON.stringify(mine))); dirty = true; },
    peers: () => list, connected: () => true, emit: async () => { throw Object.assign(new Error('不該用到'), { code: 'not_permitted' }); },
    onPeers: (f) => { subs.push(f); queueMicrotask(() => f({ peers: list, joined: list, left: [], updated: [] })); return () => { subs = subs.filter((q) => q !== f); }; },
    onConnection: (f) => { queueMicrotask(() => f(true)); return () => {}; },
  });
  if (!none) { all.set(me, {}); setInterval(() => { if (dirty) { dirty = false; show(); window.__say(JSON.stringify(mine)); } }, 33); }
  window.claude = Object.freeze({ use: async (name) => { await new Promise((r) => setTimeout(r, 400)); return name === 'room' && !none ? (window.__say('{}'), room) : null; } });
}
const last = new Map();
async function open(id, name, look, none = false) {
  const ctx = await browser.newContext({ viewport: { width: 480, height: 270 } }), page = await ctx.newPage(); page.setDefaultTimeout(240000); page.asked = [];
  page.on('pageerror', (e) => errors.push(`${id} ${e.stack ?? e.message}`)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(`${id} ${m.text().slice(0, 500)}`); }); page.on('request', (r) => page.asked.push(r.url()));
  await page.addInitScript(([name, look]) => { if (!localStorage.getItem('hengmu-me')) localStorage.setItem('hengmu-me', JSON.stringify({ name, look })); }, [name, look]);
  if (link === 'room' || none) {
    await page.exposeFunction('__say', (text) => { last.set(id, text); for (const [k, p] of pages) if (k !== id) p.evaluate(([a, b]) => window.__hear(a, b), [id, text]).catch(() => {}); });
    await page.addInitScript(fake, { me: id, none });
  }
  await page.goto(`${url}${link === 'server' && !none ? `?server=ws://127.0.0.1:${WS}` : ''}#test`); await page.waitForFunction('document.body.dataset.ready'); await page.evaluate('game.visit()'); await page.waitForFunction("game.town && game.phase === 'play'");
  if (!none) { pages.set(id, page); if (link === 'room') for (const [k, text] of last) if (k !== id) await page.evaluate(([a, b]) => window.__hear(a, b), [k, text]); await page.waitForFunction('game.town.nearby.live'); }
  return page;
}
const peek = (p) => p.evaluate('game.town.nearby.live.peek()'), me = (p) => p.evaluate('[...game.town.town.player.pos]'), place = (p, pos, yaw) => p.evaluate(([pos, yaw]) => { const t = game.town; t.setHour(12); t.setWeather('clear'); t.town.rain = 0; pos[1] = t.town.ground.height(pos[0], pos[2], 1.5); t.place(pos, yaw, -0.04); }, [pos, yaw]);
const sees = (p, test, what) => p.waitForFunction(`(() => { const s = game.town.nearby.live.peek(), q = s.list[0]; return ${test}; })()`, undefined, { timeout: 90000 }).catch(async () => { throw new Error(`等不到：${what}　${JSON.stringify(await peek(p))}`); });
const big = async (p, file) => { await p.setViewportSize({ width: 1600, height: 900 }); await wait(2500); await p.screenshot({ path: `${shots}/${file}.png` }); await p.setViewportSize({ width: 480, height: 270 }); };
try {
  // 單機：平台說沒有 room 時，不多載入、不顯示、不報錯
  const alone = await open('alone', '獨行客', 5, true); await wait(1500);
  assert.equal(await alone.evaluate('String(game.town.nearby.live)'), 'null'); assert.equal(await alone.locator('#about, #wheel, .peer').count(), 0, '單機不該出現連線的介面'); assert.ok(!alone.asked.some((u) => /\/(others|server|room)-/.test(u)), '單機不該載入連線的檔案');
  await alone.context().close();

  const a = await open('pa', '阿苔', 12), b = await open('pb', '逐風客', 203);
  await place(a, [30, 0, 12.6], -1.5708); await place(b, [34.2, 0, 12.1], 1.5708);
  await sees(a, "s.about === '附近有 1 位登環者' && q && q.far < 5", 'A 看到 B'); await sees(b, "s.about === '附近有 1 位登環者' && q && q.far < 5", 'B 看到 A');
  assert.equal((await peek(a)).list[0].name, '逐風客'); assert.equal((await peek(b)).list[0].name, '阿苔'); await sees(a, 'q.tag && q.close', '名字牌');
  const gap = async () => { const s = (await peek(a)).list[0].pos, q = await me(b); return Math.hypot(s[0] - q[0], s[1] - q[1], s[2] - q[2]); };
  // 兩頁共用兩顆核心、每秒只畫幾格，所以等它追上，再量停下來之後差多少
  const settle = async (what) => { let d = await gap(); for (let i = 0; i < 40 && d >= 0.5; i++) { await wait(500); d = await gap(); } assert.ok(d < 0.5, `${what}差了 ${d}`); await wait(500); return gap(); };
  const still = await settle('站著時');
  // 招呼：按 Z 再按數字
  const greet = async (n) => { await b.waitForFunction('!game.town.busy'); await b.keyboard.down('KeyZ'); await b.waitForFunction("!document.getElementById('gestures').hidden"); await b.keyboard.press(`Digit${n}`); await b.keyboard.up('KeyZ'); };
  await greet(1); await sees(a, "q.call === 'wave'", '揮手'); await a.setViewportSize({ width: 1600, height: 900 }); await wait(1200); await greet(1); await sees(a, "q.call === 'wave'", '揮手'); await wait(300); await a.screenshot({ path: `${shots}/${link}-a-wave.png` }); await a.setViewportSize({ width: 480, height: 270 });
  await greet(2); await sees(a, "q.call === 'point'", '指向前方'); await greet(4); await sees(a, "q.call === 'nod'", '點頭');
  await big(b, `${link}-b-sees-a`);
  // 走、跑、蹲
  const go = async (keys, test, what) => { for (const k of keys) await b.keyboard.down(k); await sees(a, test, what); for (const k of keys) await b.keyboard.up(k); };
  await place(b, [44, 0, 12.1], 1.5708); await sees(a, 'q.far > 12 && q.speed === 0', 'B 走遠'); await go(['KeyW'], "q.speed > 0.8 && q.mode === 'walk'", '走路'); await go(['KeyW', 'ShiftLeft'], "q.speed > 1.2 && q.mode === 'walk'", '跑步'); await go(['KeyC'], "q.mode === 'crouch'", '蹲下');
  await place(b, [34.2, 0, 12.1], 1.5708); await sees(a, 'q.far < 5 && !q.hide', 'B 回來'); const after = await settle('停下後');
  await greet(3); await sees(a, "q.mode === 'sit'", '坐下'); await wait(1200); await big(a, `${link}-a-sit`);
  // 轉盤與名字
  await a.setViewportSize({ width: 1600, height: 900 }); await a.keyboard.down('KeyZ'); await a.waitForFunction("!document.getElementById('gestures').hidden"); await wait(1500); await a.screenshot({ path: `${shots}/${link}-wheel.png` });
  await a.keyboard.press('KeyN'); await a.keyboard.up('KeyZ'); await a.waitForSelector('#myName'); await a.fill('#myName', '<b>x</b>'); assert.ok(await a.getByRole('button', { name: '就叫這個' }).isDisabled(), '有標記的名字應該不能用'); await a.fill('#myName', ''); await a.locator('#myName').pressSequentially('Moss fm'); assert.equal(await a.inputValue('#myName'), 'Moss fm', '打字時不該觸發遊戲的快捷鍵'); await a.fill('#myName', '踏苔人'); await a.screenshot({ path: `${shots}/${link}-name.png` }); await a.keyboard.press('Enter'); await sees(b, "q.name === '踏苔人'", '改過的名字'); await a.setViewportSize({ width: 480, height: 270 });
  // 灌壞資料進來：不顯示、不出錯
  await a.evaluate(() => { const c = game.town.nearby.live.crew; for (const raw of [null, 1, 'x', [1, 2], Array(11).fill(1e9), { p: 1 }, new Uint8Array(21)]) c.pose('壞人', raw); c.card('壞人', '<img src=x onerror=alert(1)>'); }); await wait(600); const now = await peek(a); assert.equal(now.count.bad, 7); assert.equal(now.about, '附近有 1 位登環者'); assert.equal(await a.locator('.peer img').count(), 0);
  await a.evaluate("game.town.nearby.live.crew.gone('壞人')");
  // 離開
  await b.context().close(); pages.delete('pb'); last.delete('pb'); if (link === 'room') await a.evaluate("window.__hear('pb', null)");
  await sees(a, "s.about === '' && !s.list.length", 'B 離開後'); assert.equal(await a.locator('.peer').count(), 0);
  // 伺服器關掉，遊戲照玩
  if (server) { server.removeAllListeners('exit'); server.kill(); server = null; await wait(3000); const t = await a.evaluate('game.town.town.time'); await wait(2000); assert.ok((await a.evaluate('game.town.town.time')) > t, '伺服器關掉後遊戲停住了'); }
  assert.deepEqual(errors, []);
  console.log(`${link}：兩頁互相看得見。站著時差 ${still.toFixed(3)} 公尺，走動停下後差 ${after.toFixed(3)} 公尺。截圖在 ${shots}`);
} finally { server?.kill(); await browser.close(); await site.close(); }
process.exit(0);
