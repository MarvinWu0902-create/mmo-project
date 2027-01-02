import { arrange, daily, Ground, mail, ready, sprout, townSlots, wildSlots, type City, type Laid, type Sheet, type Sprout, type V3 } from '@hengmu/core';
import * as THREE from 'three';
import { many } from '../look.ts';
import { Rng } from '@hengmu/core';
import { Mason } from './masonry.ts';
import { GROWN, growth, MODELS, PAPERS } from './nookmodels.ts';
import type { Moment, Part } from './parts.ts';
import type { Purse } from './purse.ts';
import { WHY } from '../daily/port.ts';

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = v(0, 1, 0);
/** 多遠看得到模型、浮出墨線、出現動詞。 */
export const SEEN = { model: 48, ink: 7, hand: 3 };
/** 同一批最多畫幾件。 */
const CAP = 150;
/** 掛在牆上的，原點離地多高。 */
const HANG = 1.15;
export interface Reach { id: string; pos: THREE.Vector3; label: string; range: number; go(): void }
type Any = Laid | Sprout | Sheet;
interface Kit { toon: THREE.BufferGeometry | null; glow: THREE.BufferGeometry | null; ink: THREE.BufferGeometry | null; high: number }

/** 把同一個位置的面法線平均，線條描在轉角才不會裂開。 */
function soften(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const p = g.getAttribute('position'), n = g.getAttribute('normal'), sum = new Map<string, [number, number, number]>(), key = (i: number): string => `${Math.round(p.getX(i) * 400)},${Math.round(p.getY(i) * 400)},${Math.round(p.getZ(i) * 400)}`;
  for (let i = 0; i < p.count; i++) { const k = key(i), s = sum.get(k) ?? sum.set(k, [0, 0, 0]).get(k)!; s[0] += n.getX(i); s[1] += n.getY(i); s[2] += n.getZ(i); }
  const out = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const s = sum.get(key(i))!, l = Math.hypot(...s) || 1; out.set([s[0] / l, s[1] / l, s[2] / l], i * 3); }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', p); q.setAttribute('normal', new THREE.BufferAttribute(out, 3)); q.setIndex(g.index); return q;
}
/** 一小段墨線：沿著輪廓畫一截，兩頭收細。走近時慢慢變長。 */
function brush(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { uFrom: { value: 0 }, uLen: { value: 0 }, uWide: { value: 0.02 }, uMid: { value: 0.2 }, uInk: { value: new THREE.Color('#2a1620') } },
    vertexShader: `uniform float uFrom, uLen, uWide, uMid; varying vec2 vOff;
      void main() { vec4 c = modelViewMatrix * vec4(0.0, uMid, 0.0, 1.0), p = modelViewMatrix * vec4(position, 1.0); vOff = p.xy - c.xy; float t = fract(atan(vOff.y, vOff.x) / 6.28318 - uFrom) / max(uLen, 0.001);
        p.xyz += normalize(normalMatrix * normal) * uWide * smoothstep(0.0, 0.3, t) * (1.0 - smoothstep(0.55, 1.0, t)); gl_Position = projectionMatrix * p; }`,
    fragmentShader: 'uniform float uFrom, uLen; uniform vec3 uInk; varying vec2 vOff; void main() { if (fract(atan(vOff.y, vOff.x) / 6.28318 - uFrom) > uLen) discard; gl_FragColor = vec4(uInk, 1.0);\n#include <colorspace_fragment>\n}' });
}

