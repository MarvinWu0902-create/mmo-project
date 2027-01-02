/** 玩家設定，存在自己的瀏覽器裡；讀寫失敗時使用預設值。 */
export const ACTIONS = {
  forward: '前進', back: '後退', left: '向左', right: '向右', sprint: '跑', jump: '跳、開葉翼', crouch: '蹲、放手', dodge: '閃避', block: '格擋', use: '互動', draw: '拔劍或收劍',
  art1: '劍技一', art2: '劍技二', art3: '劍技三', art4: '劍技四', item5: '隨身一', item6: '隨身二', item7: '隨身三', item8: '隨身四', swap: '換手、叫同伴', rest: '坐下休息', emote: '表情（按住）',
  self: '角色與裝備', bag: '行囊', arts: '劍技', quests: '委託', legends: '傳說手記', map: '地圖', folk: '同伴與組織', trade: '價目與工作檯', prefs: '按鍵與設定', free: '放開滑鼠', chat: '說話',
} as const;
export type Action = keyof typeof ACTIONS;
/** 設定頁的分組。 */
export const GROUPS: [string, Action[]][] = [
  ['走動', ['forward', 'back', 'left', 'right', 'sprint', 'jump', 'crouch', 'rest']], ['動手', ['use', 'draw', 'block', 'dodge', 'art1', 'art2', 'art3', 'art4', 'item5', 'item6', 'item7', 'item8', 'swap', 'emote', 'chat']],
  ['翻開', ['self', 'bag', 'arts', 'quests', 'legends', 'map', 'folk', 'trade', 'prefs', 'free']],
];
type Keys = Record<Action, string>;
/** 照大多數線上角色遊戲的習慣。不用 Ctrl 與 Alt：瀏覽器會拿去關分頁、開選單。 */
export const KEYS_NEW: Keys = {
  forward: 'KeyW', back: 'KeyS', left: 'KeyA', right: 'KeyD', sprint: 'ShiftLeft', jump: 'Space', crouch: 'KeyC', dodge: 'KeyQ', block: 'Mouse2', use: 'KeyF', draw: 'KeyR',
  art1: 'Digit1', art2: 'Digit2', art3: 'Digit3', art4: 'Digit4', item5: 'Digit5', item6: 'Digit6', item7: 'Digit7', item8: 'Digit8', swap: 'KeyE', rest: 'KeyX', emote: 'KeyZ',
  self: 'KeyP', bag: 'KeyI', arts: 'KeyK', quests: 'KeyJ', legends: 'KeyL', map: 'KeyM', folk: 'KeyO', trade: 'KeyB', prefs: 'KeyH', free: 'Tab', chat: 'Enter',
};
/** 以前的按鍵：空白鍵閃避、V 跳、Q 與 E 是劍技。 */
export const KEYS_OLD: Keys = { ...KEYS_NEW, jump: 'KeyV', dodge: 'Space', art1: 'KeyQ', art2: 'KeyE', swap: 'KeyT' };

const defaults = {
  fov: 95, shake: 40, look: 100, volume: 80, quality: 'auto' as 'auto' | 'high' | 'low', left: false, /** 字的大小（%）。 */ text: 100, /** 把重要的聲音寫成字。 */ captions: false,
  /** 用花紋輔助分辨，不只靠顏色。 */ marks: false,
  keys: KEYS_NEW, /** 換新按鍵之前自己用的那一套；沒有就是 null。 */ was: null as Partial<Keys> | null, /** 1 到 4 放哪一招。 */ arts: ['dawn', 'gale', null, null] as (string | null)[],
};
export type Settings = typeof defaults;
const KEY = 'hengmu-settings';
/** 沒說過按鍵換了，就要說一次。 */
export let moved = false;
export const told = (): void => { moved = false; };

