import * as THREE from 'three';
import type { CharacterId } from './CuteCharacters';

export type ShopItemId = 'sausage' | 'butterbeer' | 'firework' | 'apple' | 'sweetpotato';

export interface ShopItemSpec {
  id: ShopItemId;
  name: string;
  emoji: string;
  price: number;
  tag: string;
  desc: string;
  useLabel: string;
  useToast: string;
}

export const SHOP_ITEMS: ShopItemSpec[] = [
  {
    id: 'sweetpotato',
    name: '碳烤流蜜红薯',
    emoji: '🍠',
    price: 15,
    tag: '炉火现烤',
    desc: '铁皮烤炉炭火慢煨，掰开金黄流蜜、热气腾腾，冬天捧在手里最暖心！',
    useLabel: '吹吹开吃',
    useToast: '🍠 呼呼吹两口咬下金黄流蜜烤红薯！满嘴焦糖甜香，浑身暖融融～',
  },
  {
    id: 'sausage',
    name: '滋滋脆皮烤肠',
    emoji: '🌭',
    price: 18,
    tag: '现烤爆汁',
    desc: '炭火刷蜂蜜黑椒现烤，咬下去外脆里嫩、热气腾腾！',
    useLabel: '咬一口',
    useToast: '🌭 滋滋脆皮烤肠香迷糊啦！幸福感 +100，暖胃又开心～',
  },
  {
    id: 'butterbeer',
    name: '热黄油啤酒',
    emoji: '🍺',
    price: 25,
    tag: '招牌热饮',
    desc: '霍格莫德冬夜限定，绵密焦糖奶盖配温热麦香（无酒精放心喝）！',
    useLabel: '干一杯',
    useToast: '🍺 咕嘟咕嘟干杯热黄油啤酒！嘴角沾了一圈甜甜的奶盖泡沫～',
  },
  {
    id: 'firework',
    name: '魔法圣诞烟花筒',
    emoji: '🎇',
    price: 30,
    tag: '丝绸光轨',
    desc: '脚前立箱喷射细金火花，直冲夜空绽放 6 枚丝绸光轨绚丽烟花！',
    useLabel: '立刻燃放',
    useToast: '🎇 嗖——砰！丝绸光轨魔法烟花已在眼前夜空璀璨绽放！',
  },
  {
    id: 'apple',
    name: '红彤彤圣诞平安果',
    emoji: '🍎',
    price: 20,
    tag: '可吃可送人',
    desc: '系着红丝带的平安夜红苹果，可以自己吃，也能送给任意小伙伴触发彩蛋对话！',
    useLabel: '啃一口',
    useToast: '🍎 咔嚓咬下一口脆甜平安果，祝你岁岁平安、天天开心！',
  },
];

export type ShopId =
  | 'butterbeer-cart'
  | 'mulled-cider-stall'
  | 'hot-cocoa-stall'
  | 'sweet-potato-cart';

export interface ShopSpot {
  id: ShopId;
  name: string;
  vendorName: string;
  vendorId: CharacterId;
  x: number;
  z: number;
  radius: number;
  greeting: string;
  featuredItems: ShopItemId[];
}

