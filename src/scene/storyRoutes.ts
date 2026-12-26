import type { CharacterId } from './CuteCharacters';

export type StoryRouteId = 'lulu-lumei' | 'chiikawa-trio';
export type StoryStepId = 'dig' | 'roast' | 'pick' | 'enchant' | 'finale';
export type StoryStampId = 'sweetpotato' | 'apple';

export interface StoryStepConfig {
  id: StoryStepId;
  shortTitle: string;
  landmarkName: string;
  emoji: string;
  waypoint: [number, number, number];
  hint: string;
  introLine: string;
  actionButtonLabel: string;
  successLine: string;
  easterEggLine?: string;
}

export interface StoryRouteConfig {
  id: StoryRouteId;
  name: string;
  badge: string;
  moodTag: string;
  leadCharacter: CharacterId;
  partnerCharacters: CharacterId[];
  accentColor: string;
  cardGradient: string;
  stampReward: StoryStampId;
  stampTitle: string;
  stampEmoji: string;
  finaleFireworkShape: 'heart' | 'rainbow-chaos';
  polaroidTitle: string;
  polaroidSubtitle: string;
  polaroidQuote: string;
  polaroidImageUrl: string;
  steps: StoryStepConfig[];
}

export const STORY_WAYPOINTS = {
  garden: [-20.5, 0.08, -29.5] as [number, number, number],
  cart: [12.4, 0.08, 10.2] as [number, number, number],
  appleTree: [-31.2, 0.08, -24.5] as [number, number, number],
  magicAltar: [-34.2, 0.08, -29.5] as [number, number, number],
  treeFinale: [0, 0.08, 11.4] as [number, number, number],
  bridgeFinale: [11.8, 0.25, -27.6] as [number, number, number],
};

/**
 * 纯数据驱动双线剧情配置（复用同一张地图与 4 步通用手势小交互组件）
 */
