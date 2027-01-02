import type { Job } from '../citizens.ts';
import type { Rng } from '../rng.ts';
import type { V3 } from '../vec.ts';
import type { Clock, Cond } from '../when.ts';

/**
 * MMO 日常的共用語言：內容的格式、意圖、事實、帳本。伺服器與單機用同一份。
 *
 * 兩份規格對帳本的寫法不同，這裡的取捨（2027-01-02，E1）：
 * 1. 採 r1-content100 第五節的 `act(state, intent, ctx)` 與 `Move`；採 m0-net 第 3 節的不變量：每筆都是轉移、整批成功或完全不發生、所有帳戶加總永遠是 0。
 * 2. 只有 `world:` 與 `shop:` 可以是負的；`bag:`、`worn:`、`hold:` 永遠不小於 0。
 * 3. 重送有兩種編號。玩家送的意圖用「誰#流水號」，由 `Port` 發；世界發生的事用「事情本身」當編號（`dew:3:2:me`、`wolf:moss:4:0`），同一件事不論報幾次只算一次。
 * 4. `act` 與 `witness` 直接改傳進來的 `Daily`，不另外回傳新的一份；不成立時除了記下編號，一個字都不動。同樣的狀態、輸入、時鐘、亂數，結果必定相同，所以可以重播。
 * 5. 交情、稱號、聽過什麼不是物品，不進帳本，放在 `Self`。
 * 這裡不放任何給玩家看的句子；事實只帶編號，畫面自己去 `Book` 查字。
 */

// ---------------------------------------------------------------- 引用
export const KINDS = ['place', 'nook', 'person', 'fellow', 'order', 'thing', 'gear', 'recipe', 'quest', 'story', 'legend', 'rumor', 'letter', 'foe', 'art', 'title', 'tune', 'scene', 'road'] as const;
export type Kind = (typeof KINDS)[number];
/** 指到另一件內容。例：`quest:gate.lamp-oil`、`person:heling`、`place:b29`。 */
export type Ref = `${Kind}:${string}`;
/** 背包裡放得下的東西。 */
export type Item = `thing:${string}` | `gear:${string}`;

/** 每一件內容都有：編號、來歷、連結、何時成立、要先有什麼。 */
export interface Entry { /** 分冊名開頭，例如 `gate.lamp-oil`；只用小寫英文、數字與連字號。 */ id: string; /** 來歷：誰留下的、為什麼會在這裡。寫給審稿的人與手記看。 */ from: string; /** 跟它有關的其他內容。加上本文裡已經引用的，合計至少 3 件不同的。 */ links: Ref[]; when?: Cond; need?: Need[] }
export type Need =
  | { /** 身上有。 */ has: Item; n?: number } | { /** 銅葉至少多少。 */ leaf: number }
  | { /** 做過、讀過、去過、學會、打倒過。委託與傳說要做完才算；加 pick 是「當時選了這一個」。 */ did: Ref; pick?: string }
  | { bond: [Ref, number] } | { /** 穿著。 */ wears: Ref } | { /** 一起走的同伴裡有他。 */ with: Ref } | { not: Need };

// ---------------------------------------------------------------- 說話
/** 表情編號沿用 content/town.ts 的 Mood：0 平靜 1 微笑 2 開心 3 吃驚 4 慌 5 難過 6 皺眉 7 低頭。 */
export type Face = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
/** 一次開口。text 一項是一個對話框，最多 3 項。who 不寫就是這件內容的主人；'me' 是玩家心裡的話。 */
export interface Line { who?: Ref | 'me'; mood?: Face; text: string[]; when?: Cond; need?: Need[] }

// ---------------------------------------------------------------- 地方與小物
export type ShopKind = 'bakery' | 'smithy' | 'herbs' | 'tailor' | 'books' | 'stall' | 'inn';
/** town 街道與廣場、house 走得進去的室內、gate 城門、camp 營地、wild 野外、deep 地穴與獨立區、shop 店。換皮檢查用它分類。 */
export type PlaceKind = 'town' | 'house' | 'shop' | 'gate' | 'camp' | 'wild' | 'deep';
export interface Place extends Entry { name: string; x: number; z: number; /** 離多近算到了。 */ r: number; /** 至少要站這麼高才算到。 */ y?: number; /** 不能高過這裡才算到，用在洞裡。 */ top?: number; kind: PlaceKind; shop?: ShopKind }
/** 委託人畫的圈，不是圖釘。 */
export interface Area { near: Ref; r: number }

