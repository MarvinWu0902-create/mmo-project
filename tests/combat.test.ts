import { Arena, CHARGE, DECK, height, IDLE, PARRY, Player, SKILLS, STAIR, SWINGS, TELL, walk, Wolf, Rng, type Input } from '@hengmu/core';
import { describe, expect, test } from 'vitest';
import { fight, masher, reader, still } from './bots.ts';

const DT = 1 / 60;
const run = (a: Arena, seconds: number, input: Partial<Input> | ((t: number) => Partial<Input>) = {}) => {
  const out = [];
  for (let t = 0; t < seconds - 1e-9; t += DT) out.push(...a.step(DT, { ...IDLE, ...(typeof input === 'function' ? input(t) : input) }));
  return out;
};
/** 放一隻狼在玩家正前方，並直接進入指定攻擊。 */
function duel(dist = 1.9) {
  const a = new Arena('practice');
  a.posts = [];
  a.player.pos = [0, 0, 0];
  const w = new Wolf(99, 0, -dist, 100, new Rng(3));
  w.yaw = 0;
  a.wolves.push(w);
  return { a, w };
}
const bite = (w: Wolf) => { w.to('bite'); w.tell = TELL.bite; };

describe('格擋與彈反', () => {
  const outcome = (press: number) => {
    const { a, w } = duel();
    bite(w);
    const e = run(a, 0.8, (t) => ({ block: t >= press }));
    return { a, w, types: e.map((x) => x.type) };
  };
  test('命中前一刻按下是彈反，不受傷，狼出現破綻', () => {
    const { a, w, types } = outcome(TELL.bite - 0.06);
    expect(types).toContain('parry');
    expect(a.player.hp).toBe(100);
    expect(w.state).toBe('broken');
  });
  test('太早按住只是格擋：少量傷害並消耗耐力', () => {
    const { a, types } = outcome(0);
    expect(types).toContain('block');
    expect(a.player.hp).toBeGreaterThan(90);
    expect(a.player.stamina).toBeLessThan(100);
  });
  test('太晚按會受傷', () => expect(outcome(TELL.bite + 0.12).types).toContain('hurt'));
  test('連續亂按不能彈反', () => {
    const { a, w } = duel();
    bite(w);
    const e = run(a, 0.8, (t) => ({ block: Math.floor(t / 0.05) % 2 === 0 }));
    expect(e.map((x) => x.type)).not.toContain('parry');
  });
  test('背對敵人擋不住', () => {
    const { a, w } = duel();
    bite(w);
    expect(run(a, 0.8, { block: true, yaw: Math.PI }).map((x) => x.type)).toContain('hurt');
  });
});

describe('預告', () => {
  test('每種攻擊的預告都長於一般人的反應時間，背後攻擊更長', () => {
    expect(TELL.bite).toBeGreaterThanOrEqual(0.4);
    expect(TELL.leap).toBeGreaterThanOrEqual(0.5);
    expect(TELL.behind).toBeGreaterThan(1.2);
  });
  test('撲擊鎖定方向後往側邊閃，不會受傷', () => {
    for (const side of [-1, 1]) {
      const { a, w } = duel(4);
      w.to('crouch'); w.tell = TELL.leap;
      run(a, 1.3, (t) => ({ x: side, dodge: Math.abs(t - TELL.leap - 0.02) < DT * 0.6 }));
      expect(a.player.hp).toBe(100);
    }
  });
  test('站著不動會被撲中', () => {
    const { a, w } = duel(4);
    w.to('crouch'); w.tell = TELL.leap;
    run(a, 1.3);
    expect(a.player.hp).toBeLessThan(100);
  });
});

