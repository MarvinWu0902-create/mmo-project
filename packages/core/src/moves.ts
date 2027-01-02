import type { Feel, QuirkId } from './daily/types.ts';
import { add, clamp, lerp, mul, smooth, unit, type V3 } from './vec.ts';

/** 劍的姿勢，以眼睛為原點的視線座標：握把位置、劍身方向、刃口方向。 */
export interface Pose { grip: V3; dir: V3; edge: V3 }
export type Dir = 'left' | 'right' | 'down' | 'up';
/** 曦斬、橫嵐、逐風、三葉、回枝、伏草。編號與 `art:…` 相同。 */
export type SkillId = 'dawn' | 'gale' | 'chase' | 'trefoil' | 'bough' | 'stoop';

export interface Move {
  name: string;
  windup: number; active: number; recover: number;
  damage: number; stamina: number;
  /** 依序為起點、若干中途點、終點。 */
  path: Pose[];
  targets: number;
  /** 收招進行到這個比例後，可以接下一個動作；1 代表完全硬直。 */
  cancel: number;
  cooldown: number;
  push: number;
  /** 劍尖多伸出去多少，公尺。 */
  reach?: number;
  /** 這一劍帶著身體走：在哪一段、第幾秒開始、走多久、多遠（負的是後撤）。 */
  dash?: Dash[];
  /** 整個人壓低，只掃得到腳；跳在半空的掃不到。 */
  low?: boolean;
  /** 打中之後讓對手站不穩幾秒。 */
  reel?: number;
}
/** hover：腳下是空的也照樣往前，走完才掉下去。 */
export interface Dash { on: 'windup' | 'active'; at: number; time: number; dist: number; hover?: boolean }
/**
 * 一招劍技的全部資料。第一段就是自己（起手、判定、硬直、移動、體力…見 Move），後面的段放在 more。
 * 規則、畫面、聲音、教頭與伺服器都讀這一份；規則裡不寫「如果是某一招」。
 */
export interface Art extends Move {
  id: SkillId;
  /** 架式條件：要不要腳踏實地、至少剩多少體力、蓄多久。 */
  stance: { ground: boolean; breath: number; charge: number };
  /** 接下去的段。每一段都要再按一次才會出，不按就停在這裡。 */
  more: Move[];
  /** 打散架勢的力道：對手站不穩時傷害乘幾倍。 */
  ruin: number;
  /** 換手窗口：最後一劍揮完之後，第幾秒到第幾秒同伴可以補上。 */
  swap: [number, number];
  /** 出手的頭幾秒碰不到你。 */
  safe?: number;
  /** 預兆：看動作、看光、聽聲音，各自都認得出是哪一招。 */
  tell: { body: string; light: string; cue: string };
  /** 三種用法與不該用的時候。 */
  uses: [string, string, string]; avoid: string;
  /** 晚了幾秒放，主要用法仍然成立。200 毫秒延遲也要夠用，見 arts.test.ts。 */
  slack: number;
}

const p = (grip: V3, dir: V3, edge: V3): Pose => ({ grip, dir: unit(dir), edge: unit(edge) });

export const GUARD = p([0.29, -0.3, -0.5], [-0.04, 0.72, -0.68], [0.25, 0, -1]);
export const BLOCK = p([0.27, -0.16, -0.5], [-0.97, 0.26, -0.08], [0, 0.3, -1]);
export const RUN = p([0.3, -0.42, -0.38], [0.12, 0.62, -0.5], [0.3, 0, -1]);
export const DOWN = p([0.3, -0.75, -0.35], [0.3, -0.5, -0.8], [1, 0, 0]);
export const READY: Record<SkillId, Pose> = {
  dawn: p([0.17, 0.0, -0.4], [0.1, 0.86, 0.5], [0, 0.5, -1]),
  gale: p([0.34, -0.17, -0.4], [0.93, 0.24, 0.12], [0.1, 0, -1]),
  chase: p([0.25, -0.25, -0.5], [-0.2, 0.08, -0.97], [-0.2, 1, 0]),
  trefoil: p([-0.06, -0.14, -0.46], [-0.66, 0.72, 0.02], [0.4, -0.3, -1]),
  bough: p([0.27, -0.25, -0.52], [0.8, -0.1, -0.6], [0.1, 1, 0]),
  stoop: p([-0.08, -0.27, -0.54], [-0.9, -0.08, -0.44], [0.3, 0, -1]),
};