/** 小角落用哪一組模型。E3 依這張表做模型；寫手只能從裡面挑。 */
export const SETS = ['sill-letter', 'crate-marks', 'shoes', 'bowl', 'chair', 'lantern', 'basket', 'notice', 'stack', 'rope', 'cloth', 'bottle', 'book', 'tools', 'toy', 'flowers', 'bundle', 'carving', 'chalk', 'footprints', 'campfire', 'bones', 'cairn', 'stump', 'mushrooms', 'nest', 'signpost', 'boat', 'mirror', 'bell', 'jar', 'cart'] as const;
export type SetId = (typeof SETS)[number];
/** 適合放在哪裡。程式依這個找位置。 */
export type Fit = 'wall' | 'window' | 'door' | 'corner' | 'stairs' | 'bench' | 'bridge' | 'water' | 'well' | 'root' | 'tree' | 'rock' | 'path' | 'hilltop' | 'slope' | 'shore' | 'clearing' | 'cliff' | 'camp';
/** 一件動得了手的小東西。gives 每人每天一次；once 為 'ever' 就一輩子一次。 */
export interface NookVerb { label: string; say: string[]; gives?: Item; n?: number; /** 做了之後會聽到、讀到、知道的事。 */ tells?: Ref; need?: Need[]; once?: 'day' | 'ever' }
export interface Nook extends Entry { set: SetId; fits: Fit[]; /** 區名（`餘燈街角`、`鐵砧區`…）或地的代號（`meadow`、`forest`…），見 IDS.md。 */ zone: string[]; verbs: NookVerb[]; /** 1 常見、2 少見、3 有祕密。 */ rare: 1 | 2 | 3; /** 被餘波改過之後的樣子：狀態名 → 改看到什麼。 */ states?: Record<string, { set?: SetId; verbs: NookVerb[] }> }

// ---------------------------------------------------------------- 人
export const PERSON_MOMENTS = ['hail', 'again', 'close', 'night', 'rain', 'secret'] as const;
export type PersonMoment = (typeof PERSON_MOMENTS)[number];
/** 有名有姓的居民。body 是城裡那 500 人裡的哪一位（`n37`、`heling`），查 IDS.md；不寫就還沒有身體，不會出現在街上。 */
export interface Person extends Entry { name: string; job: Job; body?: string; /** 想要什麼。 */ want: string; /** 不肯說什麼。 */ hides: string; knows: Ref[]; /** hail 第一次、again 又見、close 熟了、night 凝時、rain 下雨、secret 說漏嘴。 */ lines: Record<PersonMoment, Line[]> }
export const FELLOW_MOMENTS = ['hail', 'ready', 'road', 'fight', 'hurt', 'swap', 'rest', 'home', 'refuse'] as const;
export type FellowMoment = (typeof FELLOW_MOMENTS)[number];
/** 可以同行的登環者。refuse 是不肯去的地方說的話，shuns 是哪些地方。 */
export interface Fellow extends Entry { name: string; body?: string; aim: string; wont: string; shuns: Ref[]; style: 'guard' | 'flank' | 'lure' | 'calm'; kit: Item[]; day: { from: number; at: Ref; do: string }[]; team?: Ref; /** hail 搭話、ready 出發、road 路上、fight 開打、hurt 受傷、swap「換我」、rest 休息、home 回城、refuse 不去。 */ lines: Record<FellowMoment, Line[]> }
/** 組織與常駐小隊。 */
export interface Order extends Entry { name: string; seat: Ref; aim: string; people: Ref[]; /** 跟誰有帳要算、為什麼。 */ grudge: { with: Ref; why: string }[]; lines: Line[] }
/** 別人喊出來的稱號。who 是誰先這樣叫你的。 */
export interface Title extends Entry { name: string; who: Ref; say: string; /** 做了什麼會被收回。 */ lost?: Need[] }

