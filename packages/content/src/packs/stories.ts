import type { Story } from './kit.ts';

/** 故事線。編號以 `stories.` 開頭。 */
export const stories: Story[] = [
  // ---- 示範：證明引擎走得通，這本分冊的寫手可以改寫或刪掉 ----
  { id: 'stories.empty-seat', kind: 'story', name: '餘燈的空位', who: 'person:heling', from: '禾鈴的奶奶是三十六人之一。每晚多擺的那副碗筷是她的，可是湯會少一口。', links: ['place:inn', 'legend:a.last-slot', 'tune:tunes.last-orders'], why: '禾鈴想知道是誰喝的，又怕知道。', need: [{ did: 'legend:a.last-slot' }], chapters: ['湯少了一口', '誰坐過'],
    beats: [
      { id: 'notice', do: 'talk', at: 'person:heling', chapter: 0, hint: '禾鈴說那副碗筷有點不對。', say: [{ text: ['你不要笑。昨晚的湯，少了一口。', '貓不喝湯的。'] }], next: 'cook' },
      { id: 'cook', do: 'give', at: 'person:heling', what: 'thing:food.ember-soup', chapter: 0, hint: '跟禾鈴學煮餘燼湯，煮一碗給她。', say: [{ text: ['就是這個味道。', '今晚我擺這碗。你陪我等。'] }], next: 'watch' },
      { id: 'watch', do: 'wait', at: 'place:inn', n: 60, when: { hour: [22, 5] }, chapter: 1, hint: '凝時在餘燈坐著等，不要點燈。', say: [{ who: 'me', text: ['門開了一條縫。提油壺的人坐下來，喝了一口。', '他把椅子推回原來的位置，分毫不差。'] }], next: 'word' },
      { id: 'word', do: 'choose', at: 'person:heling', chapter: 1, hint: '天亮了。禾鈴問你看到什麼。', next: [
        { id: 'truth', pick: '告訴她是誰', to: null, say: [{ text: ['是跟奶奶一起出去的人啊。', '那就再多擺一副吧。這次是擺給他的。'] }], after: [{ k: 'bond', who: 'person:heling', n: 3 }, { k: 'place', nook: 'nook:city.third-bowl', state: 'two' }] },
        { id: 'cat', pick: '「是貓。」', to: null, say: [{ text: ['橘子不喝湯的。', '……好，是貓。謝謝你。'] }], after: [{ k: 'bond', who: 'person:heling', n: 1 }, { k: 'title', id: 'title:orders.late-one' }] },
      ] },
    ], after: [{ k: 'pay', n: 30 }] },
];
