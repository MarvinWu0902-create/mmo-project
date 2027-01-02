import type { Citizen, daily, FellowKit, Role } from '@hengmu/core';
import * as THREE from 'three';
import { shape } from './gear.ts';
import { mix, type Mason, type V } from './masonry.ts';

/** 六支小隊各自的記號：一條領巾的顏色，和縫在背包上的圖樣。獨行的人沒有隊，只有自己的顏色。 */
export const MARKS = ['#c8452f', '#2f7f86', '#d89a2c', '#5f8a3f', '#7a5aa0', '#e0e0d0'] as const;
export const markOf = (c: Citizen): string => (c.fellow?.team != null ? MARKS[c.fellow.team]! : `#${new THREE.Color().setHSL(c.hue, 0.35, 0.5).getHexString()}`);
const IRON = '#c9ccd2', WOOD = '#8a6142', DARK = '#4a3428';
/** 圖樣：繩結、火、葉、水波、羽毛、眼睛。畫在 ±0.05 的小布塊上，朝 -z。 */
export function emblem(m: Mason, team: number, ink: string): void {
  const s = (x0: number, y0: number, x1: number, y1: number, w = 0.011): void => m.at(0, 0, 0, () => m.strip(x0, y0, x1, y1, w, 0.004, ink), Math.PI);
  if (team === 0) { s(-0.03, -0.025, 0.03, 0.025); s(-0.03, 0.025, 0.03, -0.025); s(-0.04, 0, 0.04, 0); } else if (team === 1) { s(-0.025, -0.03, 0, 0.04); s(0.025, -0.03, 0, 0.04); s(-0.01, -0.03, 0.008, 0.005); } else if (team === 2) { s(0, -0.04, 0, 0.04); s(0, -0.01, 0.028, 0.02); s(0, -0.01, -0.028, 0.02); } else if (team === 3) for (const y of [-0.02, 0.005, 0.03]) { s(-0.035, y, 0, y + 0.012); s(0, y + 0.012, 0.035, y); } else if (team === 4) { s(-0.03, -0.035, 0.03, 0.035); for (const q of [-0.3, 0.2, 0.7]) s(q * 0.03, q * 0.035, q * 0.03 + 0.024, q * 0.035 - 0.008, 0.007); } else { s(-0.035, 0, 0, 0.02); s(0, 0.02, 0.035, 0); s(-0.035, 0, 0, -0.02); s(0, -0.02, 0.035, 0); s(-0.006, 0, 0.006, 0, 0.014); }
}
/** 劍：柄在 y＝-0.3 的地方握，往上是刃。 */
export function blade(m: Mason, tip = 0.62, guard = '#a8803c'): void {
  m.box(0, -0.3, 0, 0.026, 0.17, 0.026, DARK, 0, 'flrb'); m.at(0, -0.4, 0, () => m.lathe([[0.001, -0.022], [0.022, 0], [0.001, 0.022]], guard, 7)); m.box(0, -0.205, 0, 0.16, 0.024, 0.034, guard, 0, 'flrtdb');
  m.face([[-0.026, -0.19, 0.006], [0.026, -0.19, 0.006], [0.022, tip - 0.09, 0.005], [0, tip, 0], [-0.022, tip - 0.09, 0.005]], IRON); m.face([[-0.022, tip - 0.09, -0.005], [0, tip, 0], [0.022, tip - 0.09, -0.005], [0.026, -0.19, -0.006], [-0.026, -0.19, -0.006]], mix(IRON, '#4a5060', 0.25)); m.strip(0, -0.18, 0, tip - 0.16, 0.007, 0.002, '#8a90a0', 0.006);
}
export const SWORD = (): THREE.Group => shape((m) => blade(m), 4);
export interface Frame { k: number; hips: number; chest: number; mid: number; neck: number; /** 腰、胸的前緣、後緣、半寬。 */ waist: { f: number; b: number; h: number }; bust: { f: number; b: number; h: number }; ey: number; put(bone: string, make: (m: Mason) => void): void }
/** 一身看得出是登環者的行頭：領巾、腰間的劍、繩圈、盾或弓、繃帶。 */
export function rig(c: Citizen, kit: FellowKit, q: Frame): void {
  const col = markOf(c), { k, put, mid, hips, waist, bust } = q, role: Role = kit.role;
  put('chest', (m) => {
    m.lathe([[0.105 * k, q.neck - 0.055 * k], [0.098 * k, q.neck - 0.005 * k], [0.072 * k, q.neck + 0.012 * k]], (i, j) => (j % 2 ? col : mix(col, '#20141a', 0.14)), 12); const f = bust.f + 0.022; m.face([[-0.06 * k, q.neck - 0.04 * k, f - 0.02], [0.02, mid - 0.05 * k, f + 0.012], [0.06 * k, q.neck - 0.04 * k, f - 0.02]], col);
    m.at(0, mid - 0.09 * k, bust.b - 0.15 * k, () => { m.box(0, 0, 0, 0.13, 0.13, 0.008, col, 0, 'blrtd'); if (kit.team !== null) m.at(0, 0, -0.005, () => emblem(m, kit.team!, kit.team === 5 ? '#3a2a30' : '#f6ecd6')); });
    if (role === 'shield') m.at(0.02, mid - 0.03 * k, bust.b - 0.2 * k, () => { const n = 14, P = (r: number, i: number, z: number): V => [Math.cos((i / n) * 6.283) * r, Math.sin((i / n) * 6.283) * r, z]; for (let i = 0; i < n; i++) { m.face([P(0.25, i + 1, 0), P(0.25, i, 0), P(0.19, i, -0.02), P(0.19, i + 1, -0.02)], '#7f838c'); m.face([P(0.19, i + 1, -0.02), P(0.19, i, -0.02), P(0.06, i, -0.035), P(0.06, i + 1, -0.035)], i % 2 ? col : mix(col, '#f4e6c8', 0.5)); m.face([P(0.06, i + 1, -0.035), P(0.06, i, -0.035), [0, 0, -0.07]], '#a8adb6'); m.face([P(0.25, i, 0), P(0.25, i + 1, 0), P(0.25, i + 1, 0.014), P(0.25, i, 0.014)], '#5a5e68'); } m.strip(-0.12, 0.06, -0.02, 0.13, 0.008, 0.002, '#4a3a3a', -0.03); });
    if (role === 'rope' || role === 'scout') m.at(role === 'rope' ? 0 : 0.14 * k, mid + 0.02, bust.b - 0.155 * k, () => { for (let j = 0; j < (role === 'rope' ? 5 : 3); j++) m.tube(Array.from({ length: 13 }, (_, i): V => { const a = (i / 12) * 6.283; return [Math.sin(a) * (0.095 + (j % 3) * 0.014), Math.cos(a) * (0.125 + (j % 3) * 0.014) - 0.05, 0.03 - 0.02 * j]; }), 0.017, j % 2 ? '#d8b878' : '#b8945a', 5); });
    if (role === 'bow') m.at(-0.05, mid, bust.b - 0.17 * k, () => { m.tube([[0.1, 0.52, 0], [-0.03, 0.34, 0], [-0.09, 0, 0], [-0.03, -0.34, 0], [0.1, -0.52, 0]], [0.008, 0.015, 0.02, 0.015, 0.008], WOOD, 6); m.tube([[0.1, 0.52, 0], [0.1, -0.52, 0]], 0.003, '#efe4c8', 3); for (let i = 0; i < 4; i++) m.at(0.14 + (i % 2) * 0.03, 0.06, 0.03 + i * 0.01, () => { m.box(0, 0, 0, 0.01, 0.5, 0.01, '#c9a070', 0, 'flrb'); m.box(0, 0.27, 0, 0.035, 0.07, 0.004, i % 2 ? col : '#f4ead8', 0, 'fb'); }, 0, 0, -0.16); }, 0, 0, 0.35);
    if (role === 'mender') m.at(-0.16 * k, mid - 0.16 * k, bust.b - 0.08, () => { m.lathe([[0.05, -0.08], [0.06, 0], [0.03, 0.06], [0.035, 0.08], [0.001, 0.08]], '#8fa84a', 9); m.box(0, -0.01, -0.058, 0.05, 0.016, 0.004, '#f4ead8', 0, 'b'); m.box(0, -0.01, -0.059, 0.016, 0.05, 0.004, '#f4ead8', 0, 'b'); });
  });
  // 劍掛在左腰，斜斜往後
  put('hips', (m) => m.at(waist.h + 0.045, hips + 0.02, 0.04, () => { m.box(0, -0.3 * k, 0, 0.022, 0.62 * k, 0.055, role === 'scout' ? '#5a4a6a' : DARK, 0.04, 'flrbd'); m.box(0, 0.0, 0, 0.028, 0.04, 0.06, '#a8803c', 0, 'flrtb'); m.at(0, 0.34, 0, () => { m.box(0, -0.245, 0, 0.14, 0.022, 0.03, '#a8803c', 0, 'flrtbd'); m.box(0, -0.16, 0, 0.026, 0.15, 0.026, '#3a2a28', 0, 'flrb'); m.at(0, -0.075, 0, () => m.lathe([[0.001, -0.02], [0.02, 0], [0.001, 0.02]], '#a8803c', 7)); }); }, 0, 0.55, -0.1));
  const wrap = (bone: string, y0: number, y1: number, x: number, z: number, r: number): void => put(bone, (m) => m.at(x, 0, z, () => m.lathe(Array.from({ length: 5 }, (_, i): [number, number] => [r + (i % 2) * 0.004, y0 + ((y1 - y0) * i) / 4]), (i, j) => ((i + j) % 5 ? '#efe6d2' : '#d8c4a4'), 9)));
  if (kit.hurt === 'head') { put('head', (m) => m.at(0, 0, -0.004, () => m.lathe([[0.108, q.ey + 0.045], [0.112, q.ey + 0.062], [0.107, q.ey + 0.085]], (_, j) => (j === 2 ? '#c98a7a' : '#efe6d2'), 14), 0, 0, 0.08)); }
  if (kit.hurt === 'leg') wrap('leg1_l', hips * 0.62, hips * 0.8, 0.095 * k, 0.005, 0.082 * k);
  if (kit.hurt === 'arm') put('chest', (m) => { m.tube([[-0.1 * k, q.neck - 0.04 * k, bust.f * 0.6], [0.02, mid - 0.04 * k, bust.f + 0.03], [0.13 * k, mid - 0.14 * k, bust.f + 0.035]], 0.016, '#efe6d2', 5); });
}
/** 遠處的人影背上也要看得到行頭：背包、露出來的劍柄、繩圈。一批畫完。 */
export const FAR = (): THREE.BufferGeometry => (shape((m) => { m.box(0, 1.16, -0.2, 0.27, 0.36, 0.15, '#9a7a5a', 0, 'blrt'); m.at(0, 1.4, -0.2, () => m.lathe([[0.001, -0.17], [0.06, -0.17], [0.06, 0.17], [0.001, 0.17]], '#ffffff', 7), 0, 0, Math.PI / 2); m.box(0.2, 0.72, -0.08, 0.03, 0.6, 0.05, '#4a3428', 0, 'flrbt'); m.box(0.2, 1.06, 0.07, 0.03, 0.14, 0.03, '#c9a24a', 0, 'flrbt'); m.lathe([[0.13, 1.36], [0.1, 1.45]], '#ffffff', 8); }, 2, false).children[0] as THREE.Mesh).geometry;