// ---------------------------------------------------------------- 東西
/** 圖示底形。E2 依這張表畫；寫手只能從裡面挑，顏色用 tint。 */
export const ICONS = ['leaf', 'sprig', 'flower', 'root', 'mushroom', 'moss', 'berry', 'nut', 'seed', 'grain', 'bark', 'plank', 'resin', 'drop', 'stone', 'ore', 'ingot', 'shard', 'bone', 'fang', 'claw', 'fur', 'hide', 'feather', 'shell', 'fish', 'egg', 'meat', 'bread', 'pie', 'bun', 'soup', 'jar', 'bottle', 'cup', 'tea', 'candy', 'cheese', 'thread', 'cloth', 'ribbon', 'rope', 'needle', 'nail', 'hammer', 'knife', 'whetstone', 'lamp', 'candle', 'oil', 'key', 'bell', 'coin', 'ring', 'pin', 'letter', 'book', 'map', 'charm', 'toy', 'blade', 'coat', 'glove', 'boot', 'wing', 'bag'] as const;
export type IconId = (typeof ICONS)[number];
/** 一樣東西的用處，至少兩種。craft 會由配方自動對照，不准用賣掉充數。 */
export type Use =
  | { k: 'eat'; /** 回多少血（0–60）。 */ heal: number; /** 暖、飽，持續幾個遊戲小時。 */ warm?: number }
  | { k: 'craft'; /** 哪一張配方。 */ for: Ref }
  | { k: 'gift'; /** 誰特別想要，多幾分交情。 */ to: Ref; n: number }
  | { k: 'mend'; /** 替身上哪一格修多少耐久。 */ slot: Slot; n: number }
  | { k: 'light'; hours: number } | { k: 'lure'; foe: Ref }
  | { k: 'swap'; /** 某個人願意拿什麼跟你換。 */ with: Ref; for: Item }
  | { k: 'read'; ref: Ref } | { k: 'show'; /** 拿給誰看，會聽到什麼。 */ to: Ref; tells: Ref };
/** 怎麼採。by 用什麼、n 一次得幾個、spoil 是採錯時間得到的別的東西。 */
export interface Grow { zone: string[]; fits: Fit[]; by: 'hand' | 'knife' | 'net' | 'patience'; n: [number, number]; when?: Cond; spoil?: Item }
export interface Thing extends Entry { name: string; icon: IconId; /** 色調 0–359。 */ tint: number; /** 一格放幾個。 */ stack: number; /** 有店賣就是售價，賣回去拿一半；沒有店賣就是收購價。 */ price: number; /** 哪種店、哪間店（房間編號）賣它；撿來、做來的不寫。 */ sold?: string[]; /** 哪種店肯收；不寫就是賣它的店。 */ buys?: string[]; /** 每天只有幾個。 */ few?: number; uses: Use[]; grow?: Grow; say: string }

export const SLOTS = ['blade', 'coat', 'hands', 'feet', 'wing', 'charm'] as const;
export type Slot = (typeof SLOTS)[number];
/** 做工，代替稀有度：素面、滾邊、刻紋、嵌脂。 */
export type Trim = 'plain' | 'hem' | 'carve' | 'inlay';
export const SHAPES3 = { blade: ['long', 'broad', 'thin', 'curved', 'heavy', 'short', 'wood', 'forked'], coat: ['tunic', 'vest', 'robe', 'plate', 'cloak', 'smock'], hands: ['gloves', 'wraps', 'mitts', 'bracer'], feet: ['boots', 'sandals', 'wraps', 'clogs'], wing: ['leaf', 'split', 'broad', 'patched'], charm: ['pin', 'ring', 'cord', 'bell', 'pouch', 'scarf'] } as const;
export interface Look { /** 依 slot 從 SHAPES3 挑。 */ shape: string; tint: number; trim: Trim }
/** 手感，一律是「跟平常差多少」。沒有傷害欄：只有傷害不同的武器不收。 */
export interface Feel { /** 起手，秒，-0.05 到 0.12。 */ windup?: number; /** 收招，秒，-0.12 到 0.2。 */ recover?: number; /** 長度，公尺，-0.3 到 0.5。 */ reach?: number; /** 重量 -2 輕到 2 重；影響體力與推力。 */ weight: number; /** 打散架勢的力道，倍數 0.8–1.4。 */ ruin?: number }
/** 特性。規則在 gear.ts；寫手只能從裡面挑。 */
export const QUIRKS = ['steady', 'springy', 'quiet', 'warm', 'dry', 'grip', 'loud', 'glow', 'thirsty', 'sticky', 'lucky', 'keen', 'patient', 'light-step', 'long-breath', 'catch', 'soft-fall', 'scent'] as const;
export type QuirkId = (typeof QUIRKS)[number];
export interface Gear extends Entry { slot: Slot; name: string; look: Look; feel: Feel; quirk?: QuirkId; /** 耐久：用多少次才需要修。 */ wear: number; price: number; sold?: string[]; buys?: string[]; few?: number; /** 一句來歷，店裡與身上都看得到。 */ say: string }
export type Bench = 'forge' | 'hearth' | 'loom' | 'mortar' | 'camp';
/** 配方。in 是材料、out 是成品；teacher 是誰教、或寫在哪裡。flaw 是抄錯的版本：照做會得到什麼。 */
export interface Recipe extends Entry { name: string; at: Bench; in: [Item, number][]; out: [Item, number]; craft: string; teacher: Ref; flaw?: { in: [Item, number][]; out: [Item, number]; say: string } }