describe('劍與劍技', () => {
  test('四個方向都打得中正前方的狼，打不到遠處', () => {
    for (const dir of ['left', 'right', 'down', 'up'] as const) {
      const near = duel(1.9);
      near.w.to('broken');
      expect(run(near.a, 0.5, (t) => ({ attack: t === 0 ? dir : null, pitch: -0.3 })).some((e) => e.type === 'hit'), dir).toBe(true);
      const far = duel(4.5);
      far.w.to('broken');
      expect(run(far.a, 0.5, (t) => ({ attack: t === 0 ? dir : null, pitch: -0.3 })).some((e) => e.type === 'hit')).toBe(false);
    }
  });
  test('起手式未成立就放開，不會發動也不進冷卻', () => {
    const a = new Arena('practice');
    const e = run(a, 0.6, (t) => ({ charge: t < CHARGE * 0.6 ? 'dawn' : null }));
    expect(e.map((x) => x.type)).not.toContain('skill');
    expect(a.player.cooldown.dawn).toBe(0);
  });
  test('曦斬發動後進入冷卻，硬直期間不能格擋或閃避', () => {
    const a = new Arena('practice');
    run(a, CHARGE + 0.05, { charge: 'dawn' });
    expect(run(a, DT).map((x) => x.type)).toContain('skill');
    run(a, SKILLS.dawn.windup + SKILLS.dawn.active + 0.1, { block: true });
    expect(a.player.stance).toBe('recover');
    expect(a.player.blocking).toBe(false);
    expect(run(a, 0.1, { dodge: true }).map((x) => x.type)).not.toContain('dodge');
    expect(a.player.cooldown.dawn).toBeGreaterThan(0);
  });
  test('橫嵐能同時打中三個目標，曦斬只有一個', () => {
    const count = (charge: 'dawn' | 'gale') => {
      const a = new Arena('practice');
      a.posts.forEach((p, i) => { p.pos = [(i - 1) * 0.75, 0, 4.5]; });
      a.posts.length = 3;
      run(a, CHARGE + 0.05, { charge });
      return run(a, 0.5).filter((e) => e.type === 'hit').length;
    };
    expect(count('gale')).toBe(3);
    expect(count('dawn')).toBe(1);
  });
  test('順著劍路推滑鼠最多增加 15% 傷害', () => {
    const hit = (follow: number) => { const { a, w } = duel(1.9); w.to('broken'); w.hp = 1000; return run(a, 0.5, (t) => ({ attack: t === 0 ? 'left' : null, pitch: -0.3, follow })).find((e) => e.type === 'hit')!.damage!; };
    expect(hit(1) / hit(0)).toBeGreaterThan(1.08);
    expect(hit(1) / hit(0)).toBeLessThan(1.2);
  });
  test('連招姿勢連續，劍不會瞬間跳動', () => {
    const a = new Arena('practice');
    let last = a.player.pose.grip;
    for (let i = 0; i < 300; i++) {
      a.step(DT, { ...IDLE, attack: (['left', 'right', 'down', 'up'] as const)[Math.floor(i / 9) % 4]! });
      const g = a.player.pose.grip;
      expect(Math.hypot(g[0] - last[0], g[1] - last[1], g[2] - last[2])).toBeLessThan(0.17);
      last = g;
    }
  });
  test('普通攻擊的總長度短，挫折感低', () => { for (const m of Object.values(SWINGS)) expect(m.windup + m.active + m.recover).toBeLessThan(0.65); });
});

describe('按得早一點也算數', () => {
  const press = (at: number, second: Partial<Input>) => { const a = new Arena('practice'); let n = 0; return run(a, 1, (t) => { const i = n++; void t; return i === 0 ? { attack: 'left' } : i === Math.round(at * 60) ? second : {}; }).map((e) => e.type); };
  test('前搖中再按一次攻擊，會接著出第二劍', () => { for (const at of [0.034, 0.1, 0.2, 0.3]) expect(press(at, { attack: 'right' }).filter((t) => t === 'swing').length, String(at)).toBe(2); });
  test('揮劍途中按閃避不會被吃掉，收招可以直接取消', () => {
    for (const at of [0.05, 0.18, 0.27, 0.37]) expect(press(at, { dodge: true, x: 1 }), String(at)).toContain('dodge');
    const p = new Player(); p.step(DT, { ...IDLE, attack: 'left' }, () => {}); for (let t = DT; t < 0.3; t += DT) p.step(DT, IDLE, () => {}); expect(p.stance).toBe('recover'); p.step(DT, { ...IDLE, dodge: true }, () => {}); expect(p.act).toBe('dodge');
  });
});

describe('移動與地形', () => {
  const go = (x: number, z: number, yaw: number, seconds: number) => { const p = new Player(); p.pos = [x, height(x, z), z]; for (let t = 0; t < seconds; t += DT) p.step(DT, { ...IDLE, z: 1, yaw }, () => {}); return p; };
  test('樓梯走得上平台', () => expect(go(0, -8, 0, 2).pos[1]).toBeCloseTo(DECK.h, 1));
  test('平台側面的牆擋得住', () => expect(go(-3.4, -9, 0, 2).pos[2]).toBeGreaterThan(DECK.z1 - 0.1));
  test('走不出場地邊界', () => expect(Math.hypot(...[go(0, 6, Math.PI, 8).pos].map((p) => p[2]))).toBeLessThan(21));
  test('石頭擋路', () => { const [x, z] = walk(-9.5, -1.5, 0, -1.5, 0.34); expect(Math.hypot(x + 9.5, z + 3.5)).toBeGreaterThan(1.4); });
  test('樓梯級高符合美術規範', () => expect(STAIR.rise).toBe(0.17));
  test('閃避約三公尺', () => { const p = new Player(); const z = p.pos[2]; for (let t = 0; t < 0.5; t += DT) p.step(DT, { ...IDLE, x: t === 0 ? 1 : 0, dodge: t === 0 }, () => {}); expect(Math.hypot(p.pos[0], p.pos[2] - z)).toBeGreaterThan(2.4); expect(Math.hypot(p.pos[0], p.pos[2] - z)).toBeLessThan(3.8); });
});