/** 普通攻擊：方向代表劍往哪裡揮。 */
export const SWINGS: Record<Dir, Move> = {
  left: {
    name: '左揮', windup: 0.15, active: 0.13, recover: 0.27, damage: 14, stamina: 9, targets: 2, cancel: 0.45, cooldown: 0, push: 0.9,
    path: [p([0.38, -0.08, -0.44], [0.82, 0.56, -0.12], [-0.4, -0.3, -1]), p([0.12, -0.2, -0.58], [0.1, 0.06, -1], [-1, -0.5, 0]), p([-0.17, -0.31, -0.54], [-0.78, -0.24, -0.58], [-0.4, -0.3, 1])],
  },
  right: {
    name: '右揮', windup: 0.15, active: 0.13, recover: 0.27, damage: 14, stamina: 9, targets: 2, cancel: 0.45, cooldown: 0, push: 0.9,
    path: [p([-0.06, -0.24, -0.5], [-0.8, 0.58, -0.16], [0.4, -0.3, -1]), p([0.12, -0.26, -0.58], [-0.08, 0.06, -1], [1, -0.5, 0]), p([0.33, -0.31, -0.5], [0.78, -0.24, -0.58], [0.4, -0.3, 1])],
  },
  down: {
    name: '下劈', windup: 0.2, active: 0.12, recover: 0.31, damage: 18, stamina: 11, targets: 1, cancel: 0.5, cooldown: 0, push: 1.1,
    path: [p([0.27, -0.03, -0.46], [0.44, 0.88, 0.04], [-0.4, -0.3, -1]), p([0.13, -0.15, -0.58], [0.12, 0.32, -0.94], [-0.3, -1, -0.3]), p([-0.02, -0.33, -0.55], [-0.36, -0.3, -0.88], [-0.3, -1, 0.3])],
  },
  up: {
    name: '上撩', windup: 0.16, active: 0.13, recover: 0.28, damage: 14, stamina: 10, targets: 1, cancel: 0.45, cooldown: 0, push: 1,
    path: [p([0.3, -0.38, -0.46], [0.5, -0.42, -0.76], [-0.2, 1, -0.4]), p([0.14, -0.26, -0.58], [0.08, -0.02, -1], [-0.3, 1, 0]), p([0.03, -0.1, -0.54], [-0.42, 0.82, -0.38], [-0.3, 0.4, 1])],
  },
};