export const SHOP_SPOTS: ShopSpot[] = [
  {
    id: 'sweet-potato-cart',
    name: '炭火烤红薯小推车',
    vendorName: '暖炉大叔的烤薯车',
    vendorId: 'lulu',
    x: 12.4,
    z: 10.2,
    radius: 3.8,
    greeting: '他噜噜的！刚出炉的流蜜烤红薯烫手着呢，掰开全是金黄糖心，快来买一颗暖暖手！',
    featuredItems: ['sweetpotato', 'sausage', 'butterbeer', 'apple', 'firework'],
  },
  {
    id: 'butterbeer-cart',
    name: '热黄油啤酒 & 烤肠车',
    vendorName: '轻松熊店长',
    vendorId: 'rilakkuma',
    x: -11.4,
    z: 5.6,
    radius: 4.1,
    greeting: '慢悠悠营业中～来一杯热乎乎的黄油啤酒，再配一根滋滋烤肠或烤红薯最惬意啦！',
    featuredItems: ['butterbeer', 'sausage', 'sweetpotato', 'apple', 'firework'],
  },
  {
    id: 'mulled-cider-stall',
    name: '噜噜的平安果 & 烤肠铺',
    vendorName: '噜噜掌柜',
    vendorId: 'lulu',
    x: -13.5,
    z: -20.6,
    radius: 4.5,
    greeting: '他噜噜的！欢迎光临！刚出炉的脆皮烤肠、流蜜红薯和大红平安果全都是头等好货！',
    featuredItems: ['sausage', 'apple', 'sweetpotato', 'butterbeer', 'firework'],
  },
  {
    id: 'hot-cocoa-stall',
    name: '噜妹的星空烟花 & 热饮屋',
    vendorName: '噜妹店长',
    vendorId: 'lumei',
    x: 13.5,
    z: -20.6,
    radius: 4.5,
    greeting: '欢迎呀～买一筒丝绸光轨魔法烟花去冰湖边或摩天轮最高点燃放，超级浪漫哦！',
    featuredItems: ['firework', 'butterbeer', 'apple', 'sweetpotato', 'sausage'],
  },
];

export type InteriorShopId = 'blindbox' | 'boutique' | 'bakery' | 'florist';

export interface InteriorShopSpot {
  id: InteriorShopId;
  name: string;
  subtitle: string;
  emoji: string;
  pos: [number, number, number];
  rotY: number;
  doorRadius: number;
}

export const INTERIOR_SHOP_SPOTS: InteriorShopSpot[] = [
  {
    id: 'blindbox',
    name: '圣诞盲盒 & 扭蛋潮玩馆',
    subtitle: '3D 角色盲盒 · 发光扭蛋机 · 9 张奇境漫画盲盒',
    emoji: '🎁',
    pos: [-12.2, 0, 27.2],
    rotY: 0,
    doorRadius: 5.8,
  },
  {
    id: 'boutique',
    name: '圣诞魔法精品服装屋',
    subtitle: '学院长袍围巾 · 毛绒圣诞大衣 · 迷你娃衣展架',
    emoji: '👗',
    pos: [12.2, 0, 27.2],
    rotY: 0,
    doorRadius: 5.8,
  },
  {
    id: 'bakery',
    name: '星光圣诞烘焙屋',
    subtitle: '透明玻璃立体草莓蛋糕 & 现烤牛角包',
    emoji: '🥐',
    pos: [-25.2, 0, 27.2],
    rotY: 0,
    doorRadius: 5.6,
  },
  {
    id: 'florist',
    name: '冬日星光花艺馆',
    subtitle: '圣诞红花束 · 松果花环 · 暖灯花房',
    emoji: '💐',
    pos: [25.2, 0, 27.2],
    rotY: 0,
    doorRadius: 5.6,
  },
];

/** 发光扭蛋机可开出的圣诞小配饰 + 角色特征专属物品 */
export interface GashaponPrize {
  id: string;
  name: string;
  emoji: string;
  category: '圣诞小配饰' | '角色特征物品';
  rarity: 'SSR' | 'SR' | 'R';
  desc: string;
}