// ---------------------------------------------------------------- 線：委託、傳說、故事
export const VERBS = ['go', 'talk', 'look', 'take', 'give', 'make', 'fight', 'spare', 'guard', 'wait', 'listen', 'search', 'mend', 'try', 'choose'] as const;
export type Verb = (typeof VERBS)[number];
export const EMOTES = ['wave', 'bow', 'knock', 'clap', 'point', 'sit', 'dance', 'hush', 'shrug', 'cheer', 'cry', 'raise'] as const;
export type EmoteId = (typeof EMOTES)[number];
/** 一個選擇。id 是短代號（`tell`、`keep`），在同一條線裡不重複；after 是選了它才有的餘波。 */
export interface Option { id: string; pick: string; to: string | null; say?: Line[]; after?: Echo[]; need?: Need[] }
/**
 * 一拍：玩家做的一件事。
 * at 在哪裡做；what 對什麼做。take 從現場拿到 what×n；give 把 what×n 交出去；fight／spare 是 what（foe:）n 隻；make 是做出 what×n；
 * guard／wait 要在原地待 n 個遊戲分鐘；try 配 how 就是做那個動作；choose 的 next 必須是選項。
 */
export interface Beat { id: string; do: Verb; at?: Ref | Area; what?: Ref; n?: number; how?: EmoteId; when?: Cond; need?: Need[]; /** 手記那一句「現在能做的事」。 */ hint: string; /** 做完這一拍說的話。 */ say?: Line[]; /** 做完這一拍立刻有的餘波。 */ after?: Echo[]; /** 故事的第幾章（從 0 起）。 */ chapter?: number; next: string | Option[] | null }
/** 餘波：世界真的改了什麼。pay 是銅葉，give 是東西。 */
export type Echo =
  | { k: 'pay'; n: number } | { k: 'give'; item: Item; n: number } | { k: 'bond'; who: Ref; n: number } | { k: 'talk'; rumor: Ref }
  | { k: 'place'; nook: Ref; state: string } | { k: 'open'; ref: Ref } | { k: 'stock'; item: Item; n: number } | { k: 'title'; id: Ref };
