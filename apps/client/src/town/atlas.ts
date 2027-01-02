/** 手繪地圖：整張看得完，打開時對準自己；可以拖、可以放大。字永遠用讀得到的大小畫，擠不下時重要的先。 */
export interface Label { text: string; x: number; z: number; /** 字的大小（畫面像素）。 */ size: number; /** 越小越先放；0 一定會放。 */ rank: number; /** 底下點一個圓點。 */ dot?: string; r?: number; color?: string; /** 每公尺至少幾像素才出現。 */ min?: number }
export interface Sheet { /** 底圖，以及它左上角的座標與寬度（公尺）。 */ base: HTMLCanvasElement; x0: number; z0: number; w: number; labels: Label[]; me: { x: number; z: number; yaw: number }; /** 字級，1 為原本大小。 */ text: number }

export function atlas(s: Sheet): HTMLElement {
  const box = document.createElement('div'), c = document.createElement('canvas'), x = c.getContext('2d')!, bar = document.createElement('div');
  box.className = 'atlas'; c.className = 'map'; bar.className = 'zoom'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', '地圖');
  const view = { x: s.me.x, z: s.me.z, k: 0 }; let W = 0, H = 0;
  const fit = () => Math.min(W, H) / s.w, clampTo = (v: number, lo: number, half: number) => (half * 2 >= s.w ? lo + s.w / 2 : Math.min(lo + s.w - half * 0.74, Math.max(lo + half * 0.74, v)));
  const zoom = (k: number): void => { view.k = Math.min(fit() * 6, Math.max(fit(), k)); };
  const home = (): void => { view.x = s.me.x; view.z = s.me.z; zoom(fit() * Math.min(2.1, Math.max(1.25, 760 / Math.min(W, H)))); };
  function draw(): void {
    if (!W || !H) return;
    const d = Math.min(3, devicePixelRatio || 1); if (c.width !== Math.round(W * d) || c.height !== Math.round(H * d)) { c.width = Math.round(W * d); c.height = Math.round(H * d); }
    view.x = clampTo(view.x, s.x0, W / 2 / view.k); view.z = clampTo(view.z, s.z0, H / 2 / view.k);
    const k = view.k, X = (a: number) => W / 2 + (a - view.x) * k, Z = (b: number) => H / 2 + (b - view.z) * k;
    x.setTransform(d, 0, 0, d, 0, 0); x.fillStyle = '#b6966a'; x.fillRect(0, 0, W, H); x.imageSmoothingQuality = 'high'; x.drawImage(s.base, X(s.x0), Z(s.z0), s.w * k, s.w * k);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    const boxes: [number, number, number, number][] = [[X(s.me.x) - 11, Z(s.me.z) - 13, X(s.me.x) + 11, Z(s.me.z) + 13]], list = s.labels.filter((q) => k >= (q.min ?? 0)).sort((a, b) => a.rank - b.rank);
    for (const q of list) if (q.dot) { const a = X(q.x), b = Z(q.z), r = q.r ?? 4; if (a < -9 || b < -9 || a > W + 9 || b > H + 9) continue; x.fillStyle = '#fdf4df'; x.beginPath(); x.arc(a, b, r + 1.6, 0, 7); x.fill(); x.fillStyle = q.dot; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }
    for (const q of list) {
      const a = X(q.x), b = Z(q.z), n = q.size * s.text, half = W < 300 ? 4 : 6; if (!q.text || a < 0 || b < 0 || a > W || b > H) continue;
      x.font = `700 ${n}px "Noto Sans TC", "PingFang TC", sans-serif`; const w = x.measureText(q.text).width / 2 + 3, h = n / 2 + 2, gap = q.dot ? (q.r ?? 4) + 3 + h : 0;
      const tries: [number, number][] = q.dot ? [[a, b - gap], [a, b + gap], [a + w + 8, b], [a - w - 8, b]] : [[a, b], [a, b + n + 4], [a, b - n - 4], [a, b + n * 2 + 6], [a, b - n * 2 - 6], [a + w + 16, b], [a - w - 16, b]];
      const put = tries.map(([u, v]): [number, number] => [Math.min(W - w - half, Math.max(w + half, u)), Math.min(H - h - 2, Math.max(h + 2, v))]), ok = put.find(([u, v]) => boxes.every(([m, o, p, r]) => u + w < m || u - w > p || v + h < o || v - h > r)) ?? (q.rank === 0 ? put[0] : undefined);
      if (!ok) continue; boxes.push([ok[0] - w, ok[1] - h, ok[0] + w, ok[1] + h]);
      x.lineWidth = Math.max(3, n / 3.6); x.strokeStyle = '#fdf4df'; x.fillStyle = q.color ?? '#3a2230'; x.strokeText(q.text, ok[0], ok[1]); x.fillText(q.text, ok[0], ok[1]);
    }
    x.save(); x.translate(X(s.me.x), Z(s.me.z)); x.strokeStyle = '#1f7f7970'; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 17, 0, 7); x.stroke(); x.rotate(-s.me.yaw); x.scale(0.56, 0.56); x.fillStyle = '#1f7f79'; x.strokeStyle = '#fff'; x.lineWidth = 6; x.beginPath(); x.moveTo(0, -24); x.lineTo(15, 16); x.lineTo(0, 7); x.lineTo(-15, 16); x.closePath(); x.stroke(); x.fill(); x.restore();
  }
  const step = (f: number): void => { zoom(view.k * f); draw(); };
  for (const [name, say, go] of [['＋', '放大', () => step(1.5)], ['－', '縮小', () => step(1 / 1.5)], ['我', '回到我的位置', () => { home(); draw(); }]] as const) { const b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.setAttribute('aria-label', say); b.onclick = (e) => { e.stopPropagation(); go(); }; bar.append(b); }
  // 一指拖、兩指放大、滾輪縮放
  const on = new Map<number, { x: number; y: number }>(); const span = () => { const [a, b] = [...on.values()]; return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0; };
  c.addEventListener('pointerdown', (e) => { on.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { c.setPointerCapture(e.pointerId); } catch { /* 合成的事件沒有可以抓住的手指 */ } });
  c.addEventListener('pointermove', (e) => { const p = on.get(e.pointerId); if (!p) return; const was = span(), n = on.size; view.x -= (e.clientX - p.x) / view.k / n; view.z -= (e.clientY - p.y) / view.k / n; p.x = e.clientX; p.y = e.clientY; const is = span(); if (was > 8 && is > 8) zoom((view.k * is) / was); draw(); });
  for (const t of ['pointerup', 'pointercancel'] as const) c.addEventListener(t, (e) => on.delete(e.pointerId));
  c.addEventListener('wheel', (e) => { e.preventDefault(); step(e.deltaY < 0 ? 1.18 : 1 / 1.18); }, { passive: false });
  let first = true;
  new ResizeObserver(() => { const r = box.getBoundingClientRect(); if (!r.width || !r.height) return; const at = W ? view.k / fit() : 0; W = r.width; H = r.height; if (first) { first = false; home(); } else zoom(fit() * at); draw(); }).observe(box);
  box.append(c, bar); return box;
}