export function load(): Settings {
  const s = structuredClone(defaults);
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Omit<Partial<Settings>, 'keys'> & { v?: number; keys?: Record<string, unknown> };
    const num = (k: 'fov' | 'shake' | 'look' | 'volume', lo: number, hi: number) => { const v = Number(raw[k]); if (Number.isFinite(v) && raw[k] !== undefined) s[k] = Math.min(hi, Math.max(lo, v)); };
    num('fov', 70, 110); num('shake', 0, 100); num('look', 20, 300); num('volume', 0, 100);
    if (raw.quality === 'high' || raw.quality === 'low') s.quality = raw.quality;
    s.left = raw.left === true; s.captions = raw.captions === true; s.marks = raw.marks === true; if ([100, 120, 140].includes(Number(raw.text))) s.text = Number(raw.text);
    const mine = (from: Record<string, unknown> | null | undefined): Partial<Keys> => Object.fromEntries((Object.keys(ACTIONS) as Action[]).filter((k) => typeof from?.[k] === 'string').map((k) => [k, from![k]]));
    if (raw.v === 2) { Object.assign(s.keys, mine(raw.keys)); s.was = raw.was ? mine(raw.was) : null; if (Array.isArray(raw.arts)) s.arts = s.arts.map((_, i) => (typeof raw.arts![i] === 'string' ? raw.arts![i]! : null)); }
    else if (raw.keys) { const { dawn, gale, ...rest } = raw.keys; s.was = mine({ ...rest, art1: dawn, art2: gale }); moved = true; }
  } catch { /* 使用預設值 */ }
  return s;
}
export function save(s: Settings): void {
  try { localStorage.setItem(KEY, JSON.stringify({ v: 2, ...s })); } catch { /* 這台裝置不允許儲存，設定只在本次有效 */ }
}
export function reset(s: Settings): void { const was = s.was; Object.assign(s, structuredClone(defaults), { was }); }
/** 換回以前的按鍵；自己改過的也一起回來。被占走的新按鍵先空著。 */
export function oldKeys(s: Settings): void {
  s.keys = { ...KEYS_OLD, ...s.was }; const mine = new Set(Object.keys(s.was ?? {})), used = new Set(Object.entries(s.keys).filter(([k]) => mine.has(k)).map(([, v]) => v));
  for (const k of Object.keys(s.keys) as Action[]) if (!mine.has(k)) { if (used.has(s.keys[k])) s.keys[k] = ''; else used.add(s.keys[k]); }
}
export function newKeys(s: Settings): void { s.keys = { ...KEYS_NEW }; }
/** 現在用的是哪一套。 */
export const scheme = (s: Settings): 'new' | 'old' | 'own' => { const same = (k: Keys) => (Object.keys(k) as Action[]).every((q) => k[q] === s.keys[q]); return same(KEYS_NEW) ? 'new' : same(KEYS_OLD) ? 'old' : 'own'; };

/** 手機按鈕上寫的字。 */
const TOUCH: Partial<Record<string, string>> = { crouch: '蹲', jump: '跳', draw: '拔劍', sprint: '搖桿推到底', dawn: '曦斬', gale: '橫嵐' };
/** 把說明裡的 {jump} 換成玩家自己的按鍵，或手機按鈕上的字。{dawn} 這種劍技，換成它現在放的那一格。 */
export const fill = (text: string, s: Settings, touch: boolean): string => text.replace(/\{(\w+)\}/g, (all, a: string) => {
  const i = s.arts.indexOf(a), k = (i >= 0 ? `art${i + 1}` : a === 'dawn' || a === 'gale' ? 'arts' : a) as Action;
  return touch && (TOUCH[a] || a in ACTIONS) ? `「${TOUCH[a] ?? ACTIONS[a as Action]}」` : k in ACTIONS ? keyName(s.keys[k]) : all;
});

export function keyName(code: string): string {
  const special: Record<string, string> = { '': '沒有設', Space: '空白鍵', ShiftLeft: '左 Shift', ShiftRight: '右 Shift', ControlLeft: '左 Ctrl', AltLeft: '左 Alt', Mouse0: '滑鼠左鍵', Mouse1: '滑鼠中鍵', Mouse2: '滑鼠右鍵', Mouse3: '滑鼠側鍵一', Mouse4: '滑鼠側鍵二', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Tab: 'Tab', Escape: 'Esc', Enter: 'Enter' };
  return special[code] ?? code.replace(/^Key|^Digit/, '');
}