export const STORY_ROUTES: Record<StoryRouteId, StoryRouteConfig> = {
  'lulu-lumei': {
    id: 'lulu-lumei',
    name: '噜噜 & 噜妹 · 暖冬治愈线',
    badge: '线 A · 浪漫治愈',
    moodTag: '暖呼呼的双向奔赴',
    leadCharacter: 'lulu',
    partnerCharacters: ['lumei'],
    accentColor: '#ffb347',
    cardGradient: 'linear-gradient(155deg, #3b1c2e 0%, #1d1b44 62%, #2c1b36 100%)',
    stampReward: 'sweetpotato',
    stampTitle: '暖心红薯章',
    stampEmoji: '🍠',
    finaleFireworkShape: 'heart',
    polaroidTitle: '平安夜暖心之约 · 噜噜 & 噜妹',
    polaroidSubtitle: '暖金爱心烟花下的热红薯与魔法平安果',
    polaroidQuote: '「他噜噜的！热乎乎的金心红薯分你一半，圣诞快乐，我一直都在这里陪你过～」',
    polaroidImageUrl: './comic-cards/card_01.webp',
    steps: [
      {
        id: 'dig',
        shortTitle: '1. 菜园挖红薯',
        landmarkName: '镇后坡雪地小红薯菜园',
        emoji: '🌱',
        waypoint: STORY_WAYPOINTS.garden,
        hint: '前往镇后坡雪地小菜园，按节奏连点 3 下刨雪拔出红薯！',
        introLine: '噜噜：「他噜噜的！雪地菜园里埋着最甜的霜打红薯，咱们亲手刨一颗给噜妹暖暖手！」',
        actionButtonLabel: '⛏️ 刨雪拔红薯',
        successLine: '啵——！一颗饱满滚圆的霜打小红薯带着雪花和泥香蹦了出来！',
        easterEggLine: '✨ 哇塞！！竟然拔出了一颗稀有的【金心大红薯】彩蛋！好运爆棚！',
      },
      {
        id: 'roast',
        shortTitle: '2. 炭炉烤红薯',
        landmarkName: '路边炭火烤红薯小推车',
        emoji: '🍠',
        waypoint: STORY_WAYPOINTS.cart,
        hint: '把红薯抱去炭火小推车，掌握温柔火候翻面 2 次，白烟变金光出炉！',
        introLine: '噜噜：「炭火烧得橘红橘红的！等指针滑到金色温火区就翻面，烤出流蜜糖心～」',
        actionButtonLabel: '🔥 温柔翻面烤薯',
        successLine: '白烟缓缓变成暖金蒸汽！掰开瞬间满街都是焦糖流蜜的烤红薯甜香～',
      },
      {
        id: 'pick',
        shortTitle: '3. 教堂摘红苹果',
        landmarkName: '教堂钟楼旁冬日红苹果树',
        emoji: '🍎',
        waypoint: STORY_WAYPOINTS.appleTree,
        hint: '走到教堂高台旁的红苹果树下，轻摇树枝或敲响小金铃震落红苹果！',
        introLine: '噜妹：「看呀，教堂钟楼旁那棵苹果树结了好多亮晶晶的大红果，轻轻摇一下铃铛吧～」',
        actionButtonLabel: '🔔 摇树敲铃摘苹果',
        successLine: '叮铃铃——雪花伴着一颗红通通、圆溜溜的平安夜苹果稳稳落进怀里！',
      },
      {
        id: 'enchant',
        shortTitle: '4. 彩窗魔法施法',
        landmarkName: '教堂彩窗星尘魔法台',
        emoji: '✨',
        waypoint: STORY_WAYPOINTS.magicAltar,
        hint: '站在教堂彩窗透下的魔法光束里，长按蓄力让星尘绕苹果转两圈！',
        introLine: '噜噜：「站在彩窗暖光下长按蓄力，把咱们的心愿都施进这颗平安果里！」',
        actionButtonLabel: '✨ 长按施法变平安果',
        successLine: '星尘绕着苹果旋了两圈，“叮”地化作系着红丝带的暖光魔法平安果！',
      },
      {
        id: 'finale',
        shortTitle: '5. 树下平安夜仪式',
        landmarkName: '主圣诞树前礼盒台',
        emoji: '💝',
        waypoint: STORY_WAYPOINTS.treeFinale,
        hint: '把热红薯分给正在搓手等吃的噜妹，把平安果放上主圣诞树礼盒台，点亮全镇！',
        introLine: '噜妹正搓着小手在树下等你，热红薯与发光平安果都已准备妥当！',
        actionButtonLabel: '🎄 分红薯并放上平安果',
        successLine: '全镇暖灯瞬间齐亮！漫天暖金色 3D 爱心烟花在深蓝紫夜空浪漫绽放！',
      },
    ],
  },

  'chiikawa-trio': {
    id: 'chiikawa-trio',
    name: '吉伊三人组 · 慌张暖心喜剧线',
    badge: '线 B · 爆笑温暖',
    moodTag: '吉伊 + 小八 + 乌萨奇三人日常',
    leadCharacter: 'chiikawa',
    partnerCharacters: ['hachiware', 'usagi'],
    accentColor: '#ff7aa8',
    cardGradient: 'linear-gradient(155deg, #2d2054 0%, #1d2b58 58%, #3c1e42 100%)',
    stampReward: 'apple',
    stampTitle: '魔法平安果章',
    stampEmoji: '🍎',
    finaleFireworkShape: 'rainbow-chaos',
    polaroidTitle: '吵吵闹闹平安夜 · 吉伊 & 小八 & 乌萨奇',
    polaroidSubtitle: '小桥分红薯 + 乌萨奇误触烟花箱的五彩大乱舞',
    polaroidQuote: '「呜哇——！焦焦的红薯里面超甜！呀哈！！（轰隆——全夜空五彩烟花乱舞大爆发！）」',
    polaroidImageUrl: './comic-cards/card_02.webp',
    steps: [
      {
        id: 'dig',
        shortTitle: '1. 乌萨奇乱入拔薯',
        landmarkName: '镇后坡雪地小红薯菜园',
        emoji: '🐰',
        waypoint: STORY_WAYPOINTS.garden,
        hint: '吉伊快连点 3 下使劲拔！前两下拔不动，第 3 下看看乌萨奇怎么乱入！',
        introLine: '吉伊：「呜…嗯嗯…拔、拔不动呀！」 小八：「加油吉伊！诶乌萨奇你别冲这么快——」',
        actionButtonLabel: '💪 哼哧哼哧使劲拔',
        successLine: '乌萨奇：「呀哈——！！」一头扎进雪堆把一只比吉伊脸还大的巨无霸红薯掀飞出来！',
        easterEggLine: '🐰 乌萨奇：「呀哈♪」超大巨无霸红薯飞起三米高，小八手忙脚乱精准接住！',
      },
      {
        id: 'roast',
        shortTitle: '2. 慌张快火烤红薯',
        landmarkName: '路边炭火烤红薯小推车',
        emoji: '🔥',
        waypoint: STORY_WAYPOINTS.cart,
        hint: '火候比平时偏快！听小八紧张提醒连翻 2 次（就算稍微烤焦也有隐藏彩蛋对话哦！）',
        introLine: '小八：「哇啊火苗窜好高！快翻面吉伊！乌萨奇不要往炉子里扇风啦！！」',
        actionButtonLabel: '🔥 慌张快手翻面',
        successLine: '小八擦汗：「呼——惊险出炉！外皮脆脆香香的，热气直冒呢！」',
        easterEggLine: '✨ 触发隐藏台词！吉伊小心掰开微焦外皮咬了一口：「呜哇♪ 焦焦的但里面超甜！」',
      },
      {
        id: 'pick',
        shortTitle: '3. 小凳子与苹果雨',
        landmarkName: '教堂钟楼旁冬日红苹果树',
        emoji: '🍎',
        waypoint: STORY_WAYPOINTS.appleTree,
        hint: '苹果挂太高吉伊够不着！让小八搬来小木凳，再看乌萨奇撞响铃铛震下苹果雨！',
        introLine: '吉伊原地蹦跶：「够、够不着呜…」 小八：「我搬来小木凳啦！等等乌萨奇你别撞铃铛——」',
        actionButtonLabel: '🔔 小八扶凳 · 乌萨奇撞铃',
        successLine: '当啷啷——！一阵红苹果雨噼里啪啦落下，吉伊挑出了最圆最红的那一颗！',
      },
      {
        id: 'enchant',
        shortTitle: '4. 歪歪扭扭施法',
        landmarkName: '教堂彩窗星尘魔法台',
        emoji: '🎀',
        waypoint: STORY_WAYPOINTS.magicAltar,
        hint: '在教堂彩窗光柱下长按蓄力！光点会先歪歪扭扭乱飞一圈再“啵”地变身！',
        introLine: '小八：「吉伊深呼吸，长按施法！」 乌萨奇在旁边举着树枝乱画魔法阵：「乌拉拉！」',
        actionButtonLabel: '✨ 长按施展乱飞魔法',
        successLine: '光点歪歪扭扭乱飞了一圈，最后「啵」地变出了一颗戴着可爱小蝴蝶结的发光平安果！',
      },
      {
        id: 'finale',
        shortTitle: '5. 小桥分吃与乱舞烟花',
        landmarkName: '滨湖覆雪石拱小桥',
        emoji: '🎇',
        waypoint: STORY_WAYPOINTS.bridgeFinale,
        hint: '三人组去小桥边分吃烤红薯、交换平安果，小心乌萨奇脚边的烟花箱！',
        introLine: '吉伊害羞地抖了一下把蝴蝶结平安果递给小八和乌萨奇，乌萨奇开心原地狂跳……',
        actionButtonLabel: '🎇 交换平安果（小心烟花箱！）',
        successLine: '乌萨奇一脚“误触”烟花箱！！五颜六色超级乱舞大烟花瞬间炸满整个蓝紫夜空！',
      },
    ],
  },
};
