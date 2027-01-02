import { BRIDGES, canal, GATES, HILL, land, PARK, SQUARE, STREETS, zoneAt, type City } from '@hengmu/core';
import type { Label } from './atlas.ts';

/** 手繪的城：底色、街道、運河與每一棟房子的真實形狀。字另外給，才能在任何大小的畫面上都讀得到。 */
export function cityMap(city: City, o: { hour: number; /** 幫過忙的場景。 */ helped: ReadonlySet<string>; /** 手上的包裹要送去哪。 */ target: [number, number] | null; item: string }): { base: HTMLCanvasElement; x0: number; z0: number; w: number; labels: Label[] } {
  const c = document.createElement('canvas'), s = 4, W = 234, off = [15, 110] as const;
  c.width = W * s; c.height = W * s;
  const x = c.getContext('2d')!, X = (a: number) => (a + off[0]) * s, Z = (b: number) => (b + off[1]) * s, rect = (a: number, b: number, d: number, e: number, col: string) => { x.fillStyle = col; x.fillRect(X(a), Z(d), (b - a) * s, (e - d) * s); };
  rect(-15, 219, -110, 124, '#8d7a62'); rect(-13, 217, -108, 122, '#d9c394');
  // 分區底色、街道、運河與每一棟房子的真實形狀
  const tone = { gate: '#e2cfa4', craft: '#c9b29a', river: '#c9cdb4', lamp: '#eadfd0', wheat: '#d6cc8c', root: '#b4b98a', tower: '#d2bda4' };
  for (let a = -13; a < 217; a += 2) for (let b = -108; b < 122; b += 2) { const q = zoneAt(a + 1, b + 1).style, hill = land(a, b) - land(a + 2, b + 2); x.fillStyle = tone[q]; x.globalAlpha = 1; x.fillRect(X(a), Z(b), 2 * s + 1, 2 * s + 1); if (Math.abs(hill) > 0.16) { x.globalAlpha = Math.min(0.35, Math.abs(hill) * 0.28); x.fillStyle = hill > 0 ? '#5a3f38' : '#fff6e0'; x.fillRect(X(a), Z(b), 2 * s + 1, 2 * s + 1); } }
  x.globalAlpha = 1; x.lineCap = x.lineJoin = 'round';
  const trace = (line: readonly (readonly [number, number])[], w: number, col: string) => { x.strokeStyle = col; x.lineWidth = w * s; x.beginPath(); line.forEach(([a, b], i) => (i ? x.lineTo(X(a), Z(b)) : x.moveTo(X(a), Z(b)))); x.stroke(); }, disc = (a: number, b: number, r: number, col: string) => { x.fillStyle = col; x.beginPath(); x.arc(X(a), Z(b), r * s, 0, 7); x.fill(); };
  trace(Array.from({ length: 117 }, (_, i) => [canal(i * 2 - 109), i * 2 - 109] as const), 7.2, '#6fa9a6');
  for (const q of STREETS) trace(q.line, q.w + 1, '#a8906c'); for (const q of STREETS) trace(q.line, q.w, '#f2e5c0');
  for (const b of BRIDGES) trace([[canal(b) - 7, b], [canal(b) + 7, b]], 4, '#f2e5c0');
  disc(SQUARE.x, SQUARE.z, SQUARE.r, '#f6ebcb'); disc(HILL.x, HILL.z, 13, '#f6ebcb'); disc(PARK.x, PARK.z, PARK.r, '#a9b86c'); rect(-9, 12, 4.5, 16, '#efe0b8');
  for (const h of city.homes) { const shop = h.room && city.rooms.find((r) => r.id === h.room)!.kind !== 'home', g = h.spec.wing, mw = h.spec.w - (g?.w ?? 0); x.save(); x.translate(X(h.x), Z(h.z)); x.rotate((-h.yaw * Math.PI) / 180); x.fillStyle = shop ? '#c9572c' : { gate: '#a86a4a', craft: '#6a5a58', river: '#5f7f88', lamp: '#6f8fa8', wheat: '#b08f48', root: '#6f7a4c', tower: '#8f6a68' }[h.spec.style]; x.fillRect(((g ? (-g.s * g.w) / 2 : 0) - mw / 2) * s, (-h.spec.d / 2) * s, mw * s, h.spec.d * s); if (g) x.fillRect(((g.s * mw) / 2 - g.w / 2) * s, (-h.spec.d / 2) * s, g.w * s, g.d * s); x.restore(); }
  rect(-5, 5, -3.7, 3.7, '#2f7f7a');
  // 字另外畫，才能在任何大小的畫面上都讀得到；城門最先放
  const q = o.target, labels: Label[] = GATES.map((g) => ({ text: g.name, x: g.x - g.out[0] * 3, z: g.z - g.out[1] * 3, size: 13.5, rank: 0, dot: '#5a4438' }));
  if (q) labels.push({ text: `送${o.item}`, x: q[0], z: q[1], size: 13, rank: 0, dot: '#d6452f', r: 6, color: '#a82c1c' });
  for (const [text, a, b] of [['根心廣場', 77, 31], ['燈堂坡', 165, -30], ['根鬚園', 165, 73], ['鐵砧區', 50, -14], ['舊根里', 46, -76], ['麥香區', 30, 62], ['河岸區', 103, 52], ['東牆邊', 196, -20], ['染坊里', 140, 88]] as const) labels.push({ text, x: a, z: b, size: 14.5, rank: 1, color: '#6a4434' });
  for (const k of city.landmarks) labels.push({ text: k.name, x: k.x, z: k.z, size: 12, rank: 2, dot: '#7a3a5a' });
  for (const [text, a, b] of [['長街', 40, 13], ['百階', 152, 9], ['炭火路', 172, -76]] as const) labels.push({ text, x: a, z: b, size: 12, rank: 3, color: '#7a6448' });
  for (const k of city.scenes) if (o.hour >= k.from && o.hour < k.to) labels.push({ text: '', x: k.x, z: k.z, size: 1, rank: 9, dot: o.helped.has(k.id) ? '#8a9a5a' : '#e08a2e', r: 3 });
  for (const r of city.rooms) if (r.kind !== 'home') labels.push({ text: r.name, x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2, size: 11.5, rank: 4, color: '#a83c1c', min: 2.1 });
  return { base: c, x0: -off[0], z0: -off[1], w: W, labels };
}
