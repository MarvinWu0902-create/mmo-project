// 伺服器、瀏覽器、拼貼：studio:route 與 studio:compare 共用。
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

export const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const DIST = join(ROOT, 'apps/client/dist');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };

const newest = (dir) => readdirSync(dir, { withFileTypes: true }).reduce((t, f) => (f.name === 'node_modules' || f.name === 'dist' ? t : Math.max(t, f.isDirectory() ? newest(join(dir, f.name)) : statSync(join(dir, f.name)).mtimeMs)), 0);
/** 建置結果比原始碼舊就重建，免得量到上一版。 */
export function fresh() {
  const page = join(DIST, 'index.html');
  if (existsSync(page) && statSync(page).mtimeMs >= Math.max(newest(join(ROOT, 'apps')), newest(join(ROOT, 'packages')))) return;
  console.log('建置結果比原始碼舊，先重新建置');
  if (spawnSync('npm', ['run', 'build'], { cwd: ROOT, stdio: 'inherit' }).status) throw new Error('建置失敗');
}
/** 只給這台機器自己看的檔案伺服器。隔離標頭讓 performance.now 準到微秒。 */
export async function serve(port) {
  const s = createServer(async (q, r) => {
    const path = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)), file = join(DIST, path.endsWith('/') ? `${path}index.html` : path);
    try { const d = await readFile(file); r.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cross-origin-opener-policy': 'same-origin', 'cross-origin-embedder-policy': 'require-corp' }); r.end(d); } catch { r.writeHead(404); r.end(); }
  });
  await new Promise((ok, no) => s.once('error', no).listen(port, '127.0.0.1', ok));
  return { url: `http://127.0.0.1:${port}/index.html#test`, close: () => s.close() };
}
export const launch = () => chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });

/** 拼成一張 jpg。cells 為 { images: Buffer[], text }；一格可以放 1 張或 2×2 共 4 張。 */
export async function montage(browser, cells, { cols = 3, width = 400, quality = 0.72, title = '' } = {}) {
  const page = await browser.newPage();
  const data = await page.evaluate(async ({ cells, cols, width, quality, title }) => {
    const H = Math.round((width * 9) / 16), bar = 22, head = title ? 30 : 0, c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = cols * (width + 4) + 4; c.height = head + Math.ceil(cells.length / cols) * (H + bar + 4) + 4;
    g.fillStyle = '#1c1a18'; g.fillRect(0, 0, c.width, c.height); g.textBaseline = 'middle';
    g.fillStyle = '#ffe9c4'; g.font = '16px sans-serif'; if (title) g.fillText(title, 8, head / 2 + 2, c.width - 16);
    for (const [i, q] of cells.entries()) {
      const x = 4 + (i % cols) * (width + 4), y = head + 4 + Math.floor(i / cols) * (H + bar + 4), n = q.images.length > 1 ? 2 : 1;
      for (const [k, src] of q.images.slice(0, n * n).entries()) { const m = new Image(); m.src = `data:image/jpeg;base64,${src}`; await m.decode(); g.drawImage(m, x + (k % n) * (width / n), y + Math.floor(k / n) * (H / n), width / n, H / n); }
      g.fillStyle = '#ffe9c4'; g.font = '13px sans-serif'; g.fillText(q.text, x + 4, y + H + bar / 2, width - 8);
    }
    return c.toDataURL('image/jpeg', quality).split(',')[1];
  }, { cells: cells.map((q) => ({ ...q, images: q.images.map((b) => b.toString('base64')) })), cols, width, quality, title });
  await page.close();
  return Buffer.from(data, 'base64');
}