export const GASHAPON_PRIZES: GashaponPrize[] = [
  { id: 'acc-hat', name: '迷你红丝绒圣诞帽', emoji: '🎅', category: '圣诞小配饰', rarity: 'R', desc: '蓬松白毛球滚边，戴上秒变圣诞小精灵！' },
  { id: 'acc-antler', name: '闪亮麋鹿角发箍', emoji: '🦌', category: '圣诞小配饰', rarity: 'SR', desc: '熊妹同款毛绒麋鹿角，带一颗亮红小铃铛！' },
  { id: 'acc-bow', name: '鎏金红丝绒蝴蝶结', emoji: '🎀', category: '圣诞小配饰', rarity: 'R', desc: '精致立体丝绒大蝴蝶结，甜美氛围满分！' },
  { id: 'acc-scarf', name: '雪花羊绒针织围巾', emoji: '🧣', category: '圣诞小配饰', rarity: 'SR', desc: '红白刺绣六瓣雪花纹样，冬夜暖呼呼！' },
  { id: 'acc-bell', name: '平安夜星愿金铃铛', emoji: '🔔', category: '圣诞小配饰', rarity: 'SSR', desc: '轻轻一晃会响起清脆八音盒好运铃音！' },
  { id: 'char-tangerine', name: '噜噜头顶幸运小橘子', emoji: '🍊', category: '角色特征物品', rarity: 'SSR', desc: '噜噜最宝贝的头顶小橘子！附赠语音：「他噜噜的，分你一半好运！」' },
  { id: 'char-sprout', name: '噜妹头顶元气小嫩芽', emoji: '🌱', category: '角色特征物品', rarity: 'SR', desc: '迎着雪花依然绿油油的双叶小嫩芽！' },
  { id: 'char-apple', name: '吉伊卡哇怀里红苹果', emoji: '🍎', category: '角色特征物品', rarity: 'SSR', desc: '吉伊戴着红绿条纹手套紧紧捧着的平安红苹果！' },
  { id: 'char-camera', name: '小八猫的星空拍立得', emoji: '📷', category: '角色特征物品', rarity: 'SR', desc: '小八用来记录雪夜和朋友笑脸的珍贵小相机！' },
  { id: 'char-weapon', name: '乌萨奇的闪光小棒棒', emoji: '✨', category: '角色特征物品', rarity: 'SR', desc: '乌萨奇最爱的活力神器，「呀哈——！」' },
  { id: 'char-pancake', name: '轻松熊的蜂蜜松饼盘', emoji: '🥞', category: '角色特征物品', rarity: 'R', desc: '淋满琥珀枫糖浆与融化黄油的慵懒下午茶！' },
  { id: 'char-tonkatsu', name: '炸猪排的黄金面包糠小碗', emoji: '🍤', category: '角色特征物品', rarity: 'R', desc: '金黄酥脆 99% 肥肉 1% 瘦肉的暖心纪念徽章！' },
];

/** 9 张定制「圣诞小镇 + 动画角色玩耍」漫画图片盲盒目录 */
export interface ComicCardSpec {
  id: number;
  title: string;
  subtitle: string;
  url: string;
  characters: string;
  rarity: 'SSR 隐藏款' | 'SR 纪念款' | 'R 甜蜜款';
}

