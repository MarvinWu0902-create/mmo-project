import type { daily } from '@hengmu/core';

/** 手感寫成句子，不寫數字。 */
export function feel(f: daily.Feel): string[] {
  const o: string[] = [], w = f.windup ?? 0, r = f.recover ?? 0, l = f.reach ?? 0, u = f.ruin ?? 1;
  if (w >= 0.06) o.push('起手很慢，要先想好再出手。'); else if (w > 0.015) o.push('起手慢半拍。'); else if (w < -0.015) o.push('手一動，劍就到了。');
  if (r >= 0.08) o.push('收劍慢，揮空會露出破綻。'); else if (r > 0.015) o.push('收劍慢一點。'); else if (r < -0.015) o.push('收得快，接得上下一劍。');
  if (l > 0.2) o.push('搆得到別人搆不到的地方。'); else if (l > 0.05) o.push('比一般的長一些。'); else if (l < -0.05) o.push('短，要貼得很近。');
  if (f.weight >= 2) o.push('很沉，肩膀會先知道。'); else if (f.weight === 1) o.push('有點重量，站得比較穩。'); else if (f.weight === -1) o.push('拿著不累。'); else if (f.weight <= -2) o.push('輕得像沒拿東西。');
  if (u > 1.1) o.push('敲得散對方的架勢。'); else if (u < 0.95) o.push('很難打散對方的架勢。');
  return o;
}
/** 換上去差在哪。good 為 null 表示說不上好壞。 */
export function diff(a: daily.Feel, b: daily.Feel): { text: string; good: boolean | null }[] {
  const o: { text: string; good: boolean | null }[] = [], d = (k: 'windup' | 'recover' | 'reach' | 'ruin', base: number) => (a[k] ?? base) - (b[k] ?? base);
  const w = d('windup', 0), r = d('recover', 0), l = d('reach', 0), u = d('ruin', 1), g = a.weight - b.weight;
  if (Math.abs(w) > 0.01) o.push(w < 0 ? { text: '起手比較快', good: true } : { text: '起手比較慢', good: false });
  if (Math.abs(r) > 0.01) o.push(r < 0 ? { text: '收得比較快', good: true } : { text: '收得比較慢', good: false });
  if (Math.abs(l) > 0.03) o.push(l > 0 ? { text: '長一些', good: true } : { text: '短一些', good: null });
  if (Math.abs(u) > 0.04) o.push(u > 0 ? { text: '更容易打散架勢', good: true } : { text: '比較難打散架勢', good: false });
  if (g) o.push(g > 0 ? { text: g > 1 ? '重很多' : '重一點', good: null } : { text: g < -1 ? '輕很多' : '輕一點', good: null });
  return o;
}
export const QUIRK: Record<daily.QuirkId, string> = {
  steady: '擋下來的時候不太會晃。', springy: '彈開之後，下一下特別順。', quiet: '沒有聲音，走近了才有人回頭。', warm: '夜裡摸起來還是溫的。', dry: '樹脂雨打不濕。', grip: '濕的牆也抓得住。', loud: '走到哪裡都聽得見。', glow: '暗的地方會微微發亮。', thirsty: '沾到東西會自己吸乾淨。', sticky: '黏得住，不容易脫手。', lucky: '戴著它的人常常撿到東西。', keen: '刃口一直是利的。', patient: '等得越久，那一下越重。', 'light-step': '踩在落葉上也沒有聲音。', 'long-breath': '喘得比較慢。', catch: '接得住半空中的東西。', 'soft-fall': '從高處落下來，膝蓋少受一點罪。', scent: '聞得出有人走過。',
};
export const SLOT: Record<daily.Slot, string> = { blade: '劍', coat: '衣', hands: '手', feet: '腳', wing: '葉翼', charm: '佩件' };
export const SLOT_ICON: Record<daily.Slot, daily.IconId> = { blade: 'blade', coat: 'coat', hands: 'glove', feet: 'boot', wing: 'wing', charm: 'pin' };
const CHARM: Record<string, daily.IconId> = { pin: 'pin', ring: 'ring', cord: 'rope', bell: 'bell', pouch: 'bag', scarf: 'ribbon' };
export const gearIcon = (g: daily.Gear): daily.IconId => (g.slot === 'charm' ? CHARM[g.look.shape] ?? 'pin' : SLOT_ICON[g.slot]);
export const TRIM: Record<daily.Trim, string> = { plain: '素面', hem: '滾邊', carve: '刻紋', inlay: '嵌脂' };
export const BENCH: Record<daily.Bench, string> = { forge: '打鐵爐', hearth: '灶', loom: '織架', mortar: '研缽', camp: '營火' };
export const STYLE: Record<daily.Fellow['style'], string> = { guard: '站在最前面，替人擋', flank: '繞到旁邊才出手', lure: '把牠們引開', calm: '守在後面，看著每一個人' };
export const EMOTE: Record<daily.EmoteId, string> = { wave: '揮手', bow: '鞠躬', knock: '敲兩下', clap: '拍手', point: '指過去', sit: '坐下', dance: '跳舞', hush: '噓', shrug: '聳肩', cheer: '歡呼', cry: '哭', raise: '舉劍' };
export const worn = (k: number): string => (k <= 0 ? '撐不住了' : k < 0.3 ? '快撐不住了' : k < 0.65 ? '用舊了' : '還很好');
export const when = (h: number): string => { const q = ((h % 24) + 24) % 24; return q < 4.8 || q >= 19.8 ? '凝' : q < 9.5 ? '初流' : q < 16 ? '滿流' : '緩流'; };
export const SKY = { clear: '晴', fog: '霧', rain: '樹脂雨', wind: '強風' } as const;
/** 組織對你的態度，用一句話說。 */
export const mood = (n: number): string => (n >= 8 ? '桌邊一直留著你的位子。' : n >= 4 ? '看到你會點頭，話也多了。' : n >= 1 ? '記得你的臉。' : n <= -4 ? '你一進門，他們就不說話了。' : n < 0 ? '有人在背後提過你，不是好話。' : '還不認識你。');
