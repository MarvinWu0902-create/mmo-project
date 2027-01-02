import { add, clamp, lerp, mul, smooth, unit, type V3 } from './vec.ts';

/** 劍的姿勢，以眼睛為原點的視線座標：握把位置、劍身方向、刃口方向。 */
export interface Pose { grip: V3; dir: V3; edge: V3 }
export type Dir = 'left' | 'right' | 'down' | 'up';
export type SkillId = 'dawn' | 'gale';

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
}

const p = (grip: V3, dir: V3, edge: V3): Pose => ({ grip, dir: unit(dir), edge: unit(edge) });

export const GUARD = p([0.29, -0.3, -0.5], [-0.04, 0.72, -0.68], [0.25, 0, -1]);
export const BLOCK = p([0.27, -0.16, -0.5], [-0.97, 0.26, -0.08], [0, 0.3, -1]);
export const RUN = p([0.3, -0.42, -0.38], [0.12, 0.62, -0.5], [0.3, 0, -1]);
export const DOWN = p([0.3, -0.75, -0.35], [0.3, -0.5, -0.8], [1, 0, 0]);
export const READY: Record<SkillId, Pose> = {
  dawn: p([0.17, 0.0, -0.4], [0.1, 0.86, 0.5], [0, 0.5, -1]),
  gale: p([0.34, -0.17, -0.4], [0.93, 0.24, 0.12], [0.1, 0, -1]),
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

export const SKILLS: Record<SkillId, Move> = {
  dawn: {
    name: '曦斬', windup: 0.07, active: 0.16, recover: 0.44, damage: 36, stamina: 18, targets: 1, cancel: 1, cooldown: 4, push: 2.6,
    path: [READY.dawn, p([0.06, 0.02, -0.64], [0, 0.42, -0.9], [0, -1, -0.3]), p([0, -0.46, -0.54], [-0.06, -0.66, -0.74], [0, -1, 0.5])],
  },
  gale: {
    name: '橫嵐', windup: 0.07, active: 0.2, recover: 0.5, damage: 22, stamina: 20, targets: 4, cancel: 1, cooldown: 7, push: 5,
    path: [READY.gale, p([0.32, -0.3, -0.48], [0.84, 0.0, -0.54], [-0.5, 0, -0.84]), p([0.04, -0.33, -0.6], [0, -0.1, -1], [-1, 0, 0]), p([-0.28, -0.33, -0.48], [-0.84, -0.04, -0.54], [-0.5, 0, 0.84]), p([-0.36, -0.3, -0.34], [-0.94, 0.08, 0.3], [0, 0, 1])],
  },
};

/** 每一種出手對站不穩的對手有多重：曦斬是用來收尾的，下劈次之。 */
export const ruin = (skill: SkillId | null, dir: Dir | null): number => (skill === 'dawn' ? 2.6 : dir === 'down' ? 1.6 : 1.5);
/** 喘不過氣的時候：劍慢、軟，要停手才緩得過來。 */
export const SPENT = { slow: 1.35, weak: 0.6, back: 35 };
export const weary = (m: Move): Move => ({ ...m, windup: m.windup * SPENT.slow, active: m.active * 1.15, recover: m.recover * SPENT.slow, damage: m.damage * SPENT.weak });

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
