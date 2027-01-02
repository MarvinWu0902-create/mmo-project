import { callName, Gate, hash, leapt, packSnap, readName, readPose, toWire, unpack, type Pose } from '@hengmu/net';

/** 看得到多遠、走到多遠才算離開、一次最多看幾個人。 */
export const VIEW = 130, LEAVE = 145, MOST = 40;
interface One { num: number; name: string; pose: Pose | null; bytes: Uint8Array; /** 每收下一筆就加一。 */ turn: number; gate: Gate; cards: Gate; leaps: Gate; /** 正在看著誰，以及看到他的第幾次更新；名字改過幾次。 */ sees: Map<string, { turn: number; called: number }>; called: number; away: boolean }
export interface View { bytes: Uint8Array | null; /** 要先告訴他的名字。 */ cards: [number, string][]; out: number[] }
/** 誰在哪裡、誰看得到誰。這一版的位置由客戶端回報，這裡只檢查格式、頻率與速度，還不是權威。不碰網路，可以單獨測試。 */
export class World {
  readonly people = new Map<string, One>(); tick = 0; private next = 0;
  readonly count = { got: 0, bad: 0, flood: 0, fast: 0 };
  join(key: string, name: unknown): number {
    const used = new Set([...this.people.values()].map((p) => p.num)); do this.next = (this.next % 65535) + 1; while (used.has(this.next));
    this.people.set(key, { num: this.next, name: readName(name) ?? callName(hash(key)), pose: null, bytes: new Uint8Array(), turn: 0, gate: new Gate(30, 60), cards: new Gate(0.5, 4), leaps: new Gate(0.2, 4), sees: new Map(), called: 1, away: false });
    return this.next;
  }
  leave(key: string): void { this.people.delete(key); }
  /** 斷線的人留著位子，但別人先看不到他；接回來時重新告訴他周圍有誰。 */
  away(key: string, on: boolean): void { const p = this.people.get(key); if (!p) return; p.away = on; if (!on) p.sees.clear(); }
  card(key: string, raw: unknown): void { const p = this.people.get(key); if (!p || !p.cards.pass(this.ms)) return; const name = readName(raw); if (name && name !== p.name) { p.name = name; p.called++; } }
  private get ms(): number { return this.tick * 50; }
  /** 回傳 kick 表示這個人一直送壞資料，應該請他離開。 */
  pose(key: string, raw: unknown): 'ok' | 'drop' | 'kick' {
    const p = this.people.get(key); if (!p) return 'drop';
    if (!p.gate.pass(this.ms)) { this.count.flood++; return p.gate.shut ? 'kick' : 'drop'; }
    const q = raw instanceof Uint8Array && unpack(raw) ? readPose(raw) : null; p.gate.mark(!!q);
    if (!q) { this.count.bad++; return p.gate.shut ? 'kick' : 'drop'; }
    if (p.pose && q.n <= p.pose.n) return 'drop';
    // 風井與試玩捷徑會讓人一下子到很遠的地方，所以偶爾可以，一直這樣就不收
    if (p.pose && leapt(p.pose, q) && !p.leaps.pass(this.ms)) { this.count.fast++; return 'drop'; }
    // 只有步數變、樣子沒變，就不必再告訴別人
    const same = !!p.pose && toWire({ ...p.pose, n: 0 }).join() === toWire({ ...q, n: 0 }).join();
    p.pose = q; this.count.got++; if (!same) { p.bytes = new Uint8Array(raw as Uint8Array); p.turn++; } return 'ok';
  }
  /** 這一刻要送給他的東西：只送進出視野的人，以及動過的人。 */
  view(key: string): View {
    const me = this.people.get(key), none: View = { bytes: null, cards: [], out: [] }; if (!me?.pose || me.away) return none;
    const at = me.pose, near: { k: string; p: One; d: number }[] = [];
    for (const [k, p] of this.people) { if (k === key || !p.pose || p.away) continue; const d = Math.hypot(p.pose.x - at.x, p.pose.z - at.z), old = me.sees.has(k); if (d < (old ? LEAVE : VIEW)) near.push({ k, p, d: old ? d * 0.85 : d }); }
    if (near.length > MOST) { near.sort((a, b) => a.d - b.d); near.length = MOST; }
    const now = new Set(near.map((q) => q.k)), list: { id: number; pose: Uint8Array }[] = [];
    for (const [k, s] of me.sees) if (!now.has(k)) { me.sees.delete(k); none.out.push(this.people.get(k)?.num ?? this.lost.get(s) ?? 0); }
    for (const { k, p } of near) {
      let s = me.sees.get(k); if (!s) { me.sees.set(k, (s = { turn: 0, called: 0 })); this.lost.set(s, p.num); }
      if (s.called !== p.called) { s.called = p.called; none.cards.push([p.num, p.name]); }
      if (s.turn !== p.turn) { s.turn = p.turn; list.push({ id: p.num, pose: p.bytes }); }
    }
    if (list.length) none.bytes = packSnap(this.tick, me.pose.n, list);
    return none;
  }
  /** 已經離線的人當初的編號，要通知看過他的人。 */
  private readonly lost = new WeakMap<object, number>();
}
