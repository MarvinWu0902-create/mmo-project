import type { daily } from '@hengmu/core';

/** 開發與測試用的 30 件小角落：寫手的分冊還沒齊之前，用來量密度、看模型、拍照。不會進到遊戲裡。 */
type N = daily.Nook;
const T = ['舊根里', '鐵砧區', '城門區', '餘燈街角', '麥香區', '根心廣場', '河岸區', '燈堂坡', '東牆邊', '染坊里', '根鬚園'], W = ['meadow', 'forest', 'marsh', 'high', 'ruin', 'pith', 'curl', 'honey'], ALL = [...T, ...W];
const wall: daily.Fit[] = ['wall', 'window', 'corner'], low: daily.Fit[] = ['wall', 'window', 'corner', 'door', 'path', 'bench', 'tree', 'stairs', 'well'], open: daily.Fit[] = ['path', 'clearing', 'slope', 'tree', 'rock', 'root', 'hilltop', 'camp', 'shore', 'cliff'];
const n = (id: string, set: daily.SetId, fits: daily.Fit[], zone: string[], rare: 1 | 2 | 3, ...verbs: [string, ...string[]][]): N => ({ id: `dev.${id}`, from: '開發用', links: [], set, fits, zone, rare, verbs: verbs.map(([label, ...say]) => ({ label, say })) });
export const DEV: N[] = [
  n('sill', 'sill-letter', wall, T, 1, ['看窗台的信', '信封沒有封口。', '裡面是空的，只折了一道痕。'], ['把信壓好', '你找了顆小石頭壓住它。']),
  n('marks', 'crate-marks', low, T, 1, ['數箱子上的刻痕', '十七道。', '最後三道刻得特別淺。']),
  n('shoes', 'shoes', ['door', 'stairs', 'corner', 'wall'], T, 1, ['把鞋擺正', '鞋尖朝外。', '有人打算很快就出門。']),
  n('bowl', 'bowl', low, ALL, 1, ['摸摸碗', '還有一點溫。'], ['聞一聞', '麥子和一點點煙。']),
  n('chair', 'chair', ['wall', 'door', 'corner', 'window', 'path'], T, 1, ['扶正椅子', '第四隻腳短了一截，底下墊著折起來的紙。'], ['抽出那張紙', '上面寫著：別抽。']),
  n('lantern', 'lantern', [...low, ...open], ALL, 1, ['看那盞燈', '燈罩裡夾著一小片葉子。', '燒黑的那一面朝著城外。']),
  n('basket', 'basket', low, T, 1, ['翻翻籃子', '一團線，兩顆蛋，一把舊鑰匙。']),
  n('notice', 'notice', wall, T, 1, ['讀牆上的紙', '「找人一起看守夜裡的繩子。」', '底下有人回：「繩子不用看，人才要。」']),
  n('stack', 'stack', low, T, 1, ['看看這一疊', '每一塊都寫著同一個日子。']),
  n('rope', 'rope', wall, T, 1, ['摸繩結', '這種結不好解，打的人常常要回來。']),
  n('cloth', 'cloth', wall, T, 1, ['翻開布角', '補丁上又有補丁。最裡面那塊是紅的。']),
  n('bottle', 'bottle', [...low, ...open], ALL, 1, ['搖一搖瓶子', '裡面有一小卷東西，倒不出來。']),
  n('book', 'book', low, T, 1, ['翻開那本', '中間少了一頁，裁得很整齊。']),
  n('tools', 'tools', low, [...T, 'pith', 'high', 'meadow'], 1, ['拿起鎚子', '柄上纏的布，是照著左手磨的。']),
  n('toy', 'toy', low, T, 1, ['轉一下木陀螺', '它轉得比你想的久。']),
  n('flowers', 'flowers', [...low, ...open], ALL, 1, ['聞一聞', '今天早上才放的。'], ['扶正花束', '底下壓著昨天的那一束。']),
  n('bundle', 'bundle', [...low, ...open], ALL, 1, ['掂一掂包袱', '很輕。', '裡面只有一件摺得很好的外衣。']),
  n('carving', 'carving', wall, T, 1, ['摸刻痕', '兩個名字，中間那一筆連在一起。']),
  n('chalk', 'chalk', wall, T, 1, ['看牆上的畫', '一排小人，每個都拿著燈。', '最後一個走在反方向。']),
  n('steps', 'footprints', [...open, 'path'], W, 1, ['蹲下來看', '兩個人去，一個人回。', '回來的腳步很慢。']),
  n('fire', 'campfire', ['clearing', 'camp', 'path', 'rock', 'shore'], W, 1, ['摸摸灰', '底下還是熱的。'], ['撥開炭', '有人烤過東西，骨頭排得很整齊。']),
  n('bones', 'bones', open, W, 1, ['看看骨頭', '不是狼咬的。', '邊緣磨得很圓。']),
  n('cairn', 'cairn', open, W, 1, ['加一顆石頭', '你放上去，它晃了一下，站穩了。']),
  n('stump', 'stump', ['clearing', 'slope', 'path', 'tree', 'hilltop', 'rock'], W, 1, ['數年輪', '數到一半，中間有一圈特別寬。']),
  n('caps', 'mushrooms', ['tree', 'root', 'rock', 'shore', 'clearing'], W, 1, ['碰碰傘面', '它縮了一下。']),
  n('nest', 'nest', ['tree', 'rock', 'cliff', 'root', 'slope'], W, 1, ['看看窩裡', '三顆蛋殼，和一枚釦子。']),
  n('sign', 'signpost', ['path', 'hilltop', 'clearing', 'slope', 'camp'], W, 1, ['讀路牌', '一面寫「回去」，另一面也寫「回去」。']),
  n('bell', 'bell', wall, T, 2, ['碰一下鈴', '聲音很小，屋裡卻有人應了一聲。']),
  n('mirror', 'mirror', wall, T, 2, ['擦擦鏡子', '你擦乾淨的地方，慢慢又霧了。']),
  n('jar', 'jar', [...low, ...open], ALL, 1, ['聞聞罐子', '酸的。有人在等它好。']),
  n('boat', 'boat', ['water', 'shore'], ['河岸區', 'marsh', '麥香區'], 2, ['搖搖小船', '船底有一排小小的手印。']),
  n('cart', 'cart', ['wall', 'corner', 'path'], T, 2, ['推一下車', '輪子裡卡著一截紅繩。']),
];