describe('平衡：勝負由技術決定', () => {
  const many = (bot: (s: number) => ReturnType<typeof reader>, n = 16) => Array.from({ length: n }, (_, i) => fight(bot(i + 1), i + 1, 180));
  const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
  test('站著不動很快倒下', () => { for (const r of many(() => still, 6)) expect(r.arena.over).toBe(true); });
  test('看懂預告的玩家撐得住，亂砍的玩家撐不住', () => {
    const smart = many((s) => reader(s)), mash = many(() => masher());
    expect(mean(smart.map((r) => Number(r.arena.over)))).toBeLessThan(0.35);
    expect(mean(mash.map((r) => Number(r.arena.over)))).toBeGreaterThan(0.8);
    expect(mean(smart.map((r) => r.wave))).toBeGreaterThan(mean(mash.map((r) => r.wave)));
  }, 30000);
  test('不用彈反，只靠閃避也打得贏第一波', () => { for (const r of many((s) => reader(s, 0.25, 0.05, false), 8)) expect(r.wave).toBeGreaterThanOrEqual(2); }, 30000);
  test('同一個種子重播，結果完全相同', () => {
    const a = fight(reader(5), 9, 60), b = fight(reader(5), 9, 60);
    expect(a.arena.score).toEqual(b.arena.score);
    expect(a.arena.player.pos).toEqual(b.arena.player.pos);
  });
  test('彈反時間符合設計', () => expect(PARRY).toBe(0.16));
});

describe('資深玩家檢查', () => {
  test('鏡頭永遠不會進到狼的身體裡', () => {
    for (const bot of [() => still, () => masher(), (s: number) => reader(s), (s: number) => reader(s, 0.25, 0.05, false)]) for (let s = 1; s <= 6; s++) {
      const a = new Arena('hunt', s);
      const b = (bot as (n: number) => ReturnType<typeof reader>)(s);
      let e: ReturnType<Arena['step']> = [], worst = 9;
      while (a.time < 60 && !a.over) {
        e = a.step(DT, b(a, DT, e));
        for (const w of a.wolves) {
          if (!w.alive) continue;
          const [fx, fz] = w.forward, dx = a.player.pos[0] - w.pos[0], dz = a.player.pos[2] - w.pos[2];
          const k = Math.min(1, Math.max(-0.75, dx * fx + dz * fz));
          worst = Math.min(worst, Math.hypot(dx - fx * k, dz - fz * k));
        }
      }
      expect(worst).toBeGreaterThan(0.45);
    }
  }, 30000);
  test('連中三下，第三下加重並把狼打退', () => {
    const { a, w } = duel(1.9);
    w.hp = 1000;
    const hits = run(a, 2, (t) => ({ attack: Math.floor(t / DT) % 6 === 0 ? 'left' : null, pitch: -0.3, z: 0.3 })).filter((e) => e.type === 'hit');
    expect(hits.slice(0, 3).map((e) => e.heavy)).toEqual([false, false, true]);
    expect(hits[2]!.damage!).toBeGreaterThan(hits[0]!.damage! * 1.3);
  });
  test('閃過攻擊後的第一擊加重', () => {
    const { a, w } = duel();
    bite(w);
    const e = run(a, 0.9, (t) => ({ x: 1, dodge: Math.abs(t - TELL.bite + 0.05) < DT * 0.6 }));
    if (e.some((x) => x.type === 'evade')) expect(a.player.counter).toBeGreaterThan(0);
    a.player.counter = 1;
    w.to('broken'); w.hp = 1000; a.player.pos = [0, 0, 0]; w.pos = [0, 0, -1.9]; a.player.end();
    expect(run(a, 0.5, (t) => ({ attack: t === 0 ? 'left' : null, pitch: -0.3 })).find((x) => x.type === 'hit')!.counter).toBe(true);
  });
  test('兩隻狼的預告一定錯開', () => {
    const a = new Arena('hunt', 4);
    a.wave = 6;
    const b = reader(4);
    const starts: number[] = [];
    let e: ReturnType<Arena['step']> = [];
    while (a.time < 90 && !a.over) { e = a.step(DT, b(a, DT, e)); for (const x of e) if (x.type === 'warn') starts.push(a.time); }
    for (let i = 1; i < starts.length; i++) expect(starts[i]! - starts[i - 1]!).toBeGreaterThan(0.4);
  });
});
