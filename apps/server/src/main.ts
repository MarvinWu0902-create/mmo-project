// 本機多人伺服器：npm run server。預設只聽本機，PORT 可改埠。
import { Room, Server, type Client } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { World } from './world.ts';

const PORT = Number(process.env.PORT ?? 5372), HOST = process.env.HOST ?? '127.0.0.1', SEATS = 100;
const world = new World();
let sent = 0, late = 0, worst = 0;

class Plaza extends Room {
  override onCreate(): void {
    this.maxClients = SEATS; this.autoDispose = false; this.patchRate = null; this.maxMessagesPerSecond = 60;
    this.onMessageBytes('p', (c: Client, b: Uint8Array) => { if (world.pose(c.sessionId, b) === 'kick') c.leave(4001); });
    this.onMessage('name', (c: Client, raw: unknown) => world.card(c.sessionId, raw));
    let was = performance.now();
    this.clock.setInterval(() => {
      const t = performance.now(); late = Math.max(late, t - was - 50); was = t; world.tick++;
      for (const c of this.clients) { const v = world.view(c.sessionId); if (v.out.length) c.send('out', v.out); if (v.cards.length) c.send('who', v.cards); if (v.bytes) { c.sendBytes('s', v.bytes); sent += v.bytes.byteLength; } }
      worst = Math.max(worst, performance.now() - t);
    }, 50);
  }
  override onJoin(c: Client, o?: { name?: unknown }): void { c.send('hi', { id: world.join(c.sessionId, o?.name) }); }
  // 網路閃斷時座位留 20 秒
  override async onDrop(c: Client): Promise<void> { world.away(c.sessionId, true); await this.allowReconnection(c, 20).catch(() => {}); }
  override onReconnect(c: Client): void { world.away(c.sessionId, false); }
  override onLeave(c: Client): void { world.leave(c.sessionId); }
}
const server = new Server({ transport: new WebSocketTransport({ maxPayload: 4096, perMessageDeflate: false }), greet: false });
server.define('plaza', Plaza);
await server.listen(PORT, HOST);
console.log(`伺服器已開：ws://${HOST}:${PORT}，最多 ${SEATS} 人。遊戲網址加上 ?server=ws://${HOST}:${PORT} 就會連進來。`);
let cpu = process.cpuUsage(), t0 = performance.now();
setInterval(() => {
  const c = process.cpuUsage(cpu), s = (performance.now() - t0) / 1000; cpu = process.cpuUsage(); t0 = performance.now();
  if (world.people.size) console.log(JSON.stringify({ 人數: world.people.size, 處理器百分比: +((c.user + c.system) / 1e4 / s).toFixed(1), 記憶體MB: Math.round(process.memoryUsage().rss / 1e6), 每人每秒KB: +(sent / 1000 / s / world.people.size).toFixed(2), 最慢一輪ms: +worst.toFixed(1), 最晚ms: Math.round(late), ...world.count }));
  sent = late = worst = 0;
}, 30000).unref();