/** 還沒走過的紙：摺痕、淡淡的點格、毛邊。一看就知道是空白，不是壞掉。 */
export function paper(x: CanvasRenderingContext2D, n: number): void {
  x.fillStyle = '#eadbb4'; x.fillRect(0, 0, n, n);
  x.fillStyle = '#b79a6a'; x.globalAlpha = 0.5; for (let i = 20; i < n; i += 40) for (let j = 20; j < n; j += 40) { x.beginPath(); x.arc(i, j, 1.5, 0, 7); x.fill(); }
  for (const k of [1 / 3, 2 / 3]) for (const turn of [false, true]) { const at = n * k, g = turn ? x.createLinearGradient(0, at - 16, 0, at + 16) : x.createLinearGradient(at - 16, 0, at + 16, 0); g.addColorStop(0, '#a8875600'); g.addColorStop(0.48, '#8d6a3c60'); g.addColorStop(0.52, '#fff8e0a0'); g.addColorStop(1, '#fff8e000'); x.globalAlpha = 0.8; x.fillStyle = g; if (turn) x.fillRect(0, at - 16, n, 32); else x.fillRect(at - 16, 0, 32, n); }
  const e = x.createRadialGradient(n / 2, n / 2, n * 0.42, n / 2, n / 2, n * 0.74); e.addColorStop(0, '#8d6a3c00'); e.addColorStop(1, '#8d6a3c80'); x.globalAlpha = 1; x.fillStyle = e; x.fillRect(0, 0, n, n);
}
