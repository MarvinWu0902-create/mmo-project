import type { Thing } from '../kit.ts';

/** 東西・材料（含可採的）。編號以 `raw.` 開頭。 */
export const things: Thing[] = [
  // ---- 示範：證明引擎走得通，這本分冊的寫手可以改寫或刪掉 ----
  { id: 'raw.resin-tear', name: '樹脂淚', icon: 'drop', tint: 36, stack: 20, price: 3, buys: ['herbs'], uses: [{ k: 'light', hours: 1 }, { k: 'craft', for: 'recipe:smith.fine-oil' }, { k: 'craft', for: 'recipe:cook.ember-soup' }], grow: { zone: ['meadow', 'forest'], fits: ['tree', 'root'], by: 'hand', n: [1, 3], when: { weather: ['rain', 'fog'] }, spoil: 'thing:raw.dull-bead' }, say: '握久了會軟，會黏住掌紋。', from: '樹脂雨打在樹皮上，慢慢滑成一滴。天乾的時候採，只剩硬掉的殼。', links: ['place:den.reed'] },
  { id: 'raw.dull-bead', name: '啞珠', icon: 'seed', tint: 28, stack: 20, price: 1, buys: ['stall'], uses: [{ k: 'gift', to: 'person:yadou', n: 2 }, { k: 'swap', with: 'person:n4', for: 'thing:keep.blank-leaf' }], say: '不透光，彈在石頭上倒是很響。', from: '樹脂淚乾透以後的樣子，孩子拿來當彈珠。', links: ['thing:raw.resin-tear'] },
];