export interface Thread extends Entry { kind: 'quest' | 'legend' | 'story'; name: string; /** 誰的事。 */ who: Ref; /** 真正的動機；不會直接顯示。 */ why: string; beats: [Beat, ...Beat[]]; /** 做完一定有的餘波；跟抉擇有關的寫在 Option.after。兩處合計至少一項。 */ after: Echo[] }
/** 是什麼擋在路上。換皮檢查的一格。 */
export const SNAGS = ['lie', 'rival', 'weather', 'dark', 'foe', 'height', 'water', 'crowd', 'shame', 'broken', 'missing', 'wrong-person', 'too-late', 'debt', 'rule', 'memory', 'beast', 'distance', 'doubt', 'silence'] as const;
export type Snag = (typeof SNAGS)[number];
/** 委託人的處境。換皮檢查的一格。 */
export const PLIGHTS = ['grieving', 'proud', 'broke', 'afraid', 'in-love', 'guilty', 'curious', 'stubborn', 'lonely', 'busy', 'cheated', 'cheating', 'leaving', 'returning', 'old', 'child', 'rivalrous', 'forgetful', 'hopeful', 'bored'] as const;
export type Plight = (typeof PLIGHTS)[number];
export interface Quest extends Thread { kind: 'quest'; /** 紙上（或開口時）寫的，跟 why 可以不一樣。 */ ask: string[]; /** 貼在哪塊板子；不寫就是當面說。 */ board?: Ref; /** 轉折是什麼，一句話。 */ turn: string; snag: Snag; plight: Plight; /** 放下時委託人說的那一句。 */ drop: string; /** 可以一做再做（隔幾天）。 */ again?: number }
/** 一種說法。矛盾的兩種寫一樣的 clash 字串。 */
export interface Saying { by: Ref; text: string[]; truth: 'yes' | 'half' | 'no'; clash?: string }
export interface Legend extends Thread { kind: 'legend'; /** 至少 3 種說法，至少一對互相矛盾。 */ says: [Saying, Saying, Saying, ...Saying[]]; /** 第一件摸得到的物證：nook、letter 或 thing。 */ proof: Ref; /** 揭露推翻了哪幾種說法（says 的索引），至少一種。 */ turns: number[]; /** 留下的更大的疑問，指向哪一條傳說。 */ opens: { ask: string; ref: Ref } }
export interface Story extends Thread { kind: 'story'; chapters: string[] }

// ---------------------------------------------------------------- 消息與紙
/** 風聲：一句聽來的話。about 是在說哪件事；truth 為 no 時 why 要寫錯在哪裡。told 是兩天後被傳歪的版本。 */
export interface Rumor extends Entry { /** 誰會說：職業或某個人。 */ by: (Job | Ref)[]; say: string[]; note: string; about: Ref; truth: 'yes' | 'half' | 'no'; wrong?: string; told?: string[] }
export interface Letter extends Entry { title: string; sort: 'letter' | 'carving' | 'notice' | 'diary' | 'list'; /** 寫的人，一定查得到。 */ by: Ref; at: Ref; text: string[] }
export interface Foe extends Entry { name: string; /** 哪個狼窩或地方。 */ at: Ref; /** 傷、習慣、誰認得牠。 */ mark: string; wont: string; spare: string }
export interface Art extends Entry { name: string; /** 三種用法。 */ uses: string[]; teacher: Ref; say: string }
/** 一段樂句：音名用 1–7，高低八度加 ' 或 ,，長短用 - 延長、_ 休止。 */
export interface Tune extends Entry { name: string; notes: string; by: Ref; words?: string[] }
/** 街頭場景：形狀與站位沿用 core/scenes.ts，by 指向它的 kind；next 是隔天的後續。 */
export interface Happening extends Entry { name: string; at: Ref | Area; /** 在場的人做什麼。 */ cast: { who: Job | Ref; does: string }[]; lines: Line[]; next: string }
/** 路上的事：至少兩種結局，當事人之後在城裡認得你。 */
export interface Road extends Entry { name: string; at: Ref | Area; cast: (Job | Ref)[]; see: string[]; ends: [RoadEnd, RoadEnd, ...RoadEnd[]] }
export interface RoadEnd { id: string; pick: string; say: string[]; after: Echo[]; /** 之後在城裡遇到你說的話。 */ later: string[] }

/** 一份分冊交出來的全部東西；缺的種類可以不寫。 */
export interface Pack { places?: Place[]; nooks?: Nook[]; people?: Person[]; fellows?: Fellow[]; orders?: Order[]; titles?: Title[]; things?: Thing[]; gear?: Gear[]; recipes?: Recipe[]; quests?: Quest[]; stories?: Story[]; legends?: Legend[]; rumors?: Rumor[]; letters?: Letter[]; foes?: Foe[]; arts?: Art[]; tunes?: Tune[]; scenes?: Happening[]; roads?: Road[] }

