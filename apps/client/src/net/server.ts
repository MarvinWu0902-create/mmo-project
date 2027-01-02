// 唯一碰得到 Colyseus 的客戶端檔案；只用房間、重連與二進位訊息。
import { Client } from '@colyseus/sdk';
import { pack, PACE, readSnap, toWire, type Dial } from '@hengmu/net';

export const dialServer = (url: string, name: () => string): Dial => async (ears) => {
  let room = await new Client(url).joinOrCreate('plaza', { name: name() }), over = false, up = true;
  const hook = (): void => {
    // 剛連上就斷也要自動重連；斷線期間的舊位置接回來也沒用，不排隊
    room.reconnection.minUptime = 0; room.reconnection.maxEnqueuedMessages = 0; up = true;
    room.onMessage('hi', () => {});
    room.onMessage('who', (list: unknown) => { if (Array.isArray(list)) for (const q of list.slice(0, 100)) if (Array.isArray(q) && Number.isInteger(q[0])) ears.card(String(q[0]), q[1]); });
    room.onMessage('out', (list: unknown) => { if (Array.isArray(list)) for (const id of list.slice(0, 200)) if (Number.isInteger(id)) ears.gone(String(id)); });
    room.onMessage('s', (raw: unknown) => { const s = readSnap(raw); if (s) for (const q of s.list) ears.pose(String(q.id), q.pose); });
    room.onDrop(() => { up = false; }); room.onReconnect(() => { up = true; }); room.onError((code, text) => console.info('伺服器', code, text));
    room.onLeave(() => { up = false; ears.lost(); if (!over) again(0); });
  };
  const WAIT = [3, 8, 20, 45];
  const again = (k: number): void => { if (over || k >= WAIT.length) return; setTimeout(() => { if (over) return; new Client(url).joinOrCreate('plaza', { name: name() }).then((r) => { room = r; hook(); }).catch(() => again(k + 1)); }, WAIT[k]! * 1000); };
  hook();
  return {
    kind: 'server', ...PACE.server,
    pose(p) { if (up) room.sendBytes('p', pack(toWire(p))); },
    card(n) { if (up) room.send('name', n); },
    close() { over = true; void room.leave(); },
  };
};
