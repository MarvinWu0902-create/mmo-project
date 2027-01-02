import type { Rumor } from '../kit.ts';

/** 風聲・城裡。編號以 `city.` 開頭。 */
export const rumors: Rumor[] = [
  // ---- 示範：證明引擎走得通，這本分冊的寫手可以改寫或刪掉 ----
  { id: 'city.oil-jug', by: ['lampkeeper', 'elder'], say: ['餘燈的油壺，每天早上都是滿的。', '禾鈴說她沒添過。'], note: '餘燈的油壺不用人添。', about: 'legend:a.last-slot', truth: 'half', wrong: '有人添，只是在凝時。', told: ['餘燈的油會自己長出來，所以叫餘燈。'], from: '每天第一個進店的人傳出來的。', links: ['place:inn', 'person:heling'] },
  { id: 'city.same-knife', by: ['scholar', 'person:n4'], say: ['這個刮法我看過。', '跟裁掉我那一頁的，不是同一把刀。這把比較鈍，也比較捨不得。'], note: '刮掉名字的刀，跟裁書的刀不是同一把。', about: 'legend:a.last-slot', truth: 'yes', told: ['刮名字的跟裁書的是同一個人，書商親口說的。'], from: '霧尾拿放大鏡比過兩種切口。', links: ['person:n4', 'thing:keep.rubbing'] },
  { id: 'city.left-foot', by: ['smith', 'carrier'], say: ['鐵砧區那個門口，擺了三隻鞋。', '兩隻是左腳。你說奇不奇怪。'], note: '鐵砧區有戶人家門口擺著三隻鞋，兩隻左腳。', about: 'nook:city.third-shoe', truth: 'yes', told: ['鐵砧區住著三隻腳的人。'], from: '送貨的人每天經過，數了好幾天。', links: ['place:lane.anvil', 'quest:anvil.left-glove'] },
];
