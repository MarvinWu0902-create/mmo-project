import { expect, test } from 'vitest';
import { palettes, type Tone } from './index.ts';

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

test('八個區域各有六個有效顏色', () => {
  expect(Object.keys(palettes)).toHaveLength(8);
  for (const p of Object.values(palettes)) {
    expect(Object.keys(p).sort()).toEqual(['accent', 'far', 'main', 'shadow', 'sky', 'support']);
    for (const c of Object.values(p)) expect(c).toMatch(/^#[0-9a-f]{6}$/);
  }
});

test('點綴色和同區其他顏色拉得開', () => {
  for (const [zone, p] of Object.entries(palettes)) {
    const a = rgb(p.accent);
    for (const k of ['sky', 'far', 'main', 'support', 'shadow'] as Tone[]) {
      const d = Math.hypot(...rgb(p[k]).map((v, i) => v - a[i]!));
      expect(d, `${zone} ${k}`).toBeGreaterThan(45);
    }
  }
});
