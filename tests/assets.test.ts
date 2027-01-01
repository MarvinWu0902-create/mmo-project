import { readFileSync, readdirSync } from 'node:fs';
import { expect, test } from 'vitest';

const dir = new URL('../apps/client/public/assets/', import.meta.url);
interface Gltf { meshes: { primitives: { indices: number; attributes: Record<string, number> }[] }[]; accessors: { count: number; min?: number[]; max?: number[] }[]; nodes: { name: string }[]; animations?: { name: string }[] }

function read(name: string): Gltf {
  const b = readFileSync(new URL(name, dir));
  expect(b.toString('latin1', 0, 4), `${name} 不是 GLB，檔案可能損壞`).toBe('glTF');
  return JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12))) as Gltf;
}
const tris = (g: Gltf) => g.meshes.flatMap((m) => m.primitives).reduce((n, p) => n + g.accessors[p.indices]!.count / 3, 0);
const size = (g: Gltf) => {
  const a = g.meshes.flatMap((m) => m.primitives).map((p) => g.accessors[p.attributes.POSITION!]!);
  return [0, 1, 2].map((i) => Math.max(...a.map((x) => x.max![i]!)) - Math.min(...a.map((x) => x.min![i]!)));
};
const people = (JSON.parse(readFileSync(new URL('people.json', dir), 'utf8')) as { people: { id: string; hair: string }[]; hair: string[] });

test('面數不超過美術規範', () => {
  const limit: Record<string, number[]> = { sword: [6000, 2000, 400], tavern: [75000, 22000, 4500], wolf: [10000, 4000, 1100] };
  for (const [n, cap] of Object.entries(limit)) cap.forEach((c, i) => expect(tris(read(`${n}${i ? `-lod${i}` : ''}.glb`)), `${n} 第 ${i} 級`).toBeLessThanOrEqual(c));
  for (const p of people.people) expect(tris(read(`person-${p.id}.glb`)) + tris(read(`hair-${people.hair.indexOf(p.hair)}.glb`)), p.id).toBeLessThanOrEqual(22500);
});

test('尺寸符合設定', () => {
  expect(size(read('sword.glb'))[1]).toBeCloseTo(0.95, 1);
  const h = size(read('person-heling.glb'))[1]!;
  expect(h).toBeGreaterThan(1.55);
  expect(h).toBeLessThan(1.75);
});

test('十名角色共用關節與動作，可以互換髮型', () => {
  expect(people.people).toHaveLength(10);
  expect(people.hair).toHaveLength(12);
  const all = people.people.map((p) => read(`person-${p.id}.glb`));
  const joints = (g: Gltf) => g.nodes.slice(0, -1).map((n) => n.name);
  for (const g of all) {
    expect(joints(g)).toEqual(joints(all[0]!));
    expect(g.animations!.map((a) => a.name)).toEqual(['待機', '招呼', '說話', '行走']);
  }
  expect(read('wolf.glb').animations!.map((a) => a.name)).toEqual(expect.arrayContaining(['待機', '警戒', '行走', '撲擊', '奔跑', '橫移', '撲擊預備', '騰空', '落地', '咬擊', '受擊', '破綻', '倒下']));
});

test('單一檔案不超過 2.5 MB，整條街與整組民宅的場景檔不超過 4.2 MB', () => {
  for (const f of readdirSync(dir)) expect(readFileSync(new URL(f, dir)).length, f).toBeLessThan(/^(street|yard|city-houses)\.glb$/.test(f) ? 4.2e6 : 2.5e6);
});

test('街角的面數預算', () => {
  const sum = (q: string) => ['inn', 'inn-in', 'street', 'yard'].reduce((n, f) => n + tris(read(`${f}${q}.glb`)), 0);
  expect(sum('')).toBeLessThan(260000);
  expect(sum('-lod1')).toBeLessThan(130000);
});
