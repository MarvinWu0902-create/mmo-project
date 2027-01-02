import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { BASE, JOB_NAMES, NAMES, PACKS } from '@hengmu/content';
import { buildCity, LANDS, populate, STREETS, zoneAt, type Template, type TownMap } from '@hengmu/core';

const json = (n: string) => JSON.parse(readFileSync(new URL(`../apps/client/public/assets/${n}.json`, import.meta.url), 'utf8')) as unknown;
test('給寫手查的編號表跟真的蓋出來的城一致；更新用 npx vitest run tests/daily-ids.test.ts -u', async () => {
  const city = buildCity(json('street') as TownMap, json('city') as Record<string, Template>), people = populate(city, 495), places = BASE.places!, zones = new Set<string>();
  for (let x = -12; x < 217; x += 4) for (let z = -107; z < 122; z += 4) zones.add(zoneAt(x, z).name);
  for (const r of city.rooms) { const p = places.find((q) => q.id === r.id)!; expect(p?.name, r.id).toBe(r.name); expect(Math.hypot(p.x - r.turn[0], p.z - r.turn[1]), r.name).toBeLessThan(1.5); }
  expect(places.filter((p) => p.shop || p.kind === 'house').length).toBe(city.rooms.length + 1);
  for (const l of city.landmarks) { const p = places.find((q) => q.id === `town.${l.id}`)!; expect(p?.name, l.id).toBe(l.name); expect(Math.hypot(p.x - l.x, p.z - l.z), l.name).toBeLessThan(2); }
  for (const c of city.outland.camps) { const p = places.find((q) => q.name === c.name)!; expect(Math.hypot(p.x - c.x, p.z - c.z), c.name).toBeLessThan(p.r); }
  expect(places.filter((p) => p.id.startsWith('lane.')).map((p) => p.name)).toEqual(STREETS.map((s) => s.name)); expect(places.some((p) => p.id.includes('undefined'))).toBe(false);
  for (const p of BASE.people!) { const c = people.find((q) => q.id === p.body); if (c) expect([c.name, c.job], p.id).toEqual([p.name, p.job]); }
  // 寫手寫的人，名字與工作要跟身體對得起來；一個身體只能有一份
  const taken = new Map<string, string>(); for (const [file, pack] of Object.entries(PACKS)) for (const p of [...(pack.people ?? []), ...(pack.fellows ?? [])]) { if (!p.body) continue; const c = people.find((q) => q.id === p.body); expect(taken.get(p.body), `${file} 的 ${p.id} 跟別人用了同一個身體 ${p.body}`).toBeUndefined(); taken.set(p.body, p.id); if (!c) { expect(Object.keys(NAMES), `${file} 的 ${p.id}：沒有 ${p.body} 這個人`).toContain(p.body); continue; } expect(p.name, `${file} 的 ${p.id}：${p.body} 叫 ${c.name}`).toBe(c.name); expect('job' in p ? p.job : 'climber', `${file} 的 ${p.id} 的工作`).toBe(c.job); }
  const tip = { town: '街道、廣場、地標', house: '走得進去的家', shop: '店', gate: '城門', camp: '營地', wild: '野外', deep: '地穴與獨立區' };
  const text = ['# 可以引用的編號（自動產生，不要手改）', '', '更新：`npx vitest run tests/daily-ids.test.ts -u`。座標 -z 為北。', '', '## 區名與地的代號（小角落的 zone 用）', `- 城裡：${[...zones].join('、')}`, `- 城外：${Object.entries(LANDS).map(([k, l]) => `\`${k}\`${l}`).join('、')}`, '',
    ...Object.entries(tip).flatMap(([k, name]) => [`## 地方：${name}`, ...places.filter((p) => p.kind === k).map((p) => `- \`place:${p.id}\` ${p.name}${p.shop ? `（${p.shop}）` : ''}　${p.x}, ${p.z}`), '']),
    '## 舊物品', ...BASE.things!.map((t) => `- \`thing:${t.id}\` ${t.name}　${t.price}　${t.sold ? `賣：${t.sold.join()}` : `收：${t.buys?.join()}`}`), '', '## 敵人與劍技', ...BASE.foes!.map((f) => `- \`foe:${f.id}\` ${f.name}`), ...BASE.arts!.map((a) => `- \`art:${a.id}\` ${a.name}`), '',
    '## 街角的五位', ...BASE.people!.filter((p) => !/^n\d/.test(p.id)).map((p) => `- \`person:${p.id}\` ${p.name}`), '', '## 全城居民（編號、名字、工作、個性、住哪一區、在哪工作；有稱呼或看店的寫在後面）', '`person:n37` 就指得到，不必先寫成有名有姓的人。', '',
    ...people.map((p) => `- \`${p.id}\` ${p.name} ${JOB_NAMES[p.job]} ${p.trait} ${p.district} ${p.usual.work}${p.calling ? ` 〔${p.calling}〕` : ''}${p.keeper ? ` 〔看店 ${p.keeper}〕` : ''}`), ''].join('\n');
  await expect(text).toMatchFileSnapshot('../packages/content/src/packs/IDS.md');
}, 90000);