export const COMIC_BLIND_BOX_CARDS: ComicCardSpec[] = [
  { id: 1, title: '雪地堆雪人 · 噜噜 & 噜妹', subtitle: '「他噜噜的！咱们堆的雪人全广场最圆！」', url: './comic-cards/card_01.webp', characters: '噜噜 & 噜妹', rarity: 'SSR 隐藏款' },
  { id: 2, title: '暖炉烤红薯 · Chiikawa 三小只', subtitle: '热气腾腾流蜜烤红薯，三小只眼睛都看直啦！', url: './comic-cards/card_02.webp', characters: '吉伊 / 小八 / 乌萨奇', rarity: 'SR 纪念款' },
  { id: 3, title: '摩天轮星空烟花 · 44m 高空浪漫', subtitle: '和噜噜噜妹一起在发光吊舱里看漫天烟花绽放', url: './comic-cards/card_03.webp', characters: '噜噜 & 噜妹', rarity: 'SSR 隐藏款' },
  { id: 4, title: '圣诞盲盒店拆盒时刻 · 轻松熊兄妹', subtitle: '一发入魂抽出隐藏款，轻松熊和熊妹在柜台鼓掌！', url: './comic-cards/card_04.webp', characters: '轻松熊 & 熊妹', rarity: 'SR 纪念款' },
  { id: 5, title: '暖灯干杯黄油啤酒 · 角落生物小队', subtitle: '碰杯绵密焦糖奶盖，角落小伙伴们也举起小杯子', url: './comic-cards/card_05.webp', characters: '角落生物 5 只', rarity: 'R 甜蜜款' },
  { id: 6, title: '月光镜面冰湖牵手滑冰', subtitle: '冰晶宫倒映在冰面上，和三小只与噜噜一起优雅滑行', url: './comic-cards/card_06.webp', characters: '三小只 & 噜噜', rarity: 'SR 纪念款' },
  { id: 7, title: '精品服装屋试穿情侣圣诞斗篷', subtitle: '红金学院围巾配毛绒斗篷，噜妹和熊妹在挑迷你娃衣', url: './comic-cards/card_07.webp', characters: '噜妹 & 熊妹', rarity: 'R 甜蜜款' },
  { id: 8, title: '石砌教堂门前共点玻璃烛灯', subtitle: '钟声回荡雪夜，和白熊猫咪炸猪排一起点亮平安烛火', url: './comic-cards/card_08.webp', characters: '白熊 / 猫咪 / 炸猪排', rarity: 'R 甜蜜款' },
  { id: 9, title: '圣诞树下全家福 · 交换平安果', subtitle: '圣诞快乐，全员小伙伴一起陪你过！', url: './comic-cards/card_09.webp', characters: '全明星大合影', rarity: 'SSR 隐藏款' },
];

export const FERRIS_WHEEL_BOARDING = {
  x: 27.5,
  z: -62.5,
  radius: 13.5,
  name: '冰晶星空摩天轮',
};

export const CRYSTAL_PALACE_BOARDING = {
  x: -29.0,
  z: -57.5,
  radius: 13.5,
  name: '极光暖金冰晶宫',
};

export const CABLE_CAR_BOARDING = {
  x: -11.5,
  z: -28.8,
  radius: 7.2,
  name: '阿尔卑斯城堡高空缆车站',
};

export interface CharacterDialogueSet {
  title: string;
  lines: string[];
  giftReactions: Record<ShopItemId, string>;
}

