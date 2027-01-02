/** 玩家設定，存在自己的瀏覽器裡；讀寫失敗時使用預設值。 */
export const ACTIONS = {
  forward: '前進', back: '後退', left: '向左', right: '向右', sprint: '衝刺', crouch: '蹲下', jump: '跳躍', dodge: '閃避', dawn: '曦斬', gale: '橫嵐', block: '格擋', use: '互動', draw: '拔劍或收劍',
} as const;
export type Action = keyof typeof ACTIONS;

const defaults = {
  fov: 95, shake: 40, look: 100, volume: 80, quality: 'auto' as 'auto' | 'high' | 'low', left: false, /** 字的大小（%）。 */ text: 100, /** 把重要的聲音寫成字。 */ captions: false,
  keys: { forward: 'KeyW', back: 'KeyS', left: 'KeyA', right: 'KeyD', sprint: 'ShiftLeft', crouch: 'KeyC', jump: 'KeyV', dodge: 'Space', dawn: 'KeyQ', gale: 'KeyE', block: 'Mouse2', use: 'KeyF', draw: 'KeyR' } as Record<Action, string>,
};
export type Settings = typeof defaults;
const KEY = 'hengmu-settings';

export function load(): Settings {
  const s = structuredClone(defaults);
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Settings>;
    const num = (k: 'fov' | 'shake' | 'look' | 'volume', lo: number, hi: number) => { const v = Number(raw[k]); if (Number.isFinite(v) && raw[k] !== undefined) s[k] = Math.min(hi, Math.max(lo, v)); };
    num('fov', 70, 110); num('shake', 0, 100); num('look', 20, 300); num('volume', 0, 100);
    if (raw.quality === 'high' || raw.quality === 'low') s.quality = raw.quality;
    s.left = raw.left === true; s.captions = raw.captions === true; if ([100, 120, 140].includes(Number(raw.text))) s.text = Number(raw.text);
    for (const k of Object.keys(ACTIONS) as Action[]) if (typeof raw.keys?.[k] === 'string') s.keys[k] = raw.keys[k];
  } catch { /* 使用預設值 */ }
  return s;
}
export function save(s: Settings): void {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* 這台裝置不允許儲存，設定只在本次有效 */ }
}
export function reset(s: Settings): void { Object.assign(s, structuredClone(defaults)); }

/** 手機按鈕上寫的字。 */
const TOUCH: Partial<Record<Action, string>> = { crouch: '蹲', jump: '跳', draw: '拔劍', sprint: '搖桿推到底' };
/** 把說明裡的 {jump} 換成玩家自己的按鍵，或手機按鈕上的字。 */
export const fill = (text: string, s: Settings, touch: boolean): string => text.replace(/\{(\w+)\}/g, (all, a: string) => (a in ACTIONS ? (touch ? `「${TOUCH[a as Action] ?? ACTIONS[a as Action]}」` : keyName(s.keys[a as Action])) : all));

export function keyName(code: string): string {
  const special: Record<string, string> = { Space: '空白鍵', ShiftLeft: '左 Shift', ShiftRight: '右 Shift', ControlLeft: '左 Ctrl', AltLeft: '左 Alt', Mouse0: '滑鼠左鍵', Mouse1: '滑鼠中鍵', Mouse2: '滑鼠右鍵', Mouse3: '滑鼠側鍵一', Mouse4: '滑鼠側鍵二', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Tab: 'Tab' };
  return special[code] ?? code.replace(/^Key|^Digit/, '');
}
