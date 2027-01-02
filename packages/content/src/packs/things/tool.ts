import type { Thing } from '../kit.ts';

/** 東西・工具。編號以 `tool.` 開頭。 */
export const things: Thing[] = [
  // ---- 示範：證明引擎走得通，這本分冊的寫手可以改寫或刪掉 ----
  { id: 'tool.fine-oil', name: '細油', icon: 'oil', tint: 44, stack: 10, price: 8, sold: ['b29'], few: 4, uses: [{ k: 'mend', slot: 'blade', n: 90 }, { k: 'gift', to: 'person:n1', n: 2 }], say: '三聲鐵砧只在早上裝瓶。', from: '棉歌用樹脂淚慢慢熬的，熬過頭就會黏。', links: ['recipe:smith.fine-oil', 'place:b29'] },
  { id: 'tool.charcoal', name: '炭條', icon: 'bark', tint: 280, stack: 10, price: 2, sold: ['books'], uses: [{ k: 'craft', for: 'recipe:smith.rubbing' }, { k: 'gift', to: 'person:yadou', n: 2 }], say: '手指會黑一整天。', from: '鐵砧區燒剩的柳枝，書商收去切成一截一截。', links: ['place:lane.charcoal', 'legend:a.last-slot'] },
];
