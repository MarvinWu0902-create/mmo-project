// 照標準路線玩一次，留下時間軸、指標與縮圖拼貼。
// 用法：npm run studio:route -- --route all --seed 1 --out .studio/evidence/某次
//   --route  A、B、C、D、E，可用逗號並列；省略或 all 為五條全跑
//   --seed   同一個種子、同一版遊戲，timeline.csv 會完全相同
//   --port   預設 5361
// 定義
//   新事物：本段開始之後，第一次「進入畫面、60 公尺內、沒有被地形或牆擋住」的新種類（一種職業、一種能碰的東西、一種生物）、新地名，或第一次走進的新地區。
//           同一種的第二個不算。每 0.5 秒看一次。每一段各自從零開始算。
//   可互動物與生物：門、座位、能碰的物件、街景、居民、動物、狼、根粒、立石、路上的事、馱山獸。純裝飾不算。
//   可辨識目標：有名字的地方、營地、店、地標、石歌、路上的事、狼群、馱山獸。走到它的範圍內就算去過。
//   誘因數：本段裡，前方 120 度、150 公尺內看得到過的未去過目標，不重複計數。
//   意圖缺口代理值：前方 120 度、150 公尺內一個未去過的可辨識目標都看不到的時間占比。這是幾何上的代理，不是真的知道玩家想做什麼。
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { build } from 'vite';
import { fresh, launch, montage, ROOT, serve } from './lib.mjs';

const { values: arg } = parseArgs({ options: { route: { type: 'string', default: 'all' }, seed: { type: 'string', default: '1' }, out: { type: 'string', default: 'test-results/studio' }, port: { type: 'string', default: '5361' } } });
const here = new URL('./', import.meta.url).pathname, read = (f) => readFileSync(join(here, f), 'utf8');
const ROUTES = JSON.parse(read('routes.json')), names = arg.route === 'all' ? Object.keys(ROUTES) : arg.route.toUpperCase().split(','), seed = Number(arg.seed), out = resolve(ROOT, arg.out);
for (const n of names) if (!ROUTES[n]) throw new Error(`沒有路線 ${n}，可用的有 ${Object.keys(ROUTES).join('、')}`);
if (!Number.isInteger(seed)) throw new Error('--seed 要是整數');
const began = Date.now(), W = 800, H = 450;

fresh();
const world = [(await build({ root: ROOT, configFile: false, logLevel: 'error', build: { write: false, minify: false, lib: { entry: join(here, 'world.mjs'), formats: ['iife'], name: 'HENGMU' } } }))].flat()[0].output[0].code;
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' }).trim();
mkdirSync(join(out, 'frames'), { recursive: true }); for (const n of names) rmSync(join(out, 'frames', n), { recursive: true, force: true });
const site = await serve(Number(arg.port)), browser = await launch();

const middle = (a) => { const b = [...a].sort((x, y) => x - y), n = b.length; return n ? (n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2) : null; }, at = (a, k) => { const b = [...a].sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(b.length * k))] ?? null; }, round = (v, k = 2) => (v === null ? null : Math.round(v * 10 ** k) / 10 ** k);
const COLUMNS = [['route', '路線'], ['seg', '段'], ['t', '時間秒'], ['hour', '遊戲時刻'], ['weather', '天氣'], ['x', 'x'], ['y', 'y'], ['z', 'z'], ['area', '區域'], ['mode', '移動方式'], ['near', '視野內60公尺可互動物與生物'], ['far', '遠處地標'], ['tip', '提示文字'], ['stamina', '體力'], ['hp', '血量'], ['since', '距上次新事物秒數'], ['fresh', '這段時間的新事物']];
const cell = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replaceAll('"', '""')}"` : String(v));