/** 街上與野外的小東西：模型、墨線、動詞。位置由規則決定，這裡只負責畫與伸手。 */
export class NookView implements Part {
  laid: Laid[] = []; grown: Sprout[] = []; sheets: Sheet[] = []; private book!: daily.Book;
  private readonly kits = new Map<string, Kit>(); private readonly ids = new Map<string, [number, number]>(); private readonly toon: THREE.BatchedMesh; private readonly line: THREE.BatchedMesh; private readonly glow: THREE.BatchedMesh;
  private readonly strokes: { m: THREE.Mesh; of: string; k: number }[] = []; private readonly soft = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
  private near: { q: Any; d: number }[] = []; private t = 0; private readonly cut = new Map<string, number>(); private readonly turn = new Map<string, number>(); private day = 0;
  /** 另外要描墨線的東西：布告欄、杯子、琴。 */
  things: () => THREE.Object3D[] = () => [];
  constructor(private readonly root: THREE.Object3D, private readonly city: City, private readonly purse: Purse, private readonly say: { lines(text: readonly string[]): void; page(title: string, text: string[]): void; tap(at: THREE.Vector3, low: boolean, run: () => void): void; no(text: string): void }, private readonly low: boolean) {
    const names: [string, (m: Mason) => void][] = [...Object.entries(MODELS), ...Object.entries(GROWN).map(([k, f]): [string, (m: Mason) => void] => [`grow:${k}`, f]), ...Object.entries(PAPERS).map(([k, f]): [string, (m: Mason) => void] => [`page:${k}`, f])];
    names.forEach(([k, make], i) => { const m = new Mason(new Rng(300 + i * 17), true); make(m); const toon = m.geometry('toon'), glow = m.geometry('glow'); toon?.computeBoundingBox(); this.kits.set(k, { toon, glow, ink: toon && soften(toon), high: toon ? (toon.boundingBox!.min.y + toon.boundingBox!.max.y) / 2 : 0.2 }); });
    const batch = (pick: (k: Kit) => THREE.BufferGeometry | null, mat: THREE.Material, at: 0 | 1): THREE.BatchedMesh => {
      const l = [...this.kits].flatMap(([k, q]) => (pick(q) ? [[k, pick(q)!] as const] : [])), b = new THREE.BatchedMesh(CAP, l.reduce((a, [, g]) => a + g.getAttribute('position').count, 0), l.reduce((a, [, g]) => a + g.index!.count, 0), mat); b.frustumCulled = false; b.perObjectFrustumCulled = true; b.sortObjects = false;
      for (const [k, g] of l) { const id = b.addGeometry(g), o = this.ids.get(k) ?? [-1, -1]; o[at] = id; this.ids.set(k, o as [number, number]); } for (let n = 0; n < CAP; n++) b.setVisibleAt(b.addInstance(0), false); this.root.add(b); return b;
    };
    this.toon = batch((k) => k.toon, many.toon, 0); this.line = batch((k) => k.toon, many.line, 0); this.glow = batch((k) => k.glow, many.glow, 1); this.toon.receiveShadow = true; this.toon.castShadow = !low; this.line.visible = !low;
    for (let i = 0; i < (low ? 2 : 5); i++) { const m = new THREE.Mesh(new THREE.BufferGeometry(), brush()); m.visible = false; m.frustumCulled = false; this.root.add(m); this.strokes.push({ m, of: '', k: 0 }); }
  }
  get triangles(): number { return [...this.kits.values()].reduce((a, k) => a + (k.toon?.index?.count ?? 0) / 3, 0); }
  /** 擺上去。資料從內容來；開發時可以直接給別的。 */
  lay(book: daily.Book, nooks: readonly daily.Nook[] = book.all('nook')): void {
    this.book = nooks === book.all('nook') ? book : { ...book, get: ((r: string) => nooks.find((n) => `nook:${n.id}` === r) ?? book.get(r as never)) as daily.Book['get'] };
    const ground = new Ground(this.city.map), town = townSlots(this.city, ground), wild = wildSlots(this.city.outland.camps); const spot = (r: daily.Ref) => book.spot(r); this.laid = arrange(this.city, nooks, { ground, town, wild, near: (n) => n.links.flatMap((r) => { const p = r.startsWith('place:') ? spot(r) : null; return p && p.at[0] < 1200 ? [{ x: p.at[0], z: p.at[1] }] : []; }) }); this.grown = sprout(this.city, book.all('thing'), [...town, ...wild], this.laid); this.sheets = mail(this.city, book.all('letter').filter((l) => !l.at.startsWith('nook:')), spot, [...town, ...wild], ground, this.laid); this.t = 0;
  }
  /** 帳房問「它在哪裡」：同一種有好幾個時，回離你最近的。 */
  where(key: string, from: V3): V3 | null {
    if (key.startsWith('thing:')) { const g = this.grown.find((q) => q.key === key); return g ? [g.x, g.y, g.z] : null; }
    if (key.startsWith('letter:')) { const g = this.sheets.find((q) => q.key === key), l = g ? undefined : this.book.get(key as `letter:${string}`); return g ? [g.wall && g.hung ? g.wall[0] : g.x, g.y + (g.hung ? HANG : 0.1), g.wall && g.hung ? g.wall[1] : g.z] : l?.at.startsWith('nook:') ? this.where(l.at, from) : null; }
    let best: Laid | null = null, d = 1e9; for (const q of this.laid) if (`nook:${q.id}` === key) { const e = Math.hypot(q.x - from[0], q.z - from[2]); if (e < d) { d = e; best = q; } } return best ? [best.x, best.y, best.z] : null;
  }
  private nook(id: string): daily.Nook | undefined { return this.book.get(`nook:${id}`); }
  /** 被餘波改過的樣子。 */
  private face(q: Laid): { set: daily.SetId; verbs: daily.NookVerb[] } { const n = this.nook(q.id)!, s = n.states?.[this.purse.port.view().nooks[`nook:${q.id}`] ?? '']; return { set: s?.set ?? n.set, verbs: s?.verbs ?? n.verbs }; }
  private matrix(q: Any, out: THREE.Matrix4): THREE.Matrix4 { const hung = 'hung' in q && q.hung, w = hung ? q.wall! : null; return out.compose(v(w ? w[0] : q.x, q.y + (hung ? HANG : 0), w ? w[1] : q.z), new THREE.Quaternion().setFromAxisAngle(UP, q.yaw), 's' in q ? v(q.s, q.s, q.s) : v(1, 1, 1)); }
  private look(q: Any): string { if ('sort' in q) return `page:${q.sort}`; if ('set' in q) return this.face(q).set; const e = this.book.get(q.ref); return `grow:${growth(e?.icon ?? 'sprig')}`; }