export const SKILLS: Record<SkillId, Art> = {
  dawn: {
    id: 'dawn', name: '曦斬', windup: 0.07, active: 0.16, recover: 0.44, damage: 36, stamina: 18, targets: 1, cancel: 1, cooldown: 4, push: 2.6,
    path: [READY.dawn, p([0.06, 0.02, -0.64], [0, 0.42, -0.9], [0, -1, -0.3]), p([0, -0.46, -0.54], [-0.06, -0.66, -0.74], [0, -1, 0.5])],
    stance: { ground: false, breath: 8, charge: 0.3 }, more: [], ruin: 2.6, swap: [0.02, 0.44], slack: 0.9,
    tell: { body: '雙手把劍舉過頭頂，劍尖朝後', light: '#ffb03a', cue: 'skill-1' },
    uses: ['對手站不穩時收尾', '剛閃過一擊，趁加重還在時打出去', '牠撲空落地、還沒站穩的那一下'], avoid: '牠還站得好好的時候。一劍落空，整整半秒動不了',
  },
  gale: {
    id: 'gale', name: '橫嵐', windup: 0.07, active: 0.2, recover: 0.5, damage: 22, stamina: 20, targets: 4, cancel: 1, cooldown: 7, push: 5, reach: 0.5, reel: 0.85,
    path: [READY.gale, p([0.32, -0.3, -0.48], [0.84, 0.0, -0.54], [-0.5, 0, -0.84]), p([0.04, -0.33, -0.6], [0, -0.1, -1], [-1, 0, 0]), p([-0.28, -0.33, -0.48], [-0.84, -0.04, -0.54], [-0.5, 0, 0.84]), p([-0.36, -0.3, -0.34], [-0.94, 0.08, 0.3], [0, 0, 1])],
    stance: { ground: false, breath: 8, charge: 0.3 }, more: [], ruin: 1.5, swap: [0.02, 0.5], slack: 0.5,
    tell: { body: '劍平放在右邊，刃口朝外', light: '#5fe0cc', cue: 'skill-2' },
    uses: ['被圍住時一次推開', '打斷正要撲過來的那一隻', '把牠們從倒下的同伴身邊推走'], avoid: '只剩一隻、而且已經站不穩的時候：會把牠推到劍搆不到的地方',
  },
  chase: {
    id: 'chase', name: '逐風', windup: 0.34, active: 0.16, recover: 0.52, damage: 24, stamina: 22, targets: 1, cancel: 1, cooldown: 5, push: 1.2, reach: 0.12,
    path: [READY.chase, p([0.15, -0.25, -0.62], [0.06, 0.04, -1], [-0.2, 1, 0]), p([0.0, 0.0, -0.52], [-0.24, 0.92, -0.3], [-0.2, 0.4, 1])],
    dash: [{ on: 'windup', at: 0.05, time: 0.3, dist: 4.8, hover: true }],
    stance: { ground: false, breath: 10, charge: 0.3 }, more: [], ruin: 1.2, swap: [0.05, 0.52], slack: 0.3,
    tell: { body: '身體前傾，劍尖壓低指著前方', light: '#8fdc3c', cue: 'skill-3' },
    uses: ['追上退走的、拉開距離的對手', '牠騰空或張口咬下的瞬間，衝進去由下往上挑翻', '跨過裂縫，或從包圍的缺口衝出去'], avoid: '已經貼著牠的時候：沒有距離可以衝，挑不動',
  },
  trefoil: {
    id: 'trefoil', name: '三葉', windup: 0.1, active: 0.12, recover: 0.34, damage: 13, stamina: 9, targets: 1, cancel: 0.3, cooldown: 5.5, push: 0.8, reach: 0.1,
    path: [READY.trefoil, p([0.06, -0.18, -0.6], [-0.06, 0.1, -1], [1, -0.7, 0]), p([0.28, -0.36, -0.5], [0.54, -0.44, -0.72], [0.5, -0.5, 0.7])],
    stance: { ground: false, breath: 9, charge: 0.3 },
    more: [
      { name: '三葉・二', windup: 0.1, active: 0.12, recover: 0.34, damage: 13, stamina: 9, targets: 1, cancel: 0.3, cooldown: 0, push: 0.8, reach: 0.1, path: [p([0.3, -0.3, -0.48], [0.5, -0.04, -0.86], [-0.5, 0.1, -0.6]), p([0.08, -0.26, -0.6], [0.04, 0, -1], [-1, 0.2, 0]), p([-0.18, -0.2, -0.52], [-0.62, 0.14, -0.76], [-0.6, 0.2, 0.6])] },
      { name: '三葉・三', windup: 0.15, active: 0.13, recover: 0.56, damage: 20, stamina: 12, targets: 1, cancel: 1, cooldown: 0, push: 2.2, reach: 0.25, path: [p([0.02, 0.0, -0.44], [-0.2, 0.95, 0.1], [0, -0.4, -1]), p([0.08, -0.08, -0.62], [0.04, 0.3, -0.95], [0, -1, -0.3]), p([0.12, -0.42, -0.54], [0.12, -0.58, -0.8], [0, -1, 0.5])] },
    ],
    ruin: 1.15, swap: [0.05, 0.56], slack: 0.3,
    tell: { body: '劍收到左肩旁邊，左手張開', light: '#ff8fb8', cue: 'skill-4' },
    uses: ['左、右、正面各有一隻，一劍給一隻', '出一兩劍就停，騙牠出手再擋', '想維持壓力、又不想把整段硬直賭上去'], avoid: '牠已經站不穩的時候：三劍加起來不如一記曦斬',
  },
  bough: {
    id: 'bough', name: '回枝', windup: 0.4, active: 0.16, recover: 0.46, damage: 18, stamina: 16, targets: 1, cancel: 1, cooldown: 4.5, push: 1.6, reach: 0.2,
    path: [p([0.27, -0.2, -0.24], [0.05, 0.04, -1], [0, 1, 0]), p([0.1, -0.16, -0.6], [0, 0.0, -1], [0, 1, 0]), p([0.05, -0.15, -0.74], [-0.02, 0.0, -1], [0, 1, 0])],
    dash: [{ on: 'windup', at: 0, time: 0.26, dist: -2.6 }, { on: 'active', at: 0, time: 0.16, dist: 3 }],
    stance: { ground: true, breath: 8, charge: 0.3 }, more: [], ruin: 1, swap: [0.04, 0.46], safe: 0.2, slack: 0.3,
    tell: { body: '劍垂下來露出空門，左手往前招', light: '#ff7a3d', cue: 'skill-5' },
    uses: ['牠咬下來時退開一步，再刺回去：騙到手傷害加倍', '沒人出手時先退，把最近那一隻引出來', '被逼到牆邊或夾在中間時，換個位置再打'], avoid: '牠已經倒下或站不穩的時候：你退開的那一步，正好是牠喘過來的時間',
  },
  stoop: {
    id: 'stoop', name: '伏草', windup: 0.16, active: 0.2, recover: 0.48, damage: 13, stamina: 18, targets: 3, cancel: 1, cooldown: 6, push: 0.7, reach: 0.5, low: true, reel: 1.05,
    path: [READY.stoop, p([-0.14, -0.34, -0.54], [-0.74, -0.2, -0.64], [0.6, 0, -0.8]), p([0.08, -0.35, -0.62], [0, -0.26, -1], [1, 0, 0]), p([0.33, -0.33, -0.52], [0.78, -0.18, -0.6], [0.6, 0, 0.8]), p([0.4, -0.3, -0.42], [0.96, -0.04, -0.1], [0, 0, 1])],
    stance: { ground: true, breath: 8, charge: 0.3 }, more: [], ruin: 1, swap: [0.05, 0.48], slack: 0.3,
    tell: { body: '整個人蹲低，劍貼著草尖往左收', light: '#4fb4f5', cue: 'skill-6' },
    uses: ['牠壓低身體準備撲的時候，把腳掃掉', '牠撲在半空時，從底下鑽過去', '樹皮很厚的大傢伙，只有腳踝砍得進去'], avoid: '牠張口要咬的時候：你的臉正好在牠嘴邊，會痛得多',
  },
};
/** 全部的劍技，順序固定。 */
export const ARTS = Object.keys(SKILLS) as SkillId[];

