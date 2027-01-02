// 兩次紀錄並排比。用法：npm run studio:compare -- <舊資料夾> <新資料夾>
// 印出指標對照表，並在新資料夾留下 compare.jpg：每一列左邊是舊的、右邊是新的，同一條路線、同一秒。
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { launch, montage, ROOT } from './lib.mjs';

const dirs = process.argv.slice(2).map((d) => resolve(ROOT, d)); if (dirs.length !== 2) { console.error('用法：npm run studio:compare -- <舊資料夾> <新資料夾>'); process.exit(1); }
const [old, now] = dirs.map((d) => JSON.parse(readFileSync(join(d, 'metrics.json'), 'utf8')));
/** 要比的數字，以及變大是好（1）、變小是好（-1）或不判斷（0）。 */
const KEYS = [['新事物數', 1], ['新事物間隔中位秒', -1], ['新事物間隔最長秒', -1], ['連續無可互動物最長公尺', -1], ['誘因數', 1], ['走到的目標數', 1], ['意圖缺口_代理值_前方無未去目標的時間占比', -1], ['走了公尺', 0], ['卡住次數', -1], ['倒下次數', 0], ['最重畫面.calls', -1], ['最重畫面.triangles', -1], ['規則每步毫秒.p95', -1], ['頁面錯誤數', -1], ['存檔比對.不一致', -1]];
const NAMES = { '最重畫面.calls': '最重畫面的繪製次數', '最重畫面.triangles': '最重畫面的三角面', '規則每步毫秒.p95': '規則每步毫秒 p95（受機器負載影響）', '存檔比對.不一致': '存檔不一致的項目數' };
const take = (r, k) => { const v = k.split('.').reduce((a, q) => a?.[q], r); return Array.isArray(v) ? v.length : v; }, tidy = (v) => String(Math.round(v * 1000) / 1000);
const wide = (s) => [...s].reduce((n, c) => n + (c.charCodeAt(0) > 0x2e7f ? 2 : 1), 0), pad = (s, n, left) => (left ? s + ' '.repeat(Math.max(0, n - wide(s))) : ' '.repeat(Math.max(0, n - wide(s))) + s);

console.log(`舊：${dirs[0]}（${old.meta.commit}，種子 ${old.meta.種子}）\n新：${dirs[1]}（${now.meta.commit}，種子 ${now.meta.種子}）`);
if (old.meta.種子 !== now.meta.種子) console.log('注意：種子不同，差異有一部分來自種子。');
const both = Object.keys(old.routes).filter((n) => now.routes[n]), only = [...Object.keys(old.routes), ...Object.keys(now.routes)].filter((n) => !both.includes(n));
if (only.length) console.log(`只有一邊有、沒有比的路線：${only.join('、')}`);
if (!both.length) { console.error('兩邊沒有共同的路線'); process.exit(1); }
for (const n of both) {
  console.log(`\n${n}　${now.routes[n].路線}\n${pad('指標', 46, true)}${pad('舊', 12)}${pad('新', 12)}${pad('差', 12)}`);
  for (const [k, good] of KEYS) { const a = take(old.routes[n], k), b = take(now.routes[n], k); if (typeof a !== 'number' || typeof b !== 'number') continue; const d = b - a; console.log(`${pad(NAMES[k] ?? k.replaceAll('_', ' '), 46, true)}${pad(tidy(a), 12)}${pad(tidy(b), 12)}${pad(d ? (d > 0 ? '+' : '') + tidy(d) : '—', 12)}${d && good ? (d * good > 0 ? '　較好' : '　較差') : ''}`); }
}
const cells = [], list = [...old.meta.拼貼, ...now.meta.拼貼.filter((q) => !old.meta.拼貼.some((o) => o.text === q.text))].filter((q) => both.includes(q.text[0])); let lost = 0;
for (const q of list) { if (cells.length >= 24) break; if (!q.files.every((f) => dirs.every((d) => existsSync(join(d, f))))) { lost++; continue; } for (const [i, d] of dirs.entries()) cells.push({ images: q.files.map((f) => readFileSync(join(d, f))), text: `${i ? '新' : '舊'}　${q.text}` }); }
if (lost) console.log(`\n有 ${lost} 格在其中一邊沒有照片，略過。`);
if (cells.length) { const browser = await launch(); try { const file = join(dirs[1], 'compare.jpg'); writeFileSync(file, await montage(browser, cells, { cols: 2, title: `左：舊 ${old.meta.commit}　右：新 ${now.meta.commit}` })); console.log(`\n並排拼貼：${file}`); } finally { await browser.close(); } }
