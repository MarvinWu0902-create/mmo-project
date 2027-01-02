import { PACE, toWire, type Dial } from '@hengmu/net';

/** 試玩頁 room 能力裡用到的部分（平台文件 runtime 0.2.114）。頁面要宣告 capabilities: { room: {} }，不需要開任何 topic；這裡只做共在，不傳任何物品或輸贏。 */
interface Peer { peer: string; isMe: boolean; sameTab: boolean; kind: string; presence: Readonly<Record<string, unknown>> }
interface Change { peers: readonly Peer[]; joined: readonly Peer[]; left: readonly Peer[]; updated: readonly Peer[] }
export interface Room { presence(patch: Record<string, unknown>): Promise<void>; peers(): readonly Peer[]; onPeers(run: (c: Change) => void, lost?: (e: unknown) => void): () => void; onConnection(run: (on: boolean) => void, lost?: (e: unknown) => void): () => void }
/** 斷線多久才當作真的斷了；平台平常會短暫重連。 */
const PATIENCE = 4000;
/** 我們放在 presence 裡的兩欄：p 是位置，nm 是名字。 */
export const dialRoom = (room: Room): Dial => async (ears) => {
  let over = false, dark: ReturnType<typeof setTimeout> | undefined, off: (() => void)[] = []; const names = new Map<string, unknown>();
  const quiet = (e: unknown): void => { if (!over) console.debug('presence', e); };
  const end = (): void => { if (over) return; over = true; clearTimeout(dark); for (const f of off) f(); ears.lost(); };
  const hear = (list: readonly Peer[]): void => {
    for (const q of list) {
      // 身分只看平台蓋的 peer；自己這一頁與 Claude 的連線不算人
      if (q.sameTab || q.kind !== 'viewer' || !q.presence || q.presence.p === undefined) continue;
      if (!names.has(q.peer) || names.get(q.peer) !== q.presence.nm) { names.set(q.peer, q.presence.nm); ears.card(q.peer, q.presence.nm, q.isMe); }
      ears.pose(q.peer, q.presence.p);
    }
  };
  const bye = (id: string): void => { names.delete(id); ears.gone(id); };
  off = [
    room.onPeers((c) => { if (over) return; for (const q of c.left) bye(q.peer); hear(c.joined); hear(c.updated); }, end),
    room.onConnection((on) => { clearTimeout(dark); if (over) return; if (on) { if (!names.size) hear(room.peers()); } else dark = setTimeout(() => { for (const id of [...names.keys()]) bye(id); }, PATIENCE); }, end),
  ];
  return {
    kind: 'room', ...PACE.room,
    pose(p) { if (!over) room.presence({ p: toWire(p) }).catch(quiet); },
    card(name) { if (!over) room.presence({ nm: name }).catch(quiet); },
    close() { if (over) return; over = true; clearTimeout(dark); for (const f of off) f(); room.presence({ p: null, nm: null }).catch(quiet); },
  };
};