async function enter(page) {
  await page.waitForFunction('document.body.dataset.ready', undefined, { polling: 200 });
  await page.evaluate(() => [...document.querySelectorAll('#body button')].find((b) => /^(走進根前城|繼續)$/.test(b.textContent)).click());
  await page.waitForFunction("game.town && game.phase === 'play'", undefined, { polling: 200 });
}
async function play(name) {
  const R = ROUTES[name], errors = [], rows = [], parts = [], cells = [], heavy = { calls: 0, triangles: 0, callsAt: '', trianglesAt: '' }, start = Date.now();
  const context = await browser.newContext({ viewport: { width: W, height: H } }), page = await context.newPage(); page.setDefaultTimeout(240000);
  page.on('pageerror', (e) => errors.push(String(e.stack ?? e.message).slice(0, 600)));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text().slice(0, 400)); });
  page.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) errors.push(`${r.status()} ${r.url()}`); });
  // 只用本機檔案，外面的字型不連，結果才不受網路影響
  await page.route((u) => u.hostname !== '127.0.0.1' && /^https?:$/.test(u.protocol), (r) => r.abort());
  // 畫質固定為高：自動畫質會照畫面速度降級，每台機器量到的就不一樣
  await page.addInitScript("if (!localStorage.getItem('hengmu-settings')) localStorage.setItem('hengmu-settings', JSON.stringify({ quality: 'high' }));");
  await page.addInitScript(read('clock.js')); await page.addInitScript(`${world}\nwindow.HENGMU = HENGMU;`);
  await page.goto(site.url); await enter(page);
  await page.evaluate(read('play.js')); await page.evaluate((s) => window.__studio.freeze(s), seed);
  const weigh = async (where) => { const d = await page.evaluate('window.__studio.paint()'); if (d.calls > heavy.calls) { heavy.calls = d.calls; heavy.callsAt = where; } if (d.triangles > heavy.triangles) { heavy.triangles = d.triangles; heavy.trianglesAt = where; } };
  const shoot = async (label) => { mkdirSync(join(out, 'frames', name), { recursive: true }); await weigh(label); const b = await page.screenshot({ type: 'jpeg', quality: 50 }), file = join('frames', name, `${label.replace(/[\s/,]+/g, '_')}.jpg`); writeFileSync(join(out, file), b); return { b, file }; };
  for (const s of R.segments) {
    await page.evaluate(([s, seed]) => window.__studio.begin(s, seed), [s, seed]);
    const turning = s.bot === 'turn', shots = new Map((turning ? [0, 4, 8, 12] : s.shots ?? []).map((t) => [t, null])), marks = [...new Set([...shots.keys(), ...Array.from({ length: Math.ceil(s.seconds / 15) }, (_, i) => (i + 1) * 15), s.seconds])].filter((t) => t <= s.seconds).sort((a, b) => a - b); let fought = null, end = false;
    for (const t of marks) {
      // 分小段推進，頁面不會一次卡太久；打鬥時趁劍揮出去的瞬間留一張
      for (let k = 0; !end && k < t;) { k = s.bot === 'fight' ? Math.min(t, (await page.evaluate('window.__studio.now()')) + 0.25) : t; const r = await page.evaluate((u) => window.__studio.run(u), k); end = r.done && r.t < s.seconds - 0.01; if (s.bot === 'fight' && !fought && await page.evaluate('window.__studio.swinging()')) fought = await shoot(`${s.name}_揮砍`); }
      const label = `${s.name}_${turning ? `${(t / 4) * 90}度` : `${t}秒`}`;
      if (shots.has(t)) shots.set(t, await shoot(label)); else if (!end) await weigh(label);
      if (end) break;
    }
    const log = await page.evaluate('window.__studio.end()'); rows.push(...log.rows.map((r) => ({ route: name, ...r }))); parts.push({ name: s.name, ...log });
    const got = [...shots].filter(([, q]) => q), put = (list, text, best = false) => cells.push({ images: list.map((q) => q.b), files: list.map((q) => q.file), text, best });
    if (turning) put(got.map(([, q]) => q), `${name} ${s.name}（四個方向）`, true);
    else for (const [t, q] of got) put([q], `${name} ${s.name} ${t} 秒`, s.best?.includes(t));
    if (fought) put([fought], `${name} ${s.name} 揮砍`, s.best?.includes('fight'));
    console.log(`  ${name} ${s.name}：${log.seconds} 秒，新事物 ${log.news.length}，累計 ${Math.round((Date.now() - start) / 1000)} 秒`);
  }
  const cost = await page.evaluate('window.__studio.cost()'); let save;
  if (R.reload) {
    const before = await page.evaluate('window.__studio.snapshot()');
    await page.reload(); await enter(page); await page.evaluate(read('play.js'));
    const after = await page.evaluate('window.__studio.snapshot()'), near = { 時刻: 0.02, 位置: 0.6, 面向: 0.02, 血量: 1, 雨: 0.02, 霧: 0.02, 熟練: 0.5 };
    const same = (a, b, d) => (typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) <= d : a && b && typeof a === 'object' && typeof b === 'object' ? Object.keys({ ...a, ...b }).every((k) => same(a[k], b[k], d)) : a === b);
    save = { 比對項目: Object.keys(before).length, 不一致: Object.keys(before).filter((k) => !same(before[k], after[k], near[k] ?? 0)).map((k) => ({ 項目: k, 存檔前: before[k], 載入後: after[k] })), 容許誤差: near };
    // 沒有存到東西的「一致」不算數
    save.有內容 = { 根粒: before.根粒.length, 地名: before.地名.length, 做過的事: before.做過的事.length, 銅葉: before.銅葉 };
  }
  await context.close();
  return { rows, cells, errors, metrics: { 路線: R.title, 真實耗時秒: Math.round((Date.now() - start) / 1000), ...sum(parts), 最重畫面: heavy, 規則每步毫秒: { p50: round(at(cost, 0.5), 3), p95: round(at(cost, 0.95), 3), p99: round(at(cost, 0.99), 3), 步數: cost.length }, 頁面錯誤數: errors.length, 頁面錯誤: errors.slice(0, 5), ...(save ? { 存檔比對: save } : {}), 各段: parts.map(tell) } };
}
/** 兩次新事物之間的秒數；最後一次到結束也算一段，只計入最長。 */
const gaps = (p) => { const t = [0, ...p.news.map((q) => q.t)], d = t.slice(1).map((v, i) => round(v - t[i], 1)).filter((v) => v > 0); return { d, tail: round(p.seconds - (t.at(-1) ?? 0), 1) }; };
const sum = (ps) => { const g = ps.map(gaps), scans = ps.reduce((a, p) => a + p.scans, 0); return { 遊戲秒數: round(ps.reduce((a, p) => a + p.seconds, 0), 1), 走了公尺: Math.round(ps.reduce((a, p) => a + p.walked, 0)), 新事物數: ps.reduce((a, p) => a + p.news.length, 0), 新事物間隔中位秒: middle(g.flatMap((q) => q.d)), 新事物間隔最長秒: Math.max(...g.flatMap((q) => [...q.d, q.tail])), 連續無可互動物最長公尺: Math.round(Math.max(...ps.map((p) => p.emptyMax))), 誘因數: ps.reduce((a, p) => a + p.lures.length, 0), 走到的目標數: ps.reduce((a, p) => a + p.reached.length, 0), 意圖缺口_代理值_前方無未去目標的時間占比: round(ps.reduce((a, p) => a + p.gap, 0) / scans, 3), 卡住次數: ps.reduce((a, p) => a + p.stuck, 0), 倒下次數: ps.reduce((a, p) => a + p.died, 0) }; };
const tell = (p) => ({ 段: p.name, ...sum([p]), 誘因: p.lures, 走到: p.reached, 新事物: p.news.map((q) => `${q.t}秒 ${q.name}`), ...(p.did.length ? { 碰過的東西: p.did.map((q) => `${q.t}秒 ${q.what}`) } : {}), ...(p.edge ? { 走到世界邊緣秒數: p.edge } : {}), ...(p.gate ? { 城門: p.gate, 出城秒數: p.outAt ?? null } : {}), ...(p.fight.swing ? { 戰鬥: { 揮砍: p.fight.swing, 命中: p.fight.hit, 擊倒: p.fight.kill, 彈反: p.fight.parry, 被打中: p.fight.hurt } } : {}) });

