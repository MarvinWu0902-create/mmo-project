import { IDLE, type Dir, type Input } from '@hengmu/core';
import type { Action, Settings } from './settings.ts';

/** 鍵鼠與觸控共用同一份輸入。 */
export class Controls {
  yaw = 0; pitch = -0.16;
  enabled = false;
  touch = matchMedia('(pointer: coarse)').matches;
  /** 觸控時協助轉向最近的敵人；回傳要轉多少。 */
  assist: () => number = () => 0;
  private readonly down = new Set<string>();
  private readonly pulse = new Set<string>();
  private attack: Dir | null = null;
  private moved: { t: number; x: number; y: number }[] = [];
  private flip = false;
  private last: Dir | null = null;
  private swipe = 0;
  private aim = 0;
  private readonly stick = { x: 0, z: 0 };
  private readonly held = new Set<Action>();
  private dragging = false;

  constructor(private readonly canvas: HTMLCanvasElement, private readonly set: Settings) {
    addEventListener('keydown', (e) => {
      if (!this.enabled) return;
      if (Object.values(this.set.keys).includes(e.code)) e.preventDefault();
      if (!e.repeat) this.press(e.code);
    });
    addEventListener('keyup', (e) => this.down.delete(e.code));
    addEventListener('blur', () => this.clear());
    addEventListener('mousedown', (e) => {
      if (!this.enabled || this.touch || (e.target as HTMLElement).closest('button, dialog')) return;
      if (e.button === 0) this.hit(this.recent());
      this.press(`Mouse${e.button}`);
      if (!this.locked) { this.dragging = true; void this.lock(); }
    });
    addEventListener('mouseup', (e) => { this.down.delete(`Mouse${e.button}`); this.dragging = false; });
    addEventListener('contextmenu', (e) => { if (this.enabled) e.preventDefault(); });
    addEventListener('mousemove', (e) => {
      if (!this.enabled || this.touch || !(this.locked || this.dragging)) return;
      // 少數瀏覽器在鎖定瞬間會回報極大的位移
      if (Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return;
      this.turn(e.movementX, e.movementY, 0.0021);
    });
  }

  get locked(): boolean { return document.pointerLockElement === this.canvas; }
  async lock(): Promise<void> {
    if (this.touch || this.locked) return;
    try { await this.canvas.requestPointerLock(); } catch { /* 無法鎖定時改用按住拖曳轉向 */ }
  }
  clear(): void { this.down.clear(); this.pulse.clear(); this.held.clear(); this.stick.x = this.stick.z = 0; this.attack = null; this.dragging = false; this.aim = 0; }

  private press(code: string): void { this.down.add(code); this.pulse.add(code); }

  turn(x: number, y: number, k: number): void {
    const s = (k * this.set.look) / 100;
    this.yaw -= x * s;
    this.pitch = Math.max(-1.22, Math.min(1.35, this.pitch - y * s));
    const now = performance.now();
    this.moved.push({ t: now, x, y });
    this.moved = this.moved.filter((m) => now - m.t < 130);
  }

  /** 輔助瞄準：平順轉過去。玩家自己轉動視角時立刻讓位。 */
  ease(dt: number): void {
    if (!this.aim) return;
    const now = performance.now();
    if (this.moved.some((m) => now - m.t < 90)) { this.aim = 0; return; }
    const step = Math.sign(this.aim) * Math.min(Math.abs(this.aim), Math.min(0.85, Math.abs(this.aim) * 6 + 0.1) * dt);
    this.yaw += step;
    this.aim -= step;
    if (Math.abs(this.aim) < 1e-4) this.aim = 0;
  }

  private sum(): { x: number; y: number } { return this.moved.reduce((a, m) => ({ x: a.x + m.x, y: a.y + m.y }), { x: 0, y: 0 }); }
  /** 依滑鼠剛才的移動方向決定揮法；沒移動就左右交替。 */
  private recent(): Dir | null {
    const now = performance.now();
    this.moved = this.moved.filter((m) => now - m.t < 130);
    const { x, y } = this.sum();
    return direction(x, y, 9);
  }

  /** dir 為 null 時自動交替左右。 */
  hit(dir: Dir | null): void {
    if (!dir) { this.flip = !this.flip; dir = this.flip ? 'left' : 'right'; } else this.flip = dir === 'left';
    this.attack = this.last = dir;
    if (this.touch) {
      this.swipe = 0.6;
      // 只修正明顯偏離的部分，而且分散到整個揮砍過程
      const off = this.set.assist ? this.assist() : 0;
      this.aim = Math.abs(off) > 0.1 ? Math.max(-0.26, Math.min(0.26, off - Math.sign(off) * 0.06)) : 0;
    }
  }

  bindTouch(root: HTMLElement): void {
    const area = (id: string) => root.querySelector<HTMLElement>(`#${id}`)!;
    const knob = area('knob'), pad = area('pad');
    drag(pad, (dx, dy) => {
      const r = 46, d = Math.hypot(dx, dy), k = d > r ? r / d : 1;
      knob.style.translate = `${dx * k}px ${dy * k}px`;
      this.stick.x = (dx * k) / r; this.stick.z = (-dy * k) / r;
    }, () => { knob.style.translate = ''; this.stick.x = this.stick.z = 0; });
    let px = 0, py = 0;
    drag(area('look'), (dx, dy) => { this.turn(dx - px, dy - py, 0.0062); px = dx; py = dy; }, () => { px = py = 0; });
    let sent = false;
    const strike = area('strike');
    drag(strike, (dx, dy) => {
      if (sent) return;
      const d = direction(dx, dy, 18);
      if (d) { sent = true; this.hit(d); }
    }, () => { if (!sent) this.hit(null); sent = false; });
    for (const b of root.querySelectorAll<HTMLElement>('[data-hold]')) {
      const a = b.dataset.hold as Action;
      drag(b, () => {}, () => this.held.delete(a), () => { this.held.add(a); this.pulse.add(this.set.keys[a]); });
    }
  }

  read(): Input {
    const on = (a: Action) => this.down.has(this.set.keys[a]) || this.held.has(a);
    const tap = (a: Action) => this.pulse.has(this.set.keys[a]);
    if (!this.enabled) return { ...IDLE, yaw: this.yaw, pitch: this.pitch };
    const s = this.stick, strong = Math.hypot(s.x, s.z) > 0.93 && s.z > 0.75;
    const { x, y } = this.sum();
    const way = { left: -x, right: x, down: y, up: -y }[this.last ?? 'down'];
    this.swipe = Math.max(0, this.swipe - 0.01);
    return {
      x: Math.max(-1, Math.min(1, Number(on('right')) - Number(on('left')) + s.x)),
      z: Math.max(-1, Math.min(1, Number(on('forward')) - Number(on('back')) + s.z)),
      yaw: this.yaw, pitch: this.pitch,
      sprint: on('sprint') || strong, crouch: on('crouch'), block: on('block'),
      jump: tap('jump'), dodge: tap('dodge'),
      attack: this.attack,
      charge: on('dawn') ? 'dawn' : on('gale') ? 'gale' : null,
      follow: Math.max(this.swipe, Math.min(1, way / 60)),
    };
  }
  /** 一個規則步驟用掉後，清除單次按鍵。 */
  used(): void { this.attack = null; this.pulse.clear(); }
}

function direction(x: number, y: number, min: number): Dir | null {
  if (Math.hypot(x, y) < min) return null;
  return Math.abs(x) > Math.abs(y) * 0.9 ? (x < 0 ? 'left' : 'right') : y > 0 ? 'down' : 'up';
}

function drag(el: HTMLElement, move: (dx: number, dy: number) => void, end: () => void, start?: () => void): void {
  let id = -1, x0 = 0, y0 = 0;
  el.addEventListener('pointerdown', (e) => {
    if (id >= 0) return;
    id = e.pointerId; x0 = e.clientX; y0 = e.clientY;
    el.setPointerCapture(id);
    el.classList.add('on');
    e.preventDefault();
    start?.();
  });
  el.addEventListener('pointermove', (e) => { if (e.pointerId === id) move(e.clientX - x0, e.clientY - y0); });
  const up = (e: PointerEvent) => { if (e.pointerId !== id) return; id = -1; el.classList.remove('on'); end(); };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
}