/** 查表。用 `makeBook(packs)` 建；建好就不再變。 */
export interface Book {
  get<K extends Kind>(ref: `${K}:${string}`): Shelf[K] | undefined; all<K extends Kind>(kind: K): readonly Shelf[K][]; has(ref: string): boolean;
  /** 固定不動的位置（地方、固定的敵人窩）；會走動的人與自動擺放的小物由 Ctx.where 回答。 */ spot(ref: Ref): { at: [number, number]; r: number } | null;
  /** 有沒有哪一條線的餘波會「打開」它；有的話，打開之前接不到、買不到、學不到。 */ gated(ref: Ref): boolean;
  /** 誰指向它。 */ into(ref: Ref): readonly Ref[]; /** 它指向誰（links 與本文裡的引用，不重複）。 */ out(ref: Ref): readonly Ref[];
}
export interface Shelf { place: Place; nook: Nook; person: Person; fellow: Fellow; order: Order; title: Title; thing: Thing; gear: Gear; recipe: Recipe; quest: Quest; story: Story; legend: Legend; rumor: Rumor; letter: Letter; foe: Foe; art: Art; tune: Tune; scene: Happening; road: Road }

// ---------------------------------------------------------------- 帳本
export type Coin = 'leaf';
/** hold 是暫時放著的（掉在野外的錢袋）；world:open 是舊存檔的開帳。 */
export type Acct = `bag:${string}` | `worn:${string}` | `shop:${string}` | `hold:${string}` | `world:${'found' | 'spent' | 'quest' | 'lost' | 'made' | 'open'}`;
/** 物品與錢只能「搬」，不能「變出來」。n 一定是正整數。 */
export interface Move { thing: Item | Coin; n: number; from: Acct; to: Acct }
export interface Entry$ { no: number; /** 哪一個意圖或哪一件事。 */ key: string; day: number; hour: number; why: Ref | 'open' | 'lost'; moves: Move[] }
export interface Ledger { no: number; /** 每個帳戶每種東西的餘額；0 不留。 */ bal: Record<string, Record<string, number>>; /** 最近的流水，只留最後 LOG 筆。 */ log: Entry$[] }

// ---------------------------------------------------------------- 意圖
export const ACTS = ['accept', 'drop', 'beat', 'buy', 'sell', 'make', 'equip', 'use', 'pick', 'give', 'party', 'emote', 'trust'] as const;
export type Act = (typeof ACTS)[number];
/**
 * 玩家想做的事。id 是「誰#流水號」，同一個編號只算一次。
 * accept／drop 委託或傳說；accept 配方或劍技是「請教」｜beat 做目前這一拍（choose 時 pick＝選項 id）｜buy／sell ref＝東西、to＝哪間店（place:）｜make ref＝配方
 * equip ref＝裝備（已穿著就脫下）｜use ref＝東西，to＝對誰或哪一格｜pick ref＝小角落（pick＝第幾個動詞，從 0 起）、書信（讀）、或可採的東西（to＝那一株的編號）
 * give ref＝東西、to＝人｜party ref＝同伴、pick＝'join'｜'leave'｜emote pick＝動作、to＝對誰｜trust ref＝傳說、n＝信第幾種說法
 */
export interface Intent { id: string; who: string; k: Act; ref: Ref; n?: number; pick?: string; to?: string }
/** 送出時不必自己填編號與身分。 */
export type Wish = Omit<Intent, 'id' | 'who'>;
/** 世界已經發生的事，只有伺服器（單機時是 local.ts）可以說，畫面不能直接宣稱。id 由事情本身決定。 */
export interface Witness {
  id: string; who: string;
  /** fell 打倒、spare 放過、been 走到、heard 聽到說法（ref＝傳說、n＝第幾種）或風聲、read 讀到、learn 學會（配方、劍技）、gain 得到、spend 花掉、down 倒下掉錢、back 撿回錢袋、bond 交情、fray 裝備磨損（pick＝哪一格）。 */
  k: 'fell' | 'spare' | 'been' | 'heard' | 'read' | 'learn' | 'gain' | 'spend' | 'down' | 'back' | 'bond' | 'fray' | /** 見到會這樣叫你的那個人（ref＝稱號）：條件成立就叫出來，lost 成立就不再這樣叫。 */ 'called';
  ref: Ref; n?: number; item?: Item | Coin; pick?: string;
}
export interface Ctx {
  book: Book; clock: Clock; /** 這個人現在站的地方，由伺服器填。 */ at: V3; rng: Rng;
  /** 會動的東西現在在哪裡，查不到回 null。key 是居民的身體編號（`n37`、`heling`）、小物與登環者的引用（`nook:city.x`，有很多個時回最近的）、或可採那一株的編號（`thing:raw.x@12`）。 */ where?: (key: string) => V3 | null;
}

