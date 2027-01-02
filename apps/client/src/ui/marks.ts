/** 畫在手繪地圖上的：自己蓋的章、委託人畫的圈。圈只說「在這附近」，不標出確切的地方。atlas.ts 畫完底圖之後呼叫 drawMarks。 */
export const marks = { circles: [] as { x: number; z: number; r: number; name: string }[], stamps: [] as { x: number; z: number }[], /** 地圖真的會畫這些了。 */ ready: false };
export function drawMarks(x: CanvasRenderingContext2D, X: (a: number) => number, Z: (b: number) => number, k: number): void {
  marks.ready = true; x.save(); x.lineCap = 'round';
  for (const c of marks.circles) { const r = Math.max(13, c.r * k); x.strokeStyle = '#c23a28'; x.lineWidth = 2.6; for (const [d, a] of [[0, 0.3], [1.7, 0.9]] as const) { x.beginPath(); for (let i = 0; i <= 40; i++) { const t = a + (i / 40) * Math.PI * 2.04, q = r + d + Math.sin(t * 3 + c.x) * r * 0.05; x.lineTo(X(c.x) + Math.cos(t) * q, Z(c.z) + Math.sin(t) * q); } x.stroke(); } }
  for (const s of marks.stamps) { const a = X(s.x), b = Z(s.z); x.strokeStyle = '#c23a28'; x.lineWidth = 1.8; for (const r of [10, 6.6, 3.2]) { x.beginPath(); x.arc(a, b, r, 0.25, 6.1); x.stroke(); } }
  x.restore();
}
