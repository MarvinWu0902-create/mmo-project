// 在頁面裡代替玩家走動、看、記錄。只用遊戲原本的按鍵與滑鼠入口；座標、時間、天氣只在每一段開始時設定一次。
(() => {
  const S = window.__studio, { core, content } = window.HENGMU, TAU = Math.PI * 2;
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]), yawTo = (p, x, z) => Math.atan2(-(x - p[0]), -(z - p[2]));
  const NEAR = 60, GAP = 150, CONE = Math.PI / 3;
  const JOBS = content.JOB_NAMES, LANDS = core.LANDS;
  let T, W, seg, bot, held, log;

  // ---- 按鍵 ----
  const fire = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true, cancelable: true }));
  const hold = (code, on) => { if (on) { held.add(code); fire('keydown', code); } else if (held.delete(code)) fire('keyup', code); };
  const tap = (code) => { fire('keydown', code); fire('keyup', code); };
  const click = (button, down) => document.getElementById('stage').dispatchEvent(new MouseEvent(down ? 'mousedown' : 'mouseup', { button, bubbles: true }));
  const look = (yaw, pitch, dt, speed = 2.6) => { const i = T.input, a = wrap(yaw - i.yaw), b = pitch - i.pitch, m = speed * dt; i.turn(-Math.max(-m, Math.min(m, a)), -Math.max(-m, Math.min(m, b)), 1); return Math.abs(a); };
  const calmDown = () => { for (const k of [...held]) hold(k, false); click(2, false); };

  // ---- 看得到什麼 ----
  /** 從眼睛到目標的直線有沒有被地形、根、牆擋住。最後 skip 公尺是目標自己。 */
  function open(x, y, z, skip) {
    const e = T.eye, d = Math.hypot(x - e.x, y - e.y, z - e.z), step = d > 80 ? 3 : 1.2, n = Math.ceil(d / step), g = T.town.ground;
    for (let i = 1; i < n; i++) {
      const k = i / n; if ((1 - k) * d < skip) break;
      const a = e.x + (x - e.x) * k, b = e.y + (y - e.y) * k, c = e.z + (z - e.z) * k;
      if (b < g.map.land(a, c) - 0.05) return false;
      if (core.beyond(a, c) > 0) { if (core.field(a, b, c) < 0) return false; }
      else for (const s of g.near.at(a, c)) { if (Math.abs(b - s.y) < s.hy && g.inside(s, a, c, 0)) return false; }
    }
    return true;
  }
  /** 相對於視線的左右角度與上下角度。 */
  const angle = (x, y, z) => { const e = T.eye; return [wrap(Math.atan2(-(x - e.x), -(z - e.z)) - T.input.yaw), Math.atan2(y - e.y, Math.hypot(x - e.x, z - e.z)) - T.input.pitch]; };
  const framed = (x, y, z) => { const c = T.stage.camera, v = (c.fov * Math.PI) / 360, h = Math.atan(Math.tan(v) * c.aspect), [a, b] = angle(x, y, z); return Math.abs(a) < h && Math.abs(b) < v; };

  /** 60 公尺內可以互動的東西與生物。kind 是「種類」，同一種只算一次新事物。 */
  function things() {
    const out = [], e = T.eye, t = T.town, add = (kind, x, y, z, id, skip = 1.2) => { if (Math.hypot(x - e.x, z - e.z) < NEAR && framed(x, y, z) && open(x, y, z, skip)) out.push({ kind, x, y, z, id, d: Math.hypot(x - e.x, z - e.z) }); };
    for (const d of t.doors) add('門', d.mid[0], d.mid[1] + 1.05, d.mid[2], d.id, 1.6);
    for (const s of t.seats) if (!s.by) add('座位', s.pos[0], s.pos[1] + 0.3, s.pos[2], s.id, 1);
    for (const s of T.map.spots) if (s.kind === 'thing') add(content.DEEDS[s.use]?.name ?? s.use, s.pos[0], s.pos[1] + 0.3, s.pos[2], s.id, 2);
    for (const s of T.city.scenes) if (t.hour >= s.from && t.hour < s.to && t.rain <= 0.5) add(`街景:${s.kind}`, s.x, s.y + 0.8, s.z, s.id, 2);
    for (const r of t.residents) if (!r.away) { const c = T.who.get(r.id); add(c ? `居民:${JOBS[c.job] ?? c.job}` : `居民:${T.nameOf(r.id)}`, r.pos[0], r.pos[1] + r.life.tall * 0.84, r.pos[2], r.id, 0.6); }
    add('貓', T.cat.at.x, T.cat.at.y + 0.2, T.cat.at.z, 'cat', 0.6);
    for (const k of T.prowl.packs) for (const w of k.wolves) if (w.alive) add(w.name, w.pos[0], w.pos[1] + 0.7, w.pos[2], `wolf${w.id}`, 0.8);
    for (const g of T.outing.all) if (!T.outing.grains.has(g.id) && (g.kind !== 'glow' || T.air.night > 0.5)) add(`根粒:${g.kind}`, g.at[0], g.at[1] + 0.3, g.at[2], g.id, 0.8);
    for (const c of core.CIRCLES) for (const s of c.stones) add('石歌立石', s.x, s.y + 1.4, s.z, `song-${c.land}`, 1.2);
    for (const h of T.roamers.herds) for (const b of h.list) add(h.kind ? '岩羊群' : '風鬃群', b.x, (b.y ?? core.wild(b.x, b.z)) + 0.9, b.z, 'herd', 0.8);
    for (const b of T.roamers.rolls) add('滾甲獸', b.x, core.wild(b.x, b.z) + 0.4, b.z, 'roll', 0.8);
    for (const [name, list] of [['雞', T.fauna.hens], ['狗', T.fauna.dogs]]) for (const b of list) add(name, b.x, t.ground.map.land(b.x, b.z) + 0.4, b.z, name, 0.8);
    { const q = t.titan; add('馱山獸', q.x, q.y + 12, q.z, 'titan', 12); }
    { const h = T.happen.now; if (h) add(`路上的事:${content.ROAD[h.kind].name}`, h.x, t.ground.map.land(h.x, h.z) + 1, h.z, 'road', 1.5); }
    return out;
  }
  /** 有名字、遠遠認得出來的地方。top 是看它時對準的高度，r 是走到多近算去過。 */
  function marks() {
    const top = (x, z, r, y) => { let h = core.wild(x, z) + 3; for (let i = 0; i < 9; i++) { const a = (i / 8) * TAU, u = x + (i ? Math.cos(a) * r * 0.5 : 0), w = z + (i ? Math.sin(a) * r * 0.5 : 0); for (let q = h + 90; q > h; q -= 2) if (core.field(u, q, w) < 0) { h = q; break; } } return Math.max(h, y ?? -99); };
    const list = core.PLACES.filter((q) => q.x < 1200).map((q) => ({ name: q.name, x: q.x, y: top(q.x, q.z, q.r, q.y && q.y + 2), z: q.z, r: q.r }));
    for (const c of T.city.outland.camps) list.push({ name: c.name, x: c.x, y: core.wild(c.x, c.z) + 1.8, z: c.z, r: 8 });
    for (const c of core.CIRCLES) list.push({ name: `石歌:${LANDS[c.land]}`, x: c.x, y: core.wild(c.x, c.z) + 1.8, z: c.z, r: c.r + 3 });
    for (const m of T.city.landmarks) list.push({ name: m.name, x: m.x, y: m.y + 5, z: m.z, r: Math.max(m.w, m.d) / 2 + 4 });
    for (const r of T.city.rooms) { const d = T.town.doors.find((q) => q.id === (r.id === 'inn' ? 'front' : r.id)); if (d) list.push({ name: r.name, x: d.mid[0], y: d.mid[1] + 2, z: d.mid[2], r: 4 }); }
    return list;
  }
  const moving = () => { const out = [], t = T.town, h = T.happen.now; if (h) out.push({ name: `路上的事:${content.ROAD[h.kind].name}#${Math.round(h.seed)}`, x: h.x, y: t.ground.map.land(h.x, h.z) + 1.4, z: h.z, r: 6 }); out.push({ name: '馱山獸', x: t.titan.x, y: t.titan.y + 18, z: t.titan.z, r: 20 }); for (const k of T.prowl.packs) if (k.wolves.some((w) => w.alive)) out.push({ name: `狼群:${k.den.id}`, x: k.x, y: t.ground.map.land(k.x, k.z) + 1, z: k.z, r: 15 }); return out; };
  const seesMark = (m, far, cone) => { const d = Math.hypot(m.x - T.eye.x, m.z - T.eye.z); if (d > far) return -1; if (cone ? Math.abs(angle(m.x, m.y, m.z)[0]) > cone : Math.abs(angle(m.x, m.y, m.z)[0]) > Math.atan(Math.tan((T.stage.camera.fov * Math.PI) / 360) * T.stage.camera.aspect)) return -1; return open(m.x, m.y, m.z, Math.max(m.r, 4)) ? d : -1; };

  // ---- 走路 ----
  /** 往這個方向 far 公尺內走不走得過去：擋路的石頭、牆、陡坡、深水、世界邊緣。 */
  function free(p, yaw, far) {
    const g = T.town.ground, sx = -Math.sin(yaw), sz = -Math.cos(yaw); let [x, y, z] = p;
    for (let d = 1; d <= far; d++) {
      x += sx; z += sz; const h = T.prowl.floor(x, z, y);
      if (h - y > 0.95 || y - h > 5 || h < core.WATER - 0.9) return false;
      if (core.beyond(x, z) > 0) { if (core.field(x, h + 0.95, z) < 0.45 || Math.hypot(x - core.RING.x, z - core.RING.z) > core.RING.r - 20) return false; }
      const [u, w] = g.push(x, z, h, 1.62, 0.27); if (Math.hypot(u - x, w - z) > 0.08) return false;
      y = h;
    }
    return true;
  }
  /** 朝 want 走；擋住就往旁邊找最接近的空檔，繞的時候固定同一側。 */
  function steer(dt, want, fast = false) {
    const p = T.town.player, b = bot, rim = Math.hypot(p.pos[0] - core.RING.x, p.pos[2] - core.RING.z) > core.RING.r - 45;
    if (rim) log.edge ??= round(seg.t);   // 到了世界邊緣：固定同一側沿著邊走，不來回
    b.plan -= dt; b.stuckT += dt;
    if (b.stuckT > 2) { const d = flat(p.pos, b.was); b.was = [...p.pos]; b.stuckT = 0; if (d < 1) { log.stuck++; b.side *= -1; b.force = 1.6; } }
    b.force = Math.max(0, b.force - dt);
    if (b.plan <= 0) {
      b.plan = 0.25; b.yaw = want;
      if (b.force > 0) b.yaw = want + b.side * 1.7;
      else for (const o of [0, 0.35, 0.7, 1.1, 1.57, 2.1, 2.6, Math.PI]) { if (free(p.pos, want + o * b.side, 6)) { b.yaw = want + o * b.side; break; } if (o && o < 1.2 && !rim && free(p.pos, want - o * b.side, 6)) { b.side *= -1; b.yaw = want + o * b.side; break; } }
    }
    if (p.mode === 'climb') { tap('KeyC'); }
    look(b.yaw, -0.04, dt); hold('KeyW', true); hold('ShiftLeft', fast);
  }
  /** 看到沒碰過的東西就走過去，看著它、按一下互動鍵、把話聽完。回傳是否正在忙。 */
  function curious(dt, seen) {
    const b = bot, p = T.town.player;
    if (!b.goal && b.left > 0 && b.rest <= 0 && seen) {
      const q = seen.filter((o) => o.d < 7 && o.id && !/^(門|座位|根粒|雞|狗|鬃尾狼|馱山獸|滾甲獸|岩羊群|風鬃群|石歌)/.test(o.kind) && !b.tried.has(o.kind)).sort((a, c) => a.d - c.d)[0];
      if (q) { b.goal = q; b.busy = 0; b.used = false; b.tried.add(q.kind); }
    }
    b.rest -= dt; const q = b.goal; if (!q) return false;
    b.busy += dt; const r = T.town.residents.find((o) => o.id === q.id); if (r) { q.x = r.pos[0]; q.y = r.pos[1] + r.life.tall * 0.84; q.z = r.pos[2]; }
    const d = Math.hypot(q.x - p.pos[0], q.z - p.pos[2]); hold('ShiftLeft', false);
    look(yawTo(p.pos, q.x, q.z), Math.atan2(q.y - T.eye.y, Math.max(0.4, d)), dt, 3.5); hold('KeyW', !b.used && d > 1.5);
    if (!b.used && T.target?.id === q.id) { tap('KeyF'); b.used = true; b.left--; b.talk = 0; b.busy = 0; log.did.push({ t: round(seg.t), what: `${document.getElementById('use').textContent.replace(/\s+/g, ' ').trim()}（${q.kind}）` }); }
    if (b.used) { b.talk += dt; if (T.chat && b.talk > 2.2) { tap('KeyF'); b.talk = 0; } if (!T.chat && !T.motion && b.busy > 1.5) b.goal = null; }
    if (b.busy > (b.used ? 25 : 8)) b.goal = null;
    if (!b.goal) { b.rest = 2; if (T.chat) tap('KeyF'); }
    return !!b.goal;
  }

  const bots = {
    /** 第一次來的人：順著街道往最近的城門走，路上看到新東西就停下來碰一下；出城後往看得到的地標走。 */
    newcomer(dt, seen) {
      const t = T.town, b = bot, p = t.player;
      if (curious(dt, seen)) return;
      if (!t.outside && !b.out) {
        if (!b.path) { const g = t.ground, near = Object.entries(g.map.nodes).map(([k, q]) => [Math.hypot(q[0] - p.pos[0], q[1] - p.pos[2]), k]).sort((x, y) => x[0] - y[0]); for (const [, k] of near) { const all = [0, 1, 2, 3].map((i) => g.route(k, `g${i}`)).filter((r) => r.length); if (!all.length) continue; const len = (r) => r.reduce((s, n, i) => s + (i ? Math.hypot(g.map.nodes[n][0] - g.map.nodes[r[i - 1]][0], g.map.nodes[n][1] - g.map.nodes[r[i - 1]][1]) : 0), 0); b.path = all.sort((x, y) => len(x) - len(y))[0]; b.i = 0; break; } log.gate = core.GATES[Number(b.path.at(-1).slice(1))].name; }
        const n = t.ground.map.nodes, q = n[b.path[b.i]]; if (Math.hypot(q[0] - p.pos[0], q[1] - p.pos[2]) < 1.6 && b.i < b.path.length - 1) b.i++;
        const w = n[b.path[b.i]]; if (b.i === b.path.length - 1 && Math.hypot(w[0] - p.pos[0], w[1] - p.pos[2]) < 2) b.out = true;
        street(dt, w); return;
      }
      if (!b.left9 && t.outside) { b.left9 = true; log.outAt = round(seg.t); }
      b.pick = (b.pick ?? 0) - dt;
      if (b.pick <= 0) { b.pick = 6; const o = seg.marks.filter((m) => !log.been.has(m.name) && core.beyond(m.x, m.z) > 0).map((m) => [seesMark(m, 400, CONE), m]).filter((m) => m[0] > 0).sort((x, y) => x[0] - y[0])[0]; const g = core.GATES.find((k) => k.name === log.gate); b.want = o ? yawTo(p.pos, o[1].x, o[1].z) : b.want ?? Math.atan2(-g.out[0], -g.out[1]); if (!t.outside) b.want = Math.atan2(-g.out[0], -g.out[1]); }
      steer(dt, b.want);
    },
    /** 一直往同一個方向走，擋住才繞。走到世界邊緣就沿著邊走。 */
    straight(dt) { steer(dt, bot.want, T.prowl.foes > 0); },
    /** 原地轉一圈。 */
    turn(dt) { bot.want += (TAU / 16) * dt; look(bot.want, 0.02, dt, 4); },
    /** 走近狼窩，拔劍，揮砍到次數夠了為止。看到要咬下來就格擋。 */
    fight(dt) {
      const b = bot, a = T.prowl.arena, p = T.town.player.pos, all = T.prowl.packs.find((k) => k.den.id === seg.den).wolves.filter((w) => w.alive), q = all.map((w) => [flat(w.pos, p), w]).sort((x, y) => (Number(y[1].attacking) - Number(x[1].attacking)) * 5 + x[0] - y[0])[0];
      if (!q) { calmDown(); const k = core.DENS.find((d) => d.id === seg.den); if (flat([k.x, 0, k.z], p) > 48) steer(dt, yawTo(p, k.x, k.z)); return; }
      const [d, w] = q; if (!T.prowl.armed && d < 22 && b.rest <= 0) { tap('KeyR'); b.rest = 3; } b.rest -= dt;
      if (!T.prowl.armed) { steer(dt, yawTo(p, w.pos[0], w.pos[2])); return; }
      const off = look(yawTo(p, w.pos[0], w.pos[2]), d < 1.6 ? -0.38 : -0.24, dt, 7), hit = all.some((o) => { const k = o.state === 'bite' ? o.tell - o.t : o.state === 'crouch' ? o.tell - o.t + 0.24 : o.state === 'leap' ? 0.24 - o.t : 9; return k < 0.12 && k > -0.12; });
      if (hit !== b.guard) { b.guard = hit; click(2, hit); }
      hold('ShiftLeft', false); hold('KeyW', !hit && d > 1.7); hold('KeyS', !hit && d < 1); b.cool = (b.cool ?? 0) - dt;
      if (!hit && off < 0.35 && d < 2.3 && b.cool <= 0 && a.player.act === 'none' && a.player.stamina > 35 && log.fight.swing < seg.actions) { click(0, true); click(0, false); b.cool = 0.25; }
      if (log.fight.swing >= seg.actions && a.player.act === 'none') seg.done = true;
    },
    /** 做幾件會留在存檔裡的事：走出去、撿一顆根粒、走到有名字的地方，再站定。 */
    keepsake(dt) {
      const b = bot, o = T.outing;
      if (seg.t < 12) { steer(dt, bot.want); return; } calmDown();
      if (!b.grain) { const g = o.all.find((q) => q.kind === 'stone' && !o.grains.has(q.id)); b.grain = g; T.place([g.at[0] + 0.9, g.at[1], g.at[2] + 0.9], Math.PI / 4, -0.6); T.purse.coins += 7; T.purse.bag.ration = 2; T.keep(); }
      const s = o.spots(T.now).find((q) => q.id.startsWith(b.grain.id)); if (s && !b.took && seg.t > 14) { b.took = true; s.go(); }
      if (seg.t > 24 && !b.moved) { b.moved = true; const q = core.PLACES.find((k) => k.id === 'wind'), [x, z] = core.plain(q.x + 9, q.z); T.place([x, core.wild(x, z), z], 1.2, 0); }
    },
  };
  /** 街上：直接朝下一個路口走，卡住就往旁邊讓。 */
  function street(dt, w) { const b = bot, p = T.town.player.pos; b.stuckT += dt; if (b.stuckT > 1.5) { const d = flat(p, b.was); b.was = [...p]; b.stuckT = 0; if (d < 0.6) { log.stuck++; b.side *= -1; b.force = 0.9; } } b.force = Math.max(0, b.force - dt); look(yawTo(p, w[0], w[1]) + (b.force > 0 ? b.side * 1.1 : 0), 0, dt, 3.5); hold('KeyW', true); }

  // ---- 記錄 ----
  const round = (n, k = 1) => Math.round(n * 10 ** k) / 10 ** k;
  const fresh = (name) => { if (log.seen.has(name)) return; log.seen.add(name); log.news.push({ t: round(seg.t), name }); log.lastNew = seg.t; log.rowNew.push(name); };
  function scan() {
    const e = T.eye, p = T.town.player.pos, list = things();
    for (const q of list) fresh(q.kind);
    fresh(`地區:${T.streetAt()}`);
    let goal = 0;
    for (const m of [...seg.marks, ...moving()]) {
      if (Math.hypot(m.x - p[0], m.z - p[2]) < m.r + 1) { if (!log.been.has(m.name)) { log.been.add(m.name); if (seg.t > 0) log.reached.push(m.name); } }
      const d = seesMark(m, GAP, CONE); if (d < 0) continue;
      if (d < NEAR && !m.name.includes('#') && !m.name.startsWith('狼群') && framed(m.x, Math.min(m.y, e.y + 2), m.z)) fresh(`地名:${m.name}`);
      if (!log.been.has(m.name)) { goal++; log.lures.add(m.name); }
    }
    log.scans++; if (!goal) log.gap++;
    // 走了多遠都沒有可以互動的東西
    const moved = Math.min(flat(p, log.at), 8); log.at = [...p]; log.walked += moved;
    log.empty = list.length ? 0 : log.empty + moved; log.emptyMax = Math.max(log.emptyMax, log.empty);
    return list;
  }
  function row(list) {
    const t = T.town, p = t.player, a = T.prowl.arena.player, n = {}; for (const q of list) n[q.kind] = (n[q.kind] ?? 0) + 1;
    const far = T.stage.scene.fog?.far ?? 700, marks = [...seg.marks, ...moving()].map((m) => [seesMark(m, m.y > 200 ? 9e3 : far), m]).filter(([d]) => d > NEAR).sort((x, y) => x[0] - y[0]).slice(0, 4);
    const text = (id) => { const q = document.getElementById(id); return q.hidden ? '' : q.textContent.replace(/\s+/g, ' ').trim(); };
    log.rows.push({ seg: seg.name, t: round(seg.t), hour: round(t.hour, 2), weather: t.weather, x: round(p.pos[0]), y: round(p.pos[1]), z: round(p.pos[2]), area: T.streetAt(), mode: T.prowl.armed ? 'armed' : p.mode, near: Object.entries(n).map(([k, c]) => (c > 1 ? `${k}×${c}` : k)).join('；'), far: marks.map(([d, m]) => `${m.name.split('#')[0]} ${Math.round(d)}m`).join('；'), tip: [game.hints.text, text('use'), text('say') && `${text('who')}：${text('words')}`].filter(Boolean).join('｜'), stamina: Math.round(T.prowl.armed ? a.stamina : p.stamina * 100), hp: Math.round(a.hp), since: round(seg.t - log.lastNew), fresh: log.rowNew.join('；') });
    log.rowNew = [];
  }

  /** 換到這一段的起點，重新開始記錄。 */
  S.begin = (s, seed) => {
    T = game.town; W ??= wrapRules(); held = new Set(); seg = { ...s, t: 0, k: 0, marks: marks(), done: false };
    const q = new core.Rng(seed * 131 + 7), p = T.town.player;
    log = { rows: [], news: [], seen: new Set(), been: new Set(), reached: [], lures: new Set(), rowNew: [], did: [], lastNew: 0, scans: 0, gap: 0, walked: 0, empty: 0, emptyMax: 0, stuck: 0, died: 0, at: [0, 0, 0], fight: { swing: 0, hit: 0, kill: 0, parry: 0, hurt: 0 } };
    if (s.hour !== undefined) { T.setHour(s.hour); T.setWeather(s.weather); const t = T.town; t.rain = t.wet = s.weather === 'rain' ? 1 : 0; t.fog = s.weather === 'fog' ? 1 : 0; t.wind = s.weather === 'wind' ? 1 : 0.28; }
    if (s.gate !== undefined) T.toGate(s.gate);
    if (s.at) T.place([s.at[0], T.prowl.floor(s.at[0], s.at[1], 400), s.at[1]], 0, 0.02);
    if (s.den) { const d = core.DENS.find((k) => k.id === s.den); let at = null; for (let i = 0; i < 24 && !at; i++) { const a = (i / 24) * TAU, x = d.x + Math.cos(a) * s.from, z = d.z + Math.sin(a) * s.from, y = core.wild(x, z); if (core.beyond(x, z) > 5 && free([x, y, z], yawTo([x, 0, z], d.x, d.z), 20)) at = [x, y, z]; } T.place(at ?? [d.x, core.wild(d.x, d.z), d.z + s.from], 0, 0); T.input.yaw = yawTo(p.pos, d.x, d.z); }
    T.prowl.arena.revive(100);
    bot = { side: q.next() < 0.5 ? -1 : 1, want: T.input.yaw + (s.bot === 'straight' ? (q.next() - 0.5) * 0.35 : 0), yaw: T.input.yaw, plan: 0, stuckT: 0, was: [...p.pos], force: 0, left: s.curious ?? 0, rest: 1.5, tried: new Set(), goal: null };
    log.at = [...p.pos]; seg.marks.forEach((m) => { if (Math.hypot(m.x - p.pos[0], m.z - p.pos[2]) < m.r + 1) log.been.add(m.name); });
    S.quiet(true); S.pump(1 / 60); row(scan());
  };
  /** 包住規則的每一步，量真實耗時，也數戰鬥事件。 */
  function wrapRules() {
    const cost = [], t = T.town, step = t.step.bind(t), prowl = T.prowl.step.bind(T.prowl), happen = T.happen.step.bind(T.happen); let now = 0;
    t.step = (d, i) => { const a = S.real.now(), r = step(d, i); now = S.real.now() - a; return r; };
    T.prowl.step = (d, i) => { const a = S.real.now(), r = prowl(d, i); now += S.real.now() - a; for (const e of r) { if (e.type in log.fight) log.fight[e.type]++; if (e.type === 'dead') log.died++; } return r; };
    T.happen.step = (d) => { const a = S.real.now(); happen(d); now += S.real.now() - a; if (cost.length < 2e5) cost.push(now); };
    const birds = T.roamers.coveys, fly = birds.step.bind(birds); birds.step = (...a) => { const r = fly(...a); for (const c of r) if (seg.t > 0) fresh(`驚起的鳥:${c.kind}`); return r; };
    const st = T.stage, draw = st.draw.bind(st); let last = null, quiet = false;
    st.draw = (...a) => { last = a; st.camera.updateMatrixWorld(); if (!quiet) draw(...a); };
    S.quiet = (v) => { quiet = v; };
    /** 真的畫一次，回傳這一張的繪製次數與三角面（含影子）。 */
    S.paint = () => { const g = st.renderer; g.shadowMap.needsUpdate = true; draw(...last); return { calls: g.info.render.calls, triangles: g.info.render.triangles }; };
    return { cost };
  }
  /** 往前推進到 until 秒；遇到段落結束就停。 */
  S.run = (until) => {
    const dt = seg.bot === 'fight' ? 1 / 60 : 1 / 30; let seen = null;
    while (seg.t < until - 1e-6 && !seg.done) {
      if (game.phase !== 'play') throw new Error(`遊戲停在 ${game.phase}（${game.why}）`);
      if (game.reading) fire('keydown', 'Escape');
      for (const k of held) fire('keydown', k);
      if (T.down) calmDown(); else bots[seg.bot](dt, seen); seen = null;
      S.pump(dt); seg.k++; seg.t = seg.k * dt;
      const every = (sec) => seg.k % Math.round(sec / dt) === 0;
      if (every(0.5)) { seen = scan(); if (every(15)) row(seen); }
    }
    return { t: seg.t, done: seg.done || seg.t >= seg.seconds - 1e-6 };
  };
  S.end = () => { calmDown(); if (log.rows.at(-1).t !== round(seg.t)) row(scan()); return { ...log, seen: [...log.seen], been: undefined, lures: [...log.lures], seconds: round(seg.t) }; };
  S.cost = () => W.cost; S.now = () => seg.t; S.swinging = () => T.prowl.arena.player.act === 'swing';
  /** 存檔前後要一樣的東西。 */
  S.snapshot = () => {
    T = game.town; const t = T.town, o = T.outing, s = [...Object.keys(localStorage)].filter((k) => k.startsWith('hengmu')).sort();
    return { 第幾天: t.day, 時刻: t.hour, 天氣: t.weather, 雨: t.rain, 霧: t.fog, 位置: [...t.player.pos], 面向: wrap(T.input.yaw), 血量: T.prowl.arena.player.hp, 銅葉: T.purse.coins, 包裹: T.purse.bag, 交情: T.purse.bond, 認識: T.purse.met, 做過的事: [...T.done].sort(), 根粒: [...o.grains].sort(), 地名: [...o.places].sort(), 手記: [...o.notes], 教過的: [...o.told].sort(), 熟練: o.crafts.sum, 石歌: [...o.songs.done], 看過的地圖格: [...o.seen].reduce((a, b) => a + b, 0), 狼群: T.prowl.memory, 委託: T.parcel ?? null, 存檔鍵: s };
  };
})();
