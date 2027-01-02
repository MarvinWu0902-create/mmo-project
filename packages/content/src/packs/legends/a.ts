import type { Legend } from '../kit.ts';

/** 傳說・六條大的。編號以 `a.` 開頭。 */
export const legends: Legend[] = [
  // ---- 示範：證明引擎走得通，這本分冊的寫手可以改寫或刪掉 ----
  { id: 'a.last-slot', kind: 'legend', name: '最後一格', who: 'person:heling', from: '石碑上被磨掉的名字，是磨的人自己的。那個人沒有走到髓道就折回來，把自己的名字刮掉，然後每天夜裡去餘燈添油。', links: ['place:town.tablet', 'gear:charms.knock-bell'], why: '他不敢說自己回來了。',
    says: [
      { by: 'person:azhen', text: ['那格是刻錯了，工匠自己磨掉的。', '出去的就是三十五個。'], truth: 'no', clash: 'count' },
      { by: 'person:muchuan', text: ['我數過，走出去的是三十六個。', '最後那個回頭看了一眼。'], truth: 'yes', clash: 'count' },
      { by: 'person:n50', text: ['有人夜裡拿刀去刮的。', '刮得很慢，像在削蘋果。'], truth: 'half' },
    ], proof: 'thing:keep.rubbing', turns: [0], opens: { ask: '既然回來了，他現在住在哪裡？', ref: 'legend:a.thirteenth' },
    beats: [
      { id: 'rub', do: 'make', what: 'thing:keep.rubbing', hint: '磨平的石頭，紙蓋上去也許還摸得出凹痕。書屋的簿子邊上畫過做法。', say: [{ who: 'me', text: ['最後兩筆還在。', '刮的人用的是左手。'] }], next: 'night' },
      { id: 'night', do: 'wait', at: 'place:town.tablet', n: 30, when: { hour: [22, 4] }, hint: '凝時再去石碑旁邊站一會兒，看有沒有人來。', say: [{ who: 'me', text: ['有人提著油壺走過來，在碑前停了一下。', '他的手伸到最後一格，又收回去。'] }], next: 'knock' },
      { id: 'knock', do: 'try', how: 'knock', at: { near: 'place:town.corner', r: 30 }, hint: '不要叫他。敲兩下，像出遠門前那樣。', say: [{ who: 'me', text: ['他站住了。很久以後，也敲了兩下。'] }], next: 'end' },
      { id: 'end', do: 'choose', hint: '他把油壺放在地上，等你開口。', next: [
        { id: 'name', pick: '問他要不要把名字刻回去', to: null, say: [{ who: 'me', text: ['他搖頭，又點頭。', '隔天，那一格多了一道新的、很淺的線。'] }], after: [{ k: 'place', nook: 'nook:city.worn-slot', state: 'line' }, { k: 'bond', who: 'person:heling', n: 1 }] },
        { id: 'leave', pick: '什麼都不問，替他提一段路', to: null, say: [{ who: 'me', text: ['他走得很慢，一路沒有說話。', '到了餘燈門口，他把油壺接回去，點了一下頭。'] }], after: [{ k: 'give', item: 'thing:tool.fine-oil', n: 1 }, { k: 'talk', rumor: 'rumor:city.oil-jug' }] },
      ] },
    ], after: [{ k: 'open', ref: 'story:stories.empty-seat' }] },
  { id: 'a.thirteenth', kind: 'legend', name: '第十三根', who: 'person:n4', from: '舊環的柱子有一根是人扮的：某一天起，有人每到凝時就站進缺口裡。畫圖的人把他也畫了進去。', links: ['place:circle', 'legend:a.last-slot'], why: '霧尾那本書少了一頁，他想知道數字。',
    says: [
      { by: 'person:muchuan', text: ['舊環的柱子十二根。', '我靠著其中一根睡過一覺。'], truth: 'half', clash: 'pillars' },
      { by: 'person:yadou', text: ['十三根！有一根會躲。', '你一直看它，它就不躲了。'], truth: 'yes', clash: 'pillars' },
      { by: 'person:n4', text: ['書上寫二十四。', '缺的那一頁在數目前面，所以也許是二十四的一半。'], truth: 'no', clash: 'pillars' },
    ], proof: 'letter:wild.pillar-sketch', turns: [0, 2], opens: { ask: '站在缺口裡的人，在替誰留位子？', ref: 'legend:a.last-slot' },
    beats: [
      { id: 'sketch', do: 'look', what: 'letter:wild.pillar-sketch', at: 'letter:wild.pillar-sketch', hint: '舊環營地有人留下一張柱子的圖。看看他畫了幾根。', say: [{ who: 'me', text: ['十三根。有一根的線條比較抖。'] }], next: 'count' },
      { id: 'count', do: 'try', how: 'point', at: 'place:circle', when: { hour: [19, 5] }, hint: '背對著數一次，再轉身，一根一根指著數。要在凝時。', say: [{ who: 'me', text: ['十、十一、十二……', '第十三根往後退了半步。'] }], next: 'wave' },
      { id: 'wave', do: 'try', how: 'wave', at: 'place:circle', hint: '對它揮揮手。', say: [{ who: 'me', text: ['它也舉起手。手裡提著一盞沒點的燈。'] }], after: [{ k: 'place', nook: 'nook:wild.cold-fire', state: 'lamp' }], next: 'tell' },
      { id: 'tell', do: 'choose', at: 'person:n4', hint: '霧尾在缺頁書屋等答案。要告訴他幾根？', next: [
        { id: 'twelve', pick: '「十二根。」', to: null, say: [{ text: ['十二。那我就照十二寫。', '你的表情像是十三。'] }], after: [{ k: 'bond', who: 'person:n4', n: 1 }] },
        { id: 'thirteen', pick: '「十三根，其中一根會揮手。」', to: null, say: [{ text: ['……這個我不能寫進去。', '可是我信。你坐一下，我去拿那本書。'] }], after: [{ k: 'bond', who: 'person:n4', n: 2 }, { k: 'talk', rumor: 'rumor:wild.pillar-count' }, { k: 'give', item: 'thing:keep.blank-leaf', n: 2 }] },
      ] },
    ], after: [{ k: 'bond', who: 'person:yadou', n: 1 }] },
];