export const CHARACTER_DIALOGUES: Record<CharacterId, CharacterDialogueSet> = {
  lulu: {
    title: '🍊 圣诞噜噜',
    lines: [
      '他噜噜的！圣诞快乐！这满广场的暖灯和雪花，全都是为了等你来逛的！',
      '他噜噜的！刚出炉的烤红薯和烤肠香味把我魂都勾走了，快买来咱俩一人一半！',
      '他噜噜的！街口那家透明玻璃盲盒店能抽出我和你们的专属漫画卡片，快推门进去抽！',
      '他噜噜的！去敲一下西边石砌教堂的大铜钟吧，钟声一响屋檐的雪全震下来，超带感！',
    ],
    giftReactions: {
      sweetpotato: '他噜噜的！！刚出炉流蜜的烤红薯烫手又香甜，呼呼吹两口，幸福得要起飞啦！',
      apple: '他噜噜的！！这么大一颗红通通的平安果送给我？！祝你和身边的伙伴岁岁平平安安，贴贴！',
      sausage: '他噜噜的！！竟然请我吃滋滋脆皮烤肠！呜呜太香了，你简直是圣诞老人本人！',
      butterbeer: '他噜噜的！热黄油啤酒配下雪天简直绝配，吨吨吨——干杯！',
      firework: '他噜噜的！哇塞是丝绸光轨魔法烟花！快放上天把整个圣诞夜都点亮！',
    },
  },
  lumei: {
    title: '🌱 圣诞噜妹',
    lines: [
      '噜噜刚才又在念叨“他噜噜的”啦～不过今晚的圣诞树和丝绸烟花真的好温柔呀！',
      '街边那家圣诞服装屋里有超可爱的迷你娃衣架，快推门进去看看呀～',
      '西边石砌教堂门前的 6 盏玻璃烛灯可以一盏一盏点亮，特别有平安夜仪式感呢！',
    ],
    giftReactions: {
      sweetpotato: '哇～金黄流蜜的热烤红薯！捧在手里暖乎乎的，谢谢你呀～',
      apple: '呀！好甜好漂亮的平安果～谢谢你呀，圣诞夜一定要平平安安、甜甜蜜蜜！',
      sausage: '热乎乎的烤肠！分噜噜半根，剩下的我偷偷吃掉嘻嘻～',
      butterbeer: '暖呼呼的奶盖好绵密呀～喝完手心都暖起来了！',
      firework: '哇～我们一起数三二一放烟花吧，许个圣诞愿望一定灵！',
    },
  },
  chiikawa: {
    title: '🎀 吉伊卡哇',
    lines: [
      '哇……呜！（双手紧紧捧着红苹果，开心得原地小碎步转圈圈！）',
      '咿呀——！（指着天上丝绸般绽放的烟花，眼睛亮晶晶的，脸蛋红扑扑！）',
      '呜哇♪（悄悄盯着烤红薯小推车冒出的热气，咽了咽口水！）',
    ],
    giftReactions: {
      sweetpotato: '哇呜——！（小心翼翼吹凉金黄烤红薯咬了一大口，幸福得眯起眼睛！）',
      apple: '哇——！！（收下平安果感动得眼里泛起小星星，开心地递给你一颗小糖果！）',
      sausage: '唔姆唔姆！（大口吃着烤肠，腮帮子鼓鼓囊囊超级满足！）',
      butterbeer: '咕嘟……哈啊♪（喝完热黄油啤酒留了一圈小白胡子，萌翻啦！）',
      firework: '哇呀——！（看着烟花蹦蹦跳跳拍起小红绿手套！）',
    },
  },
  hachiware: {
    title: '🐱 小八猫',
    lines: [
      '圣诞快乐呀！盲盒店里的扭蛋机听说能扭出我的星空相机和圣诞小配饰呢！',
      '前面烤红薯推车的炭火好暖和，要不要买一颗热乎乎的红薯分着吃？',
      '只要大家聚在暖灯下面一起听教堂钟声看雪，就什么烦恼都没有啦，对吧！',
    ],
    giftReactions: {
      sweetpotato: '哇！热腾腾的碳烤红薯！掰成两半大家一起吃最美味啦！',
      apple: '哇！是平安果吗？！太贴心啦，祝你们圣诞快乐、每天都有好事发生！',
      sausage: '好香的烤肠！我要和吉伊还有乌萨奇一起分享！',
      butterbeer: '温温热热的黄油啤酒，感觉整只猫都被治愈了呢！',
      firework: '丝绸光轨烟花太耀眼啦！快拍一张明信片留念吧！',
    },
  },
  usagi: {
    title: '🐰 乌萨奇',
    lines: [
      '呀哈——！呜啦！（活力满格蹦到半空，对着圣诞烟花比耶！）',
      '普鲁鲁鲁——！（手里转着小灯笼，看起来已经在烤红薯和烤肠车前排过三次队了！）',
      '哈？！呀哈！（神秘地朝盲盒潮玩馆一指，催你快进去狂扭扭蛋机！）',
    ],
    giftReactions: {
      sweetpotato: '呜啦呀哈——！！（一口炫掉半颗流蜜烤红薯，烫得呼呼吐气超开心！）',
      apple: '呀哈——！！（一口把平安果抛起来又精准接住，竖起大拇指！）',
      sausage: '呜啦呀哈！！（三秒炫完一根烤肠，眼里闪着“再来一根”的光！）',
      butterbeer: '普哈——！！（豪爽干杯，奶盖沾满鼻尖也毫不在意！）',
      firework: '呜啦啦啦——！！（兴奋得围着广场狂奔一圈庆祝放烟花！）',
    },
  },
  rilakkuma: {
    title: '🐻 轻松熊',
    lines: [
      '下雪天最适合什么也不干，捧一颗热烤红薯、喝杯热黄油啤酒啦……',
      '不用着急慢慢逛哦～街边的烘焙屋、服装屋和盲盒店都可以推门进去慢慢看。',
      '听着教堂悠扬的钟声，都快幸福得打盹了。',
    ],
    giftReactions: {
      sweetpotato: '软糯糯香甜甜的烤红薯……简直是冬日懒人最佳伴侣～',
      apple: '哇，红彤彤的平安果……谢谢你，今晚可以安心睡个好觉啦。',
      sausage: '太懂我啦！热腾腾的烤肠配雪景，满分惬意～',
      butterbeer: '咕嘟一口热黄油啤酒，整只熊都融化在暖灯里了。',
      firework: '躺着看漫天丝绸烟花也很棒呢，真漂亮呀～',
    },
  },
  korilakkuma: {
    title: '🦌 熊妹',
    lines: [
      '嘿嘿～服装屋里的迷你娃衣架超级精致，我刚刚在镜子前转了好几圈呢！',
      '我想去坐冰湖那边发着光的摩天轮，在最高的地方一定能摸到星星！',
      '刚才看到噜噜在那边大喊“他噜噜的”，笑得我蝴蝶结都歪啦～',
    ],
    giftReactions: {
      sweetpotato: '耶！甜甜的流蜜烤红薯最好吃啦，手心都暖烘烘的！',
      apple: '哇！是我最喜欢的甜甜红苹果！送你一个大大的圣诞抱抱！',
      sausage: '耶！脆皮烤肠最好吃啦，咬下去咔嚓响！',
      butterbeer: '甜甜的奶盖像小雪花一样，好喜欢！',
      firework: '砰砰砰！好绚丽的烟花呀，我们再放一筒好不好！',
    },
  },
  shirokuma: {
    title: '🐻‍❄️ 白熊',
    lines: [
      '好冷呀……多亏了粉色针织围巾和烤红薯炉子的暖光，感觉舒服多了。',
      '教堂门前的玻璃烛灯点亮之后暖暖的，我们一起去点亮它们吧。',
    ],
    giftReactions: {
      sweetpotato: '好暖和的烤红薯！捧在爪子里瞬间不冷了，谢谢你！',
      apple: '谢谢你的平安果，捧在手心里暖暖的，圣诞快乐呀。',
      sausage: '刚烤好的热烤肠！太救命了，立刻就不冷啦～',
      butterbeer: '热黄油啤酒让全身都暖起来了，谢谢你！',
      firework: '暖金色的烟花像大大的篝火一样温暖呢。',
    },
  },
  penguin: {
    title: '🐧 企鹅？',
    lines: [
      '我戴上圣诞帽之后，看起来应该更像正宗企鹅了吧……大概？',
      '盲盒店货架上摆满五颜六色的小盒子，推门进去还能听到清脆的门铃声哦！',
    ],
    giftReactions: {
      sweetpotato: '虽然我喜欢小黄瓜，但冬天热腾腾的烤红薯实在太香了！',
      apple: '平安夜的红苹果好香甜，谢谢！',
      sausage: '滋滋烤肠真香呀，趁热吃一口！',
      butterbeer: '热黄油啤酒的味道好神奇，甜甜暖暖的！',
      firework: '哇，烟花倒映在冰湖上的样子太美了！',
    },
  },
  tonkatsu: {
    title: '🍤 炸猪排',
    lines: [
      '我可是 99% 肥肉 1% 瘦肉的炸猪排，戴上红围巾和圣诞帽也依然香脆！',
      '烤红薯和烤肠的香味好熟悉呀，感觉大家都是热腾腾的冬日美食伙伴呢～',
    ],
    giftReactions: {
      sweetpotato: '焦香焦香的烤红薯！和我一样金黄诱人，满分！',
      apple: '谢谢你特意送我平安果！感觉自己也被好好珍惜着呢，开心！',
      sausage: '同为香喷喷的美食界顶流，这根烤肠我给满分！',
      butterbeer: '配一杯热黄油啤酒刚刚好解腻，太满足啦！',
      firework: '金色烟花闪闪发光，像刚炸好的酥脆面包糠一样耀眼！',
    },
  },
  neko: {
    title: '🐈 猫咪',
    lines: [
      '有点害羞……但是推门走进温暖的小店听见门铃响，感觉好安心。',
      '系上红色小蝴蝶结，希望能把圣诞的好运也分给你一点点。',
    ],
    giftReactions: {
      sweetpotato: '热呼呼甜甜的烤红薯……谢谢你分享给我，喵♪',
      apple: '谢、谢谢你的平安果！我会好好珍藏这份心意的……喵♪',
      sausage: '哇，好香的烤肠……我小口慢慢吃，超级开心！',
      butterbeer: '暖暖甜甜的，喝完心里软乎乎的。',
      firework: '烟花好美呀……能和你一起看雪看烟花真好。',
    },
  },
  tokage: {
    title: '🦕 蜥蜴',
    lines: [
      '嘘——小声点，我其实是伪装成蜥蜴的小恐龙，圣诞帽上的小铃铛帮我保密哦！',
      '新改建的童话圣诞城堡和极光冰晶宫配在一起，像走进绘本里一样。',
    ],
    giftReactions: {
      sweetpotato: '好甜的烤红薯！谢谢你，祝你和身边的伙伴永远暖洋洋的～',
      apple: '谢谢你的平安果！祝你和身边的伙伴永远幸福平安～',
      sausage: '热腾腾的烤肠真好吃，力量满满！',
      butterbeer: '干杯！今晚的冬夜风都变得温柔起来了。',
      firework: '哇，漫天烟花把整个冰湖都映亮啦！',
    },
  },
};