/** 每一種出手對站不穩的對手有多重：曦斬是用來收尾的，下劈次之。 */
export const ruin = (skill: SkillId | null, dir: Dir | null): number => (skill ? SKILLS[skill].ruin : dir === 'down' ? 1.6 : 1.5);
/** 喘不過氣的時候：劍慢、軟，要停手才緩得過來。 */
export const SPENT = { slow: 1.35, weak: 0.6, back: 35 };
export const weary = (m: Move): Move => ({ ...m, windup: m.windup * SPENT.slow, active: m.active * 1.15, recover: m.recover * SPENT.slow, damage: m.damage * SPENT.weak });

/** 平常那一把劍的手感。 */
export const PLAIN: Required<Feel> = { windup: 0, recover: 0, reach: 0, weight: 0, ruin: 1 };
/** 跟打鬥有關的特性，由戰鬥規則處理；其餘的（暖、乾、落地輕、好運…）由日常規則處理。 */
export const FIGHTING: readonly QuirkId[] = ['steady', 'springy', 'quiet', 'loud', 'grip', 'glow', 'keen', 'patient', 'light-step', 'long-breath', 'catch', 'sticky', 'thirsty'];
/**
 * 換一把劍，同一招揮起來就不一樣。只動節奏、長度、體力與推力，不動傷害：
 * 重的慢、累，但一劍推得遠、輕揮也打得斷出手；輕的收得快，推不動人。
 */