const routes = {}, rows = [], cells = []; let failed = 0;
try {
  for (const n of names) { console.log(`路線 ${n}：${ROUTES[n].title}`); const r = await play(n); routes[n] = r.metrics; rows.push(...r.rows); cells.push(...r.cells); failed += r.errors.length; }
  const pick = cells.length > 12 ? [...cells.filter((c) => c.best), ...cells.filter((c) => !c.best)].slice(0, 12).sort((a, b) => cells.indexOf(a) - cells.indexOf(b)) : cells;
  const meta = { commit: git('rev-parse', '--short', 'HEAD'), 遊戲程式有未提交的修改: git('status', '--porcelain', '--', 'apps', 'packages') !== '', 種子: seed, 路線: names, 畫面: `${W}x${H} 高畫質`, 總耗時秒: Math.round((Date.now() - began) / 1000), 拼貼: pick.map(({ text, files }) => ({ text, files })) };
  writeFileSync(join(out, 'timeline.csv'), `\ufeff${[COLUMNS.map((c) => c[1]), ...rows.map((r) => COLUMNS.map((c) => cell(r[c[0]])))].map((r) => r.join(',')).join('\n')}\n`);
  writeFileSync(join(out, 'metrics.json'), `${JSON.stringify({ meta, routes }, null, 1)}\n`);
  writeFileSync(join(out, 'sheet.jpg'), await montage(browser, pick, { title: `恆木標準路線 ${names.join('')}　種子 ${seed}　${meta.commit}` }));
  console.log(`完成，${meta.總耗時秒} 秒，頁面錯誤 ${failed}。輸出在 ${out}`);
} finally { await browser.close(); site.close(); }
