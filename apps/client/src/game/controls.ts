import { IDLE, SKILLS, type Dir, type Input, type SkillId } from '@hengmu/core';
import type { Action, Settings } from './settings.ts';

/** 鍵鼠與觸控共用同一份輸入。 */
export class Controls {
  yaw = 0; pitch = -0.16;
  enabled = false;
  touch = matchMedia('(pointer: coarse)').matches;
  private readonly down = new Set<string>();
  private readonly pulse = new Set<string>();
  private attack: Dir | null = null;
  private moved: { t: number; x: number; y: number }[] = [];
  private flip = false;
  private last: Dir | null = null;
  private swipe = 0;
  private readonly stick = { x: 0, z: 0 };
  private readonly held = new Set<string>();
  /** 有視窗開著：滑鼠放開了，只剩走動的鍵有用，左鍵不揮劍。 */
  paper = false;
  /** 按住表情鍵時，滑鼠的移動拿去選方向，不轉頭。 */
  steer: ((x: number, y: number) => void) | null = null;
  /** 視窗開著時點了世界；轉動滾輪。 */
  onWorld: () => void = () => {}; onWheel: (dir: number) => void = () => {};
  private dragging = false;

  constructor(private readonly canvas: HTMLCanvasElement, private readonly set: Settings) {
    addEventListener('keydown', (e) => {
      if (!this.enabled || typing(e.target)) return;
      if (this.paper) { if (!e.repeat && WALK.some((a) => this.set.keys[a] === e.code)) this.down.add(e.code); return; }
      if (Object.values(this.set.keys).includes(e.code) || e.code in ARROWS) e.preventDefault();
      if (!e.repeat) this.press(e.code);
      // 剛才沒鎖上：下一個按鍵就再試，不必特地去點畫面
      if (!this.locked && e.code !== 'Escape') this.lock();
    });
    addEventListener('keyup', (e) => this.down.delete(e.code));
    document.addEventListener('pointerlockchange', () => this.changed());
    document.addEventListener('pointerlockerror', () => { this.asking = false; });
    addEventListener('blur', () => this.clear());
    addEventListener('mousedown', (e) => {
      if (!this.enabled || this.touch || (e.target as HTMLElement).closest('button, dialog, .paper, #ribbons')) return;
      if (this.paper) { if (e.button === 2) this.dragging = true; else this.onWorld(); return; }
      if (e.button === 0) this.hit(this.recent());
      this.press(`Mouse${e.button}`);
      if (!this.locked) { this.dragging = true; this.lock(); }
    });
    addEventListener('mouseup', (e) => { this.down.delete(`Mouse${e.button}`); this.dragging = false; });
    addEventListener('contextmenu', (e) => { if (this.enabled) e.preventDefault(); });
    addEventListener('wheel', (e) => { if (this.enabled && !this.paper && !this.touch && e.deltaY) this.onWheel(Math.sign(e.deltaY)); }, { passive: true });
    addEventListener('mousemove', (e) => {
      if (!this.enabled || this.touch || !(this.locked || this.dragging)) return;
      // 少數瀏覽器在鎖定瞬間會回報極大的位移
      if (Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return;
      if (this.steer) this.steer(e.movementX, e.movementY); else this.turn(e.movementX, e.movementY, 0.0021);
    });
  }

  get locked(): boolean { return document.pointerLockElement === this.canvas; }
  // 滑鼠鎖定：want 為遊戲想要的狀態，asking 為請求還在路上，leaving 為遊戲自己正在放開。
  // 瀏覽器的通知可能晚到或合併，所以只有「想要鎖著、也沒有在處理」卻被放開時，才是玩家按了 Esc。
  private want = false; private asking = false; private leaving = false;
  /** 玩家自己放開滑鼠。 */
  onLost: () => void = () => {};
  lock(): void {
    if (this.touch) return;
    this.want = true;
    if (!this.locked && !this.asking && !this.leaving) this.ask();
  }
  unlock(): void {
    this.want = false;
    // 還在放開的路上就不要再放一次：瀏覽器會當成玩家自己按了 Esc，之後就不准鎖回來
    if (this.locked && !this.leaving) { this.leaving = true; document.exitPointerLock(); }
  }
  private ask(): void {
    this.asking = true;
    const fail = () => { this.asking = false; };   // 無法鎖定時改用按住拖曳轉向
    // 畫面慢的時候，「鎖上了」的通知會跟下一次放開的通知併成一個，所以以承諾為準；舊瀏覽器沒有承諾，就等通知
    try { const r = this.canvas.requestPointerLock() as Promise<void> | undefined; r?.then(() => { this.asking = false; if (!this.want) this.unlock(); }, fail); } catch { fail(); }
  }
  private changed(): void {
    if (this.locked) { this.asking = false; if (!this.want) this.unlock(); return; }
    if (this.leaving) { this.leaving = false; if (this.want && !this.asking) this.ask(); return; }
    if (this.want && !this.asking) { this.want = false; this.onLost(); }
  }
  clear(): void { for (const f of drags) f(); this.down.clear(); this.pulse.clear(); this.held.clear(); for (const b of document.querySelectorAll('[data-toggle]')) { b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); } this.stick.x = this.stick.z = 0; this.attack = null; this.dragging = false; }