export interface InteractableNpcSpot {
  id: string;
  charId: CharacterId;
  x: number;
  z: number;
  scale: number;
}

export type NearbyTarget =
  | { kind: 'interior'; shop: InteriorShopSpot; dist: number }
  | { kind: 'shop'; shop: ShopSpot; dist: number }
  | { kind: 'npc'; npc: InteractableNpcSpot; dist: number }
  | { kind: 'ferris'; dist: number }
  | { kind: 'palace'; dist: number }
  | { kind: 'cablecar'; dist: number };

const npcSpotsRegistry = new Map<string, InteractableNpcSpot>();

export function registerInteractableNpc(id: string, charId: CharacterId, x: number, z: number, scale: number) {
  npcSpotsRegistry.set(id, { id, charId, x, z, scale });
}

export function unregisterInteractableNpc(id: string) {
  npcSpotsRegistry.delete(id);
}

/** 查找玩家身边最近的可互动目标（优先推门小店/摊位/摩天轮，其次 NPC） */
export function findNearestInteractable(px: number, pz: number): NearbyTarget | null {
  let best: NearbyTarget | null = null;
  let bestScore = Infinity;

  // 1. 4 栋可推门进入的透明玻璃 3D 小店
  for (const ishop of INTERIOR_SHOP_SPOTS) {
    const d = Math.hypot(px - ishop.pos[0], pz - ishop.pos[2]);
    if (d <= ishop.doorRadius && d * 0.72 < bestScore) {
      best = { kind: 'interior', shop: ishop, dist: d };
      bestScore = d * 0.72;
    }
  }

  // 2. 摩天轮 / 水晶宫 / 城堡缆车站登乘区
  const ccDist = Math.hypot(px - CABLE_CAR_BOARDING.x, pz - CABLE_CAR_BOARDING.z);
  if (ccDist <= CABLE_CAR_BOARDING.radius && ccDist * 0.62 < bestScore) {
    best = { kind: 'cablecar', dist: ccDist };
    bestScore = ccDist * 0.62;
  }

  const pDist = Math.hypot(px - CRYSTAL_PALACE_BOARDING.x, pz - CRYSTAL_PALACE_BOARDING.z);
  if (pDist <= CRYSTAL_PALACE_BOARDING.radius && pDist * 0.64 < bestScore) {
    best = { kind: 'palace', dist: pDist };
    bestScore = pDist * 0.64;
  }

  const fDist = Math.hypot(px - FERRIS_WHEEL_BOARDING.x, pz - FERRIS_WHEEL_BOARDING.z);
  if (fDist <= FERRIS_WHEEL_BOARDING.radius && fDist * 0.65 < bestScore) {
    best = { kind: 'ferris', dist: fDist };
    bestScore = fDist * 0.65;
  }

  // 3. 户外集市摊位 & 烤红薯小推车
  for (const shop of SHOP_SPOTS) {
    const d = Math.hypot(px - shop.x, pz - shop.z);
    if (d <= shop.radius && d * 0.85 < bestScore) {
      best = { kind: 'shop', shop, dist: d };
      bestScore = d * 0.85;
    }
  }

  // 4. 全部广场与城镇互动 NPC
  npcSpotsRegistry.forEach((npc) => {
    const d = Math.hypot(px - npc.x, pz - npc.z);
    if (d <= 3.35 && d < bestScore) {
      best = { kind: 'npc', npc, dist: d };
      bestScore = d;
    }
  });

  return best;
}

