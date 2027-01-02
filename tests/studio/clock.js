// 在遊戲載入前注入。載入期間時間照常走；freeze() 之後，時鐘、計時器與亂數全部改由 pump() 推進，同樣的種子就得到同樣的結果。
(() => {
  const real = { now: performance.now.bind(performance), set: window.setTimeout.bind(window), clear: window.clearTimeout.bind(window), every: window.setInterval.bind(window), stop: window.clearInterval.bind(window) };
  const mulberry = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const S = (window.__studio = { real, frozen: false, t: 0, n: 0, list: [] });
  const DAY0 = Date.UTC(2027, 0, 1);
  Math.random = mulberry(1);
  // 遊戲的畫面迴圈不會自己跑，只有 pump() 叫它畫才畫
  window.requestAnimationFrame = () => ++S.n; window.cancelAnimationFrame = () => {};
  performance.now = () => (S.frozen ? S.t : real.now());
  Date.now = () => DAY0 + (S.frozen ? S.t : 0);
  const add = (f, ms, args, loop) => {
    const q = { id: 1e9 + ++S.n, f, ms: Math.max(0, Number(ms) || 0), args, loop, at: 0, h: 0 };
    if (S.frozen) q.at = S.t + q.ms; else q.h = (loop ? real.every : real.set)(() => { if (!loop) drop(q.id); f(...args); }, q.ms);
    S.list.push(q); return q.id;
  };
  const drop = (id) => { const i = S.list.findIndex((q) => q.id === id); if (i < 0) return; const q = S.list[i]; if (q.h) { real.clear(q.h); real.stop(q.h); } S.list.splice(i, 1); };
  window.setTimeout = (f, ms, ...args) => (typeof f === 'function' ? add(f, ms, args, false) : 0); window.setInterval = (f, ms, ...args) => add(f, ms, args, true);
  window.clearTimeout = window.clearInterval = (id) => drop(id);
  // 沒有真的滑鼠：鎖定的請求不回應，遊戲會照「無法鎖定」的方式繼續
  Element.prototype.requestPointerLock = () => new Promise(() => {});
  /** 停住時間。還在等的計時器從現在重新算起。 */
  S.freeze = (seed) => { for (const q of S.list) { real.clear(q.h); real.stop(q.h); q.h = 0; q.at = q.ms; } S.t = 0; S.frozen = true; Math.random = mulberry(seed >>> 0); };
  /** 時間往前走 dt 秒，先處理到期的計時器，再推進遊戲一格。 */
  S.pump = (dt) => {
    const to = S.t + dt * 1000;
    for (;;) { let b = null; for (const q of S.list) if (q.at <= to && (!b || q.at < b.at || (q.at === b.at && q.id < b.id))) b = q; if (!b) break; S.t = Math.max(S.t, b.at); if (b.loop) b.at += Math.max(1, b.ms); else S.list.splice(S.list.indexOf(b), 1); b.f(...b.args); }
    S.t = to; window.game.film(dt);
  };
})();