  /** 手機的蹲是切換的；爬牆或滑翔時點它只算一下，不會一直蹲著。 */
  rise(): void { if (!this.held.delete('crouch')) return; for (const b of document.querySelectorAll('[data-toggle=crouch]')) { b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); } }

  private press(code: string): void { this.down.add(code); this.pulse.add(code); }

  turn(x: number, y: number, k: number): void {
    const s = (k * this.set.look) / 100;
    this.yaw -= x * s;
    this.pitch = Math.max(-1.22, Math.min(1.35, this.pitch - y * s));
    const now = performance.now();
    this.moved.push({ t: now, x, y });
    this.moved = this.moved.filter((m) => now - m.t < 130);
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
    if (this.touch) this.swipe = 0.6;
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
    // 蹲是切換的：手指還要忙著走路和看
    for (const b of document.querySelectorAll<HTMLElement>('[data-toggle]')) b.addEventListener('pointerdown', (e) => { e.preventDefault(); const a = b.dataset.toggle as Action, on = !this.held.has(a); if (on) this.held.add(a); else this.held.delete(a); for (const q of document.querySelectorAll(`[data-toggle="${a}"]`)) { q.classList.toggle('on', on); q.setAttribute('aria-pressed', String(on)); } });
    for (const b of document.querySelectorAll<HTMLElement>('[data-hold]')) {
      const a = b.dataset.hold as Action;
      drag(b, () => {}, () => this.held.delete(a), () => { this.held.add(a); this.pulse.add(this.set.keys[a] ?? a); });
    }
  }

  read(): Input {
    const taken = Object.values(this.set.keys), on = (a: Action) => this.down.has(this.set.keys[a]) || this.held.has(a) || Object.entries(ARROWS).some(([k, q]) => q === a && this.down.has(k) && !taken.includes(k));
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
      charge: this.art(on),
      follow: Math.max(this.swipe, Math.min(1, way / 60)),
    };
  }
  /** 按住的是哪一招：手機是按鈕，電腦是 1 到 4 那一格放的招。 */
  private art(on: (a: Action) => boolean): SkillId | null {
    for (const id of Object.keys(SKILLS) as SkillId[]) if (this.held.has(id) || ART.some((a, i) => this.set.arts[i] === id && on(a))) return id;
    return null;
  }
  /** 街角用的輸入：走動，以及是否按了互動。滑鼠左鍵也算。 */
  stroll(): { x: number; z: number; yaw: number; pitch: number; sprint: boolean; crouch: boolean; jump: boolean; use: boolean; /** 只算互動鍵，不算左鍵。 */ key: boolean; draw: boolean } {
    const r = this.read();
    return { x: r.x, z: r.z, yaw: this.yaw, pitch: this.pitch, sprint: r.sprint, crouch: r.crouch, jump: r.jump || (r.dodge && this.set.keys.dodge === 'Space'), use: this.attack !== null || this.pulse.has(this.set.keys.use), key: this.pulse.has(this.set.keys.use), draw: this.pulse.has(this.set.keys.draw) };
  }
  /** 放開切換鍵：被撲上來時會自動站起來。 */
  release(a: Action): void { this.held.delete(a); for (const b of document.querySelectorAll(`[data-toggle="${a}"]`)) { b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); } }
  /** 這個動作的鍵現在按著嗎。 */
  holds(a: Action): boolean { return this.down.has(this.set.keys[a]); }
  /** 一個規則步驟用掉後，清除單次按鍵。 */
  used(): void { this.attack = null; this.pulse.clear(); }
}

function direction(x: number, y: number, min: number): Dir | null {
  if (Math.hypot(x, y) < min) return null;
  return Math.abs(x) > Math.abs(y) * 0.9 ? (x < 0 ? 'left' : 'right') : y > 0 ? 'down' : 'up';
}

/** 方向鍵也能走路，除非玩家把它改成別的用途。 */
const ARROWS: Record<string, Action> = { ArrowUp: 'forward', ArrowDown: 'back', ArrowLeft: 'left', ArrowRight: 'right' };

const WALK: Action[] = ['forward', 'back', 'left', 'right', 'sprint'], ART = ['art1', 'art2', 'art3', 'art4'] as const;
/** 正在打字的時候，鍵盤是拿來寫字的。 */
export const typing = (t: EventTarget | null): boolean => t instanceof HTMLTextAreaElement || (t instanceof HTMLInputElement && t.type === 'text');

/** 手指一碰就有反應的按鈕。用 click 的話，另一隻手按著搖桿時瀏覽器不會送出；滑鼠、鍵盤與輔助工具仍然走 click。 */
export function press(el: HTMLElement, go: () => void): void {
  let last = -1e9;
  el.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') return; last = performance.now(); go(); });
  // 不讓瀏覽器再補一次 click，否則會點到剛打開的面板
  el.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  el.addEventListener('click', (e) => { if (e.isTrusted && performance.now() - last < 700) return; go(); });
}
/** 選單與面板裡的按鈕：第二根手指的點按，瀏覽器不會送出 click，這裡補上。 */
export function secondFinger(): void {
  const from = new Map<number, HTMLElement>();
  addEventListener('pointerdown', (e) => { const b = (e.target as HTMLElement).closest?.<HTMLElement>('#menu button, #page button'); if (!e.isPrimary && e.pointerType !== 'mouse' && b) from.set(e.pointerId, b); }, true);
  addEventListener('pointercancel', (e) => from.delete(e.pointerId), true);
  addEventListener('pointerup', (e) => { const b = from.get(e.pointerId); from.delete(e.pointerId); if (b && document.elementFromPoint(e.clientX, e.clientY)?.closest('button') === b) b.click(); }, true);
}

/** 面板打開或暫停時，把按住的東西全部放開。 */
const drags: (() => void)[] = [];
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
  drags.push(() => { if (id < 0) return; id = -1; el.classList.remove('on'); end(); });
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
}