/** 摩天轮实时吊舱世界坐标 */
export const ferrisRideLiveState = {
  riding: false,
  cabinIndex: 0,
  cabinWorldPos: new THREE.Vector3(27.5, 6.2, -69),
  altitudeMeters: 6.2,
  wheelCenterPos: new THREE.Vector3(27.5, 25.4, -69),
};

/** 阿尔卑斯高空缆车实时坐标与行程进度（0 = 山下湖畔站，1 = 山顶城堡站） */
export const cableCarLiveState = {
  riding: false,
  direction: 1 as 1 | -1,
  progress: 0,
  speedBoost: false,
  cabinWorldPos: new THREE.Vector3(-13.0, 3.0, -28.8),
  altitudeMeters: 3.0,
};

/** 玩家使用食物/饮品/送礼/燃放烟花时的 3D 手持物与欢呼动作同步状态 */
export const playerEmoteLiveState: {
  kind: 'eat' | 'sweetpotato' | 'drink' | 'apple' | 'gift' | 'firework' | null;
  startedAt: number;
  until: number;
} = {
  kind: null,
  startedAt: 0,
  until: 0,
};

export function triggerPlayerEmote(
  kind: 'eat' | 'sweetpotato' | 'drink' | 'apple' | 'gift' | 'firework',
  durationMs = 3200
) {
  const now = performance.now();
  playerEmoteLiveState.kind = kind;
  playerEmoteLiveState.startedAt = now;
  playerEmoteLiveState.until = now + durationMs;
}

/** 玩家实时朝向 */
export const playerFacingLiveState = {
  yaw: Math.PI,
};

/** 玩家燃放烟花请求队列 */
export interface FireworkLaunchRequest {
  count: number;
  fromPlayerGround?: boolean;
  originX?: number;
  originZ?: number;
  highAltitude?: boolean;
  shape?: 'normal' | 'heart' | 'rainbow-chaos';
}

export const fireworkQueue: FireworkLaunchRequest[] = [];

export function enqueueFireworks(req: FireworkLaunchRequest) {
  fireworkQueue.push(req);
}
