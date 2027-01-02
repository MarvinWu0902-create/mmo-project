/** 名冊：居民的名字與個性依編號固定。作息、住處與長相怎麼改，玩家認識的人都還是同一個人。每兩個字是一個名字。 */
const NAMES = [
  '木針棉歌竹籃杉籃霧尾木鹽竹蜜櫟籃陶窗木灰藍鹽柚橋椿芽栗根苔根櫟火棉根楓錘燈火杉遠杉圓霧安蕨橋栗安菱歌蕨鐘木鐘葉圓燈尾松雨柚川蘆圓苔歌麥灰櫟燈棉窗蕨尾榛窗茶歌石蜜椿橋松火杉澤栗錘燈影茶蜜木安石根露安露丘岩蜜櫟枝露舟露影茶暖',
  '櫟川燈朮燈澤棉籃槐圓木線霧鈴岩雨岩灰柚歌松錘榛川苔窗陶穗禾灰霧圓禾根石鈴露灰椿蜜蕨澤藍尾榛影石橋燈安麥遠苔影楓舟銅枝楓歌槐鹽棉灰棉朮陶舟麥鐘露鐘藍穗陶線苔朮木歌藍鐘葉枝椿雨葉川霧燈槐籃禾針藍歌苔錘霧針柚舟松丘楓遠石朮苔鹽',
  '栗雨岩尾櫟安禾蜜槐根麥根栗燈杉丘茶線陶朮栗朮豆穗栗鐘露籃霧川棉穗茶澤椿鹽椿灰茶朮梧線陶圓槐錘榛丘茶鈴杉枝棉鐘禾枝葉橋梧蜜松窗楓火燈圓茶尾燈灰竹雨栗丘木根蘆橋燈穗岩川禾尾葉暖露鹽陶蜜霧鹽杉川苔澤柚鐘葉灰槐枝柚遠銅線茶影燈針',
  '藍朮葉錘竹川榛錘杉安梧錘豆橋陶灰麥針霧丘豆蜜菱澤棉橋麥丘栗澤露澤菱火岩火竹澤霧澤松影松蜜石丘葉鈴豆鈴木燈柚鈴石歌葉線麥燈栗枝椿圓棉針菱灰松針櫟線椿針銅針栗圓楓橋豆安石火棉安銅鈴栗穗榛蜜苔穗茶根葉鐘苔枝蘆籃榛灰椿根霧火菱蜜',
  '木蜜陶鹽禾影禾鐘銅尾豆根麥橋椿穗麥影柚安槐穗陶枝松暖露芽椿朮葉影菱鹽竹火銅圓槐朮蘆安霧影露錘陶根銅川榛朮茶圓蕨歌竹針銅灰麥尾霧枝櫟灰榛鹽菱窗榛澤木舟竹鈴石暖茶火豆雨蕨針藍蜜石枝禾丘石雨楓鐘苔舟禾窗蘆枝竹根柚雨麥籃麥窗椿枝',
  '露根露蜜栗針岩丘櫟針蘆丘石錘梧籃椿鐘藍根椿窗栗火榛安蕨籃櫟鈴苔丘銅影梧灰苔線松遠櫟芽椿遠豆丘杉錘槐火杉窗木圓柚錘松鈴岩穗茶雨豆芽木雨櫟蜜蕨窗藍雨梧舟竹線楓影禾暖菱針櫟尾藍火岩燈豆川露窗麥雨陶鈴蘆雨槐針葉窗杉影茶鹽銅澤蘆針',
  '槐鐘槐影槐鈴石窗茶鐘藍錘石芽霧錘柚根柚澤楓灰菱線蘆澤葉舟茶枝霧穗陶尾茶窗葉蜜竹鹽竹安蕨錘石尾蘆舟椿安椿歌楓鈴榛芽竹圓栗灰松歌苔籃苔安霧暖銅蜜菱圓銅火燈丘陶火藍燈松朮豆朮梧歌燈歌松橋杉根榛穗陶芽棉鹽槐澤櫟雨楓澤石川霧橋菱枝',
  '藍芽苔芽松鐘松安杉橋栗歌竹丘露雨栗影杉鐘蘆鈴梧穗竹芽竹歌松鹽岩針木枝榛舟燈窗陶影木丘燈暖梧燈榛雨梧窗蕨圓豆灰梧芽禾雨石線蘆蜜櫟歌榛尾麥穗蘆芽木火石圓麥鹽禾橋霧籃銅舟露歌茶安蕨芽藍鈴松圓菱鈴櫟影木遠藍圓蘆鐘豆燈茶遠槐線櫟遠',
  '栗川麥舟楓燈苔火石影葉澤葉鹽椿燈杉芽葉尾楓枝梧火梧丘麥安豆鹽蕨安銅窗槐尾葉芽櫟鹽菱舟燈橋銅雨木澤棉暖苔燈槐丘柚燈蕨雨蘆燈棉丘銅根露暖露朮棉川霧鐘豆澤槐雨蕨朮露川梧遠露火豆火椿籃栗暖竹尾椿暖梧針蘆火石安露橋燈蜜燈錘岩枝楓尾',
].join('');
/** w 溫和、g 暴躁、s 害羞、c 多話、d 出神。 */
const TRAITS = [
  'wssgdgsdcsccdwdwwwgwgwsdcdswddswddcscwcwwcdccdgcggcwdcwwwggddwcdgdwwdgdgcssssccsdcgsgsssdcgswdgwwsggdsscddgdscwsscswscssdcswcdgdcgcgwscwgcwgsdwgsggsgdcgcgdggdgdddwcc',
  'sgsgdccgswwsgwgdsgwdsccdggsswcswgwgdsgddcscddsgwdwcdwcgssgswwsswggcsscggwcsgsgdwwsdcssgwgcgcwscgwdcsccwgwcwdgdscccsscsgswdddwcgcsswdgscwwwcwcdgwccdgswswscdgwdddccdcs',
  'sdgdwscsgdwwcggsdswggscscwwsgwgdswgdwsswgscwsswssddwcswsdwdwwwsdwdcsddgdssdgcddsdsswwwgggwscwddgwsscdsgdcddcgcdggcwwccsgsgsccggdwdgwgwssgwccwdwcwwwdgsssgddswscgwwssd',
].join('');
export type Trait = 'warm' | 'grumpy' | 'shy' | 'chatty' | 'dreamy';
const TRAIT: Record<string, Trait> = { w: 'warm', g: 'grumpy', s: 'shy', c: 'chatty', d: 'dreamy' };
export const LISTED = TRAITS.length;
export const listed = (i: number): { name: string; trait: Trait } | null => (i < LISTED ? { name: NAMES.slice(i * 2, i * 2 + 2), trait: TRAIT[TRAITS[i]!]! } : null);