export function wield(m: Move, f: Required<Feel>): Move {
  if (f === PLAIN) return m;
  const k = f.weight; return { ...m, windup: Math.max(0.06, m.windup + f.windup), active: m.active * (1 + 0.05 * k), recover: Math.max(0.14, m.recover + f.recover), stamina: m.stamina * Math.max(0.64, 1 + 0.12 * k), push: m.push * Math.max(0.4, 1 + 0.22 * k), reach: (m.reach ?? 0) + f.reach, cancel: m.cancel >= 1 ? 1 : clamp(m.cancel + 0.05 * k, 0.25, 0.8) };
}
/** 一把劍握起來怎麼樣，跟平常那把比。介面拿來寫句子，不直接顯示數字。 */
export interface Heft { /** 左右揮一輪要幾秒。 */ beat: number; /** 劍尖離眼睛多遠。 */ span: number; /** 一口氣揮得了幾劍。 */ breath: number; /** 推開對手的力道，1 為平常。 */ shove: number; /** 打散架勢，1 為平常。 */ ruin: number; /** 輕揮就打得斷對手出手。 */ breaks: boolean }
export function heft(f: Required<Feel>): Heft { const m = wield(SWINGS.left, f); return { beat: m.windup + m.active + m.recover * m.cancel, span: 0.58 + BLADE.tip + BLADE.reach + (m.reach ?? 0), breath: Math.floor(100 / m.stamina), shove: m.push / SWINGS.left.push, ruin: f.ruin, breaks: f.weight >= 2 }; }

/** 起手式多久會成立。 */
export const CHARGE = 0.3;
export const PARRY = 0.16;
export const BLADE = { base: 0.1, tip: 0.84, reach: 0.34 };

export function mixPose(a: Pose, b: Pose, t: number): Pose {
  return { grip: lerp(a.grip, b.grip, t), dir: unit(lerp(a.dir, b.dir, t)), edge: unit(lerp(a.edge, b.edge, t)) };
}

/** 揮擊途中的姿勢，u 為 0 到 1。 */
export function along(path: Pose[], u: number): Pose {
  const x = clamp(u, 0, 1) * (path.length - 1);
  const i = Math.min(Math.floor(x), path.length - 2);
  return mixPose(path[i]!, path[i + 1]!, x - i);
}

/** 整個招式在時間 t 的姿勢。from 是出招前的姿勢，所以連招不會跳動。 */
export function swingPose(m: Move, t: number, from: Pose): Pose {
  if (t < m.windup) return mixPose(from, m.path[0]!, smooth(t / m.windup));
  if (t < m.windup + m.active) return along(m.path, (t - m.windup) / m.active);
  const u = (t - m.windup - m.active) / m.recover;
  const end = m.path[m.path.length - 1]!;
  // 先順勢多走一點，再回到架式
  const over: Pose = { ...end, grip: add(end.grip, mul(end.edge, 0.05)) };
  return u < 0.3 ? mixPose(end, over, smooth(u / 0.3)) : mixPose(over, GUARD, smooth((u - 0.3) / 0.7));
}
