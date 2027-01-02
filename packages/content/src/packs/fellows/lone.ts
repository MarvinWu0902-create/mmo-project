import type { Fellow } from '../kit.ts';

/** 登環者・獨行的。編號以 `lone.` 開頭。 */
export const fellows: Fellow[] = [
  // ---- 示範：證明引擎走得通，這本分冊的寫手可以改寫或刪掉 ----
  { id: 'lone.half-map', body: 'n33', name: '麥灰', aim: '畫完缺的那半張地圖。', wont: '不肯先走第二步。要嘛第一個，要嘛最後一個。', shuns: ['place:wellA', 'place:wellC'], style: 'calm', kit: ['gear:blades.long-breath', 'gear:wear.warm-wraps'],
    day: [{ from: 5, at: 'place:inn', do: '把地圖攤在兩張桌子上，不讓人放杯子' }, { from: 8, at: 'place:town.board', do: '讀每一張委託的背面' }, { from: 10, at: 'place:town.meadowgate', do: '等人湊隊，假裝沒在等' }, { from: 17, at: 'place:b95', do: '跟霧尾對照路名' }, { from: 21, at: 'place:inn', do: '補今天走過的那一段' }], from: '哥哥畫了東半邊就沒有回來，剩下的半張是他的。', links: ['place:camp6', 'person:n4'],
    lines: {
      hail: [{ mood: 0, text: ['你踩到高地了。', '……地圖上的。腳抬一下。'] }], ready: [{ mood: 1, text: ['我走最後面。你們的腳印，我順便畫。'] }], road: [{ mood: 0, text: ['這條岔路圖上沒有。等我一下，三筆就好。'] }, { mood: 3, text: ['我哥把這棵樹畫在左邊。他不會畫錯的。'] }], fight: [{ mood: 4, text: ['左邊那隻我看著，你別回頭。'] }], hurt: [{ mood: 5, text: ['沒事，血沒滴到圖。'] }], swap: [{ mood: 4, text: ['換我。你喘兩口。'] }], rest: [{ mood: 7, text: ['你看，這裡空一塊。', '我每次走到邊上，就想說明天再畫。'] }], home: [{ mood: 1, text: ['燈還亮著。今天可以多畫一個勾。'] }], refuse: [{ mood: 7, text: ['那口井我不去。', '圖上那裡，是他畫的最後一筆。'] }],
    } },
];