// ---------------------------------------------------------------- 狀態
/** 進行中的一條線。 */
export interface Track { beat: string; /** 這一拍從什麼時候開始（日×24＋時）。 */ since: number; /** 已經完成幾個。 */ n: number; /** guard／wait 從什麼時候開始等。 */ wait?: number; /** 選過的選項 id，照順序。 */ picks: string[]; /** 走過的拍。 */ path: string[] }
export interface Ended { day: number; picks: string[]; times: number; /** 傳說：猜對、猜錯、沒圈。 */ guess?: 'right' | 'wrong' }
export interface Self {
  /** 收過的流水號：最大的那個，以及最近 WINDOW 個各自的結果（''＝成立，其他＝不成立的理由）。 */ top: number; seen: Record<number, string>;
  on: Record<string, Track>; done: Record<string, Ended>; /** 做過的事 → 第一次是哪一天。 */ did: Record<string, number>; /** 交情，鍵一律是 `person:身體編號`（用 `soul` 換算）。 */ bond: Record<string, number>;
  /** 傳說聽過哪幾種說法。 */ says: Record<string, number[]>; trust: Record<string, number>; open: string[]; titles: string[]; party: string[];
  /** 每件裝備磨掉多少。 */ fray: Record<string, number>; /** 每天或一輩子一次的事 → 哪一天做的。 */ once: Record<string, number>; warm: number;
}
export interface Daily {
  v: 1; ledger: Ledger; who: Record<string, Self>; /** 世界已經發生過的事 → 哪一天。 */ past: Record<string, number>;
  /** 小角落被餘波改成什麼樣子。 */ nooks: Record<string, string>; /** 餘波多給的存貨。 */ stock: Record<string, number>; /** 今天各店賣掉多少：`店|東西`。 */ sold: { day: number; n: Record<string, number> }; /** 正在被傳的風聲 → 從哪一天開始。 */ talk: Record<string, number>;
}

// ---------------------------------------------------------------- 事實
/** 發生了什麼。畫面只認這個：播放、更新手記、讓居民傳話。 */
export type Fact = { who: string } & (
  | { k: 'moves'; moves: Move[]; why: Entry$['why'] }
  | { k: 'on'; ref: Ref; beat: string } | { k: 'off'; ref: Ref }
  | { /** 一拍做完；pick 是選了哪個；next 為 null 表示整條線做完。 */ k: 'beat'; ref: Ref; beat: string; pick?: string; next: string | null }
  | { /** 還沒完：打倒了 n／of 隻，或要等到 until（日×24＋時）。 */ k: 'count'; ref: Ref; beat: string; n: number; of: number; until?: number }
  | { k: 'end'; ref: Ref; guess?: 'right' | 'wrong' } | { k: 'echo'; from: Ref; echo: Echo }
  | { k: 'wear'; slot: Slot; gear: Ref | null } | { k: 'frayed'; slot: Slot; left: number } | { k: 'bond'; with: Ref; n: number; now: number }
  | { /** 別人開始（或不再）這樣叫你。 */ k: 'title'; ref: Ref; on: boolean }
  | { k: 'did'; ref: Ref } | { k: 'heard'; ref: Ref; n: number } | { k: 'nook'; ref: Ref; verb: number } | { k: 'ate'; ref: Ref; heal: number; warm: number } | { k: 'used'; ref: Ref; to?: string }
  | { k: 'party'; ref: Ref; join: boolean } | { k: 'emote'; pick: EmoteId; to?: string } | { k: 'trust'; ref: Ref; n: number }
);
/** 不成立的理由。畫面用 daily/port.ts 的 WHY 翻成一句話。 */
export const NOS = ['bad-id', 'stale', 'bad-ref', 'not-here', 'too-far', 'not-now', 'not-yet', 'need', 'short', 'no-leaf', 'sold-out', 'not-sold', 'not-wanted', 'already', 'not-on', 'full', 'bad-pick', 'wait', 'worn-out', 'unknown-recipe', 'no-bench', 'refuse', 'asleep', 'today'] as const;
export type No = (typeof NOS)[number];
export type Result = { ok: true; /** 這是重送，什麼都沒再發生。 */ again?: true; facts: Fact[]; entry?: Entry$ } | { ok: false; why: No; again?: true };