/** 還沒有人替他寫台詞之前，先照他在隊裡的位置說話。寫手交稿後這些就不會再出現。 */
type Say = Partial<Record<daily.FellowMoment, [number, ...string[]][]>>;
const SAY: Record<Role, Say> = {
  shield: { hail: [[0, '別摸那面盾。', '昨天那一下還燙著。'], [1, '你走路會踩實。', '這樣的人，後面的人才安心。']], ready: [[1, '我走前面。你跟著我的影子就好。']], road: [[0, '風從右邊來。等一下換我走右邊。'], [1, '這條路我扛著人走過一次，比看起來長。']], rest: [[1, '坐吧。我先站一會兒。']], home: [[2, '進城了。盾可以放下來了。']], refuse: [[6, '那裡不行。我答應過一個人。']], fight: [[4, '躲我後面！']], hurt: [[5, '盾歪了，不是我。']], swap: [[4, '換我擋！']] },
  blade: { hail: [[6, '要比劍，去操練場。', '要聊天，等我把這塊擦完。'], [0, '劍不怕用，怕的是濕著收回去。']], ready: [[2, '走。坐著的時候，手會忘記。']], road: [[0, '你聽，草裡面安靜的那一塊，就是有東西。'], [1, '我以前走路都看腳，後來才學會看別人的腳。']], rest: [[0, '磨一下就好。你先喝水。']], home: [[1, '全都回來了。今天算贏。']], refuse: [[6, '那條路我走過。一次就夠了。']], fight: [[4, '左邊那隻給我。']], hurt: [[5, '淺的。下次不會了。']], swap: [[4, '換我！你退半步。']] },
  rope: { hail: [[1, '站好，你的背帶扭了一圈。', '好了。'], [0, '繩子要自己打過，才知道信不信得過。']], ready: [[1, '繩子夠長。人也夠。走。']], road: [[0, '踩根的那一邊，草會滑。'], [1, '我在這棵樹上綁過一條，還在呢。']], rest: [[0, '我把繩子重新盤一次。你睡你的。']], home: [[2, '一條都沒剪，一個都沒少。']], refuse: [[7, '那裡沒有地方可以綁。']], fight: [[4, '別讓牠繞到後面！']], hurt: [[5, '手還能握。沒事。']], swap: [[4, '我拉住牠，你喘口氣！']] },
  bow: { hail: [[0, '小聲點。', '……算了，鳥已經飛了。'], [1, '你眼睛往上看。', '新來的人都只看前面。']], ready: [[1, '我走最後。看得比較遠。']], road: [[0, '遠處那道煙，是早上那一隊的。'], [3, '那塊石頭昨天不在那裡。']], rest: [[0, '我上去看一眼。你們別把火弄太大。']], home: [[1, '城燈亮了。看得見就走得到。']], refuse: [[6, '那裡看不見天。我不進去。']], fight: [[4, '蹲下！']], hurt: [[5, '弦斷了，人沒斷。']], swap: [[4, '我引開牠，快！']] },
  scout: { hail: [[2, '你也沒走過那邊吧？', '我也沒有。真好。'], [0, '地圖上這塊空白，是我留的。', '等我親眼看過再畫。']], ready: [[2, '好。先說好，我會亂跑。']], road: [[3, '等等，這裡多了一條岔路。'], [1, '我數過，從門口到這裡是四百一十步。你呢？']], rest: [[0, '我把剛才那段畫下來，很快。']], home: [[2, '又多畫了一指寬。']], refuse: [[7, '那裡我畫過。畫到一半，紙就濕了。']], fight: [[4, '牠們從兩邊來！']], hurt: [[5, '鞋子破了而已。']], swap: [[4, '換我跑，你別動！']] },
  mender: { hail: [[1, '手給我看看。', '……沒事，只是水泡。'], [0, '這罐是苦的，那罐更苦。', '都有用。']], ready: [[1, '布夠，藥也夠。別逼我全用完。']], road: [[0, '這種葉子嚼一嚼，傷口就不燙。'], [1, '你喘的時候先吐氣，再吸氣。']], rest: [[1, '腳抬高一點。對，就這樣。']], home: [[2, '今天一條布都沒用到。請你喝湯。']], refuse: [[5, '我在那裡少帶過一條布。']], fight: [[4, '受傷的先退！']], hurt: [[5, '我自己來，我知道在哪。']], swap: [[4, '換我。你坐下，馬上。']] },
};
/** 名單上還沒有稿子的人，補上一份底稿，帳房與同伴頁才認得他們。 */
export function drafts(people: readonly Citizen[], written: readonly daily.Fellow[]): daily.Fellow[] {
  const style = { shield: 'guard', blade: 'flank', rope: 'guard', bow: 'lure', scout: 'lure', mender: 'calm' } as const, aim: Record<Role, string> = { shield: '讓走在後面的人不用回頭。', blade: '把一招練到不用想。', rope: '出去幾個，就帶幾個回來。', bow: '看見別人看不見的那一點。', scout: '把地圖上的空白填掉一塊。', mender: '哪一天背包裡的布完全用不到。' };
  const all = ['hail', 'ready', 'road', 'fight', 'hurt', 'swap', 'rest', 'home', 'refuse'] as const;
  return people.filter((c) => c.fellow && !written.some((f) => f.body === c.id)).map((c): daily.Fellow => { const s = SAY[c.fellow!.role], n = Number(c.id.slice(1)); return { id: `draft.${c.id}`, body: c.id, name: c.name, aim: aim[c.fellow!.role], wont: '', shuns: [], style: style[c.fellow!.role], kit: [], day: [], from: '名冊上的登環者，還沒有人替他寫稿', links: [], lines: Object.fromEntries(all.map((k) => { const l = (s[k] ?? []).map(([mood, ...text]): daily.Line => ({ mood: mood as daily.Face, text })); return [k, l.length > 1 && n % 2 ? [...l].reverse() : l]; })) as daily.Fellow['lines'] }; });
}
