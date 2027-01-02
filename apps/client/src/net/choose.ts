import type { Citizen, Resident, Town } from '@hengmu/core';
import type * as THREE from 'three';
import type { Controls } from '../game/controls.ts';
import type { Person } from '../town/person.ts';

/** 別的登環者在人群裡的樣子：外觀借用居民的組合，動作由網路決定。 */
export interface Guest { r: Resident; c: Citizen; /** 先不畫：貼到臉上、剛換地方，或你選擇不看。 */ hide: boolean; /** 這一格過了幾秒；你暫停時別人還在動。 */ dt: number; /** 人群擺好基本姿勢之後再加上去的動作。 */ after(p: Person, dt: number): void }
/** 連線需要知道的事，由城鎮畫面提供。 */
export interface Setting {
  town: Town; people: readonly Citizen[]; camera: THREE.PerspectiveCamera; input: Controls; /** 你現在站的地方（已補間）。 */ at: THREE.Vector3;
  /** 已經被玩家設成別的用途的按鍵。 */ taken(): readonly string[]; /** 電腦的表情鍵。 */ emote(): string; /** 拔著劍或倒下了。 */ state(): 'sword' | 'down' | null;
  guests(list: readonly Guest[]): void; busy(): boolean;
  note(text: string): void; sheet(title: string, nodes: HTMLElement[]): () => void;
  /** 自己伸出手。move 回傳世界座標。 */ hand(time: number, move: (t: number) => { r: THREE.Vector3; curl: number }): void;
}
/** 電腦的表情輪（按住 Z）要用的：做給別人看的動作，以及改名字、不看某人。手機用自己的「招呼」按鈕。 */
export interface Greet { /** 真的送給別人看的動作；這裡沒有的表情只有自己知道。 */ pick(m: 'wave' | 'nod' | 'point' | 'sit'): void; extra(): { key: string; text: string; go(): void }[] }
export interface Live { update(dt: number, live: boolean): void; show(on: boolean): void; readonly greet: Greet | null }
type Platform = { use?(name: string): Promise<unknown> };

/** 附近有沒有別人。單機時這裡什麼都不做，也不多載入任何東西。 */
export class Nearby {
  private live: Live | null = null; private tried = false; private on = true;
  /** 走進城裡之後才開始找連線；找的時候遊戲照常進行，找不到就是單機。 */
  begin(make: () => Setting): void {
    if (this.tried) return; this.tried = true;
    const server = local(new URLSearchParams(location.search).get('server')), platform = (globalThis as { claude?: Platform }).claude;
    if (!server && typeof platform?.use !== 'function') return;
    void (async () => {
      const room = server ? null : await platform!.use!('room'); if (!server && !room) return;
      const { join } = await import('./others.ts');
      this.live = await join(make(), server, room); this.live?.show(this.on);
    })().catch((e: unknown) => console.info('沒有連上別人，繼續單機。', e));
  }
  get greet(): Greet | null { return this.live?.greet ?? null; }
  update(dt: number, live: boolean): void { this.live?.update(dt, live); }
  show(on: boolean): void { this.on = on; this.live?.show(on); }
}
/** 只接受這台電腦上的伺服器；網址是別人可以給的，不能讓它把人帶到別處。 */
export function local(raw: string | null): string | null {
  try { const u = new URL(raw ?? ''); return ['ws:', 'http:'].includes(u.protocol) && ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname) ? `ws://${u.host}` : null; } catch { return null; }
}