  update(dt: number, s: Moment): void {
    if (s.town.day !== this.day) { this.day = s.town.day; this.cut.clear(); this.turn.clear(); }
    this.t -= dt; if (this.t <= 0) { this.t = 0.3; this.show(s.eye); }
    // 墨線：最近的幾件各描一截，慢慢長出來；離開就縮回去
    const want: { key: string; geo: THREE.BufferGeometry; m: THREE.Matrix4; d: number; high: number; a: number }[] = [];
    for (const { q } of this.near) { const d = Math.hypot(q.x - s.eye.x, q.z - s.eye.z); if (d > SEEN.ink || Math.abs(q.y - s.at.y) > 2.4 || this.cut.has(q.key)) continue; const k = this.kits.get(this.look(q))!; if (k.ink) want.push({ key: q.key, geo: k.ink, m: this.matrix(q, new THREE.Matrix4()), d, high: k.high, a: q.tint }); }
    if (!this.low) for (const o of this.things()) { const d = Math.hypot(o.position.x - s.eye.x, o.position.z - s.eye.z); if (d > SEEN.ink * 0.7 || !o.visible || Math.abs(o.position.y - s.eye.y) > 2) continue; let g: THREE.BufferGeometry | null = null; o.traverse((q) => { const m = q as THREE.Mesh; if (!g && m.isMesh && m.geometry.index) g = m.geometry; }); if (!g) continue; let f = this.soft.get(g); if (!f) { f = soften(g); this.soft.set(g, f); } o.updateMatrixWorld(); want.push({ key: o.uuid, geo: f, m: o.matrixWorld, d, high: 0.1, a: 0.3 }); }
    want.sort((a, b) => a.d - b.d); want.length = Math.min(want.length, this.strokes.length);
    for (const z of this.strokes) if (z.of && !want.some((w) => w.key === z.of)) { z.k -= dt * 4; if (z.k <= 0) { z.k = 0; z.of = ''; z.m.visible = false; } }
    for (const w of want) {
      const z = this.strokes.find((o) => o.of === w.key) ?? this.strokes.find((o) => !o.of); if (!z) continue; if (z.of !== w.key) { z.of = w.key; z.k = 0; z.m.geometry = w.geo; z.m.matrixAutoUpdate = false; } z.m.matrix.copy(w.m); z.m.visible = true; z.k = Math.min(1, z.k + dt * 2.2);
      const u = (z.m.material as THREE.ShaderMaterial).uniforms, close = 1 - Math.max(0, (w.d - 1.5) / (SEEN.ink - 1.5)); u.uLen!.value = z.k * (0.14 + 0.24 * close); u.uFrom!.value = 0.08 + w.a * 0.3; u.uWide!.value = w.d * 0.0052 + 0.004; u.uMid!.value = w.high;
    }
  }
  private show(eye: THREE.Vector3): void {
    const far = this.low ? 28 : SEEN.model, list: { q: Any; d: number }[] = []; for (const q of this.sheets) { const d = Math.hypot(q.x - eye.x, q.z - eye.z); if (d < far * 0.7) list.push({ q, d }); } for (const q of this.laid) { const d = Math.hypot(q.x - eye.x, q.z - eye.z); if (d < far * (q.wild ? 1.25 : 1)) list.push({ q, d }); } for (const q of this.grown) { const d = Math.hypot(q.x - eye.x, q.z - eye.z); if (d < far && !this.cut.has(q.key)) list.push({ q, d }); }
    list.sort((a, b) => a.d - b.d); list.length = Math.min(list.length, CAP); this.near = list; const m = new THREE.Matrix4(), c = new THREE.Color(); let g = 0;
    list.forEach(({ q }, n) => { const k = this.look(q), [a, b] = this.ids.get(k)!; this.matrix(q, m); for (const o of [this.toon, this.line]) { o.setGeometryIdAt(n, a); o.setMatrixAt(n, m); o.setVisibleAt(n, true); } const h = q.tint; c.setRGB(0.9 + 0.16 * h, 0.9 + 0.14 * ((h * 7.3) % 1), 0.86 + 0.18 * ((h * 3.7) % 1)); this.toon.setColorAt(n, c); if (b >= 0) { this.glow.setGeometryIdAt(g, b); this.glow.setMatrixAt(g, m); this.glow.setVisibleAt(g++, true); } });
    for (let n = list.length; n < CAP; n++) { this.toon.setVisibleAt(n, false); this.line.setVisibleAt(n, false); } for (let n = g; n < CAP; n++) this.glow.setVisibleAt(n, false); this.toon.visible = list.length > 0; this.line.visible = list.length > 0 && !this.low; this.glow.visible = g > 0;
  }
  /** 眼前伸手就到的。一件有兩三個動詞時，做完一個換下一個。 */
  reach(at: THREE.Vector3): Reach[] {
    const out: Reach[] = [], clock = { day: this.day, hour: 0, weather: 'clear' as const };
    for (const { q } of this.near) {
      if ('sort' in q) continue; if (Math.hypot(q.x - at.x, q.z - at.z) > SEEN.hand + 0.3 || Math.abs(q.y - at.y) > 2.2 || this.cut.has(q.key)) continue; const pos = v('hung' in q && q.hung ? q.wall![0] : q.x, q.y + ('hung' in q && q.hung ? HANG + 0.1 : 0.3), 'hung' in q && q.hung ? q.wall![1] : q.z);
      if ('set' in q) { const n = this.nook(q.id)!, { verbs } = this.face(q), ref = `nook:${q.id}` as const, i = (this.turn.get(ref) ?? 0) % verbs.length; if (n.when && !ready(n.when, { ...clock, hour: this.hour(), weather: this.sky() })) continue; out.push({ id: q.key, pos, range: SEEN.hand + 0.9, label: verbs[i]!.label, go: () => this.act(ref, i, verbs, pos, q.hung) }); }
      else { const e = this.book.get(q.ref); if (e) out.push({ id: q.key, pos, range: SEEN.hand + 0.6, label: `${e.grow?.by === 'net' ? '撈' : e.grow?.by === 'knife' ? '割' : '採'}${e.name}`, go: () => this.say.tap(pos, true, () => { const r = this.purse.port.now({ k: 'pick', ref: q.ref, to: q.key }); if (!r.ok) { this.say.no(WHY[r.why]); if (r.why === 'today') this.lose(q.key); return; } this.lose(q.key); const got = r.facts.flatMap((f) => (f.k === 'moves' ? f.moves : []))[0]; if (got) { const it = this.book.get(got.thing as `thing:${string}`); this.say.lines([`${it?.name ?? e.name}${got.n > 1 ? `，${got.n} 份` : ''}。${it?.say ?? ''}`]); } }) }); }
    }
    return out;
  }
  hour: () => number = () => 12; sky: () => 'clear' | 'rain' | 'fog' | 'wind' = () => 'clear';
  private lose(key: string): void { this.cut.set(key, this.day); this.t = 0; }
  private act(ref: `nook:${string}`, i: number, verbs: daily.NookVerb[], pos: THREE.Vector3, hung: boolean): void {
    this.say.tap(pos, !hung, () => {
      const n = verbs[i]!, real = this.purse.port.book.has(ref), r = real ? this.purse.port.now({ k: 'pick', ref, pick: String(i) }) : null; this.turn.set(ref, i + 1);
      if (r && !r.ok) { if (r.why === 'today') this.say.lines([n.say[0]!]); else this.say.no(WHY[r.why]); return; }
      this.say.lines(n.say); const l = n.tells?.startsWith('letter:') ? this.book.get(n.tells as `letter:${string}`) : undefined; if (l) setTimeout(() => this.say.page(l.title, l.text), 900 + n.say.length * 600);
    });
  }
}
