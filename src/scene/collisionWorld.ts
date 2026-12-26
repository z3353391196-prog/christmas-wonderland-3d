import * as THREE from 'three';
import { getPathCenterX } from './LuminousPathway';
import { INTERIOR_SHOP_SPOTS } from './interactionState';

export interface TownHouseSpec {
  id: string;
  pos: [number, number, number];
  rotY: number;
  w: number;
  h: number;
  d: number;
  elevY?: number;
  wallColor: string;
  roofColor: string;
  ribbonColor: string;
  winStyle: 0 | 1 | 2;
}

/**
 * 18 栋高低错落、朝向微倾的欧洲童话圣诞小镇木屋（带坡地石砌高台错层 elevY，彻底打破方格齐排！）
 */
export const TOWN_HOUSES: TownHouseSpec[] = [
  { id: 'w1', pos: [-47.2, 0, 32.4], rotY: Math.PI * 0.41, w: 7.4, h: 5.5, d: 6.2, elevY: 0.45, wallColor: '#efd8aa', roofColor: '#5a2226', ribbonColor: '#d42030', winStyle: 0 },
  { id: 'w2', pos: [-48.6, 0, 17.8], rotY: Math.PI * 0.54, w: 7.9, h: 6.4, d: 6.4, elevY: 0.95, wallColor: '#d99e90', roofColor: '#233658', ribbonColor: '#f5c654', winStyle: 1 },
  { id: 'w3', pos: [-49.2, 0, 3.6], rotY: Math.PI * 0.46, w: 7.1, h: 5.0, d: 6.0, elevY: 0.25, wallColor: '#b9ded1', roofColor: '#4e2022', ribbonColor: '#d42030', winStyle: 2 },
  { id: 'w4', pos: [-48.4, 0, -10.4], rotY: Math.PI * 0.52, w: 7.8, h: 6.3, d: 6.2, elevY: 1.25, wallColor: '#e6c58e', roofColor: '#22384c', ribbonColor: '#d42030', winStyle: 0 },
  { id: 'w5', pos: [-47.4, 0, -24.2], rotY: Math.PI * 0.37, w: 7.4, h: 5.8, d: 6.0, elevY: 0.85, wallColor: '#d8cde2', roofColor: '#542028', ribbonColor: '#f5c654', winStyle: 1 },
  { id: 'e1', pos: [47.2, 0, 32.4], rotY: -Math.PI * 0.41, w: 7.4, h: 5.8, d: 6.2, elevY: 0.5, wallColor: '#e6c690', roofColor: '#243a56', ribbonColor: '#d42030', winStyle: 2 },
  { id: 'e2', pos: [48.6, 0, 17.6], rotY: -Math.PI * 0.54, w: 7.9, h: 6.6, d: 6.4, elevY: 1.15, wallColor: '#f0dab0', roofColor: '#5c1f24', ribbonColor: '#f5c654', winStyle: 0 },
  { id: 'e3', pos: [49.0, 0, 3.8], rotY: -Math.PI * 0.45, w: 7.2, h: 5.1, d: 6.0, elevY: 0.3, wallColor: '#d69c92', roofColor: '#1f3644', ribbonColor: '#d42030', winStyle: 1 },
  { id: 'e4', pos: [48.2, 0, -10.6], rotY: -Math.PI * 0.53, w: 7.8, h: 6.2, d: 6.2, elevY: 1.05, wallColor: '#bddfd3', roofColor: '#561f28', ribbonColor: '#d42030', winStyle: 2 },
  { id: 'e5', pos: [47.4, 0, -24.0], rotY: -Math.PI * 0.36, w: 7.5, h: 5.6, d: 6.0, elevY: 0.7, wallColor: '#eed6a8', roofColor: '#233658', ribbonColor: '#f5c654', winStyle: 0 },
  { id: 's1', pos: [-25.6, 0, 43.2], rotY: Math.PI + 0.12, w: 7.6, h: 5.9, d: 6.2, elevY: 0.75, wallColor: '#d89f92', roofColor: '#253958', ribbonColor: '#d42030', winStyle: 1 },
  { id: 's2', pos: [-12.4, 0, 42.6], rotY: Math.PI - 0.08, w: 7.3, h: 5.1, d: 5.8, elevY: 0.25, wallColor: '#efd9ad', roofColor: '#5a1e24', ribbonColor: '#f5c654', winStyle: 0 },
  { id: 's3', pos: [12.4, 0, 42.6], rotY: Math.PI + 0.09, w: 7.4, h: 5.4, d: 5.8, elevY: 0.35, wallColor: '#b9dfd2', roofColor: '#521e26', ribbonColor: '#d42030', winStyle: 2 },
  { id: 's4', pos: [25.6, 0, 43.2], rotY: Math.PI - 0.13, w: 7.6, h: 6.1, d: 6.2, elevY: 0.85, wallColor: '#e7c48c', roofColor: '#213652', ribbonColor: '#f5c654', winStyle: 0 },
  { id: 'l1', pos: [-56.2, 0, -46.2], rotY: Math.PI * 0.31, w: 7.6, h: 5.7, d: 6.2, elevY: 1.15, wallColor: '#ecd4a4', roofColor: '#581f24', ribbonColor: '#d42030', winStyle: 0 },
  { id: 'l2', pos: [-56.4, 0, -60.2], rotY: Math.PI * 0.45, w: 7.4, h: 6.2, d: 6.0, elevY: 1.45, wallColor: '#d49a90', roofColor: '#233658', ribbonColor: '#f5c654', winStyle: 1 },
  { id: 'l3', pos: [54.4, 0, -44.2], rotY: -Math.PI * 0.31, w: 7.6, h: 5.8, d: 6.2, elevY: 1.05, wallColor: '#badfd2', roofColor: '#581f24', ribbonColor: '#d42030', winStyle: 2 },
  { id: 'l4', pos: [56.2, 0, -60.2], rotY: -Math.PI * 0.45, w: 7.4, h: 6.3, d: 6.0, elevY: 1.35, wallColor: '#f0d8ab', roofColor: '#223854', ribbonColor: '#f5c654', winStyle: 0 },
];

export const TOWN_SNOWMEN: { pos: [number, number, number]; rotY: number; scarf: string; hat: string }[] = [
  { pos: [-33.2, 0.05, 25.0], rotY: 0.7, scarf: '#c91c2b', hat: '#b81a24' },
  { pos: [-34.0, 0.05, 8.2], rotY: 1.2, scarf: '#1d6b42', hat: '#1b2033' },
  { pos: [-34.0, 0.05, -11.5], rotY: 0.9, scarf: '#e0a232', hat: '#b81a24' },
  { pos: [33.2, 0.05, 25.0], rotY: -0.7, scarf: '#c91c2b', hat: '#1b2033' },
  { pos: [34.0, 0.05, 8.2], rotY: -1.2, scarf: '#255c8a', hat: '#b81a24' },
  { pos: [34.0, 0.05, -11.5], rotY: -0.9, scarf: '#c91c2b', hat: '#173828' },
  { pos: [-18.7, 0.05, 29.6], rotY: 0.0, scarf: '#1d6b42', hat: '#b81a24' },
  { pos: [18.7, 0.05, 29.6], rotY: 0.0, scarf: '#d97a26', hat: '#1b2033' },
  { pos: [-45.5, 0.05, -24.5], rotY: 0.65, scarf: '#c91c2b', hat: '#b81a24' },
  { pos: [45.0, 0.05, -24.5], rotY: -0.65, scarf: '#1d6b42', hat: '#b81a24' },
];

export const TOWN_STREETLAMPS: [number, number, number][] = [
  // 西镇南北主街路灯（整齐立于街缘外侧）
  [-35.4, 0, 28], [-35.4, 0, 16], [-35.4, 0, 4], [-35.4, 0, -8], [-35.4, 0, -20],
  // 东镇南北主街路灯
  [35.4, 0, 28], [35.4, 0, 16], [35.4, 0, 4], [35.4, 0, -8], [35.4, 0, -20],
  // 南精品商业街双侧路灯（z=30.4 北侧店前间隙 + z=37.8 南侧步行街缘，零遮挡玻璃橱窗！）
  [-31.2, 0, 30.4], [-18.7, 0, 30.4], [18.7, 0, 30.4], [31.2, 0, 30.4],
  [-31.2, 0, 38.2], [-18.7, 0, 38.2], [-7.2, 0, 38.2], [7.2, 0, 38.2], [18.7, 0, 38.2], [31.2, 0, 38.2],
  // 中央广场连通东西主街支巷口路灯（z=-1.5 两侧）
  [-29.5, 0, 2.2], [-29.5, 0, -5.2], [29.5, 0, 2.2], [29.5, 0, -5.2],
  // 北滨湖观景大道与教堂广场路灯
  [-30.5, 0, -25.2], [-18.5, 0, -25.2], [18.5, 0, -25.2], [30.5, 0, -25.2],
];

export interface CircleCollider {
  x: number;
  z: number;
  r: number;
}

export interface ObbCollider {
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  rotY: number;
}

/** 玩家角色的圆柱碰撞半径（匹配 scale=1.18 盲盒精模体型） */
export const PLAYER_COLLISION_RADIUS = 0.62;

/**
 * 静态圆形碰撞体：中央圣诞树八角花坛、暖炉火盆、雪人、广场路灯、24 位广场静态 NPC
 */
const STATIC_CIRCLES: CircleCollider[] = [
  // 中央八角石砌花坛、胡桃夹子卫兵与环树蒸汽小火车轨道安全外圈
  { x: 0, z: 0, r: 9.45 },

  // 两座铸铁暖炉火盆
  { x: 11.4, z: 7.2, r: 0.88 },
  { x: -13.2, z: -5.2, r: 0.88 },

  // 三座冬日巫师雪人
  { x: 8.6, z: 12.6, r: 0.72 },
  { x: -9.6, z: -19.4, r: 0.72 },
  { x: 9.6, z: -19.4, r: 0.72 },

  // 六根广场铸铁路灯柱
  { x: -14.8, z: 12.6, r: 0.46 },
  { x: 14.8, z: 12.6, r: 0.46 },
  { x: -19.2, z: -2.5, r: 0.46 },
  { x: 19.2, z: -2.5, r: 0.46 },
  { x: -8.8, z: -22.8, r: 0.46 },
  { x: 8.8, z: -22.8, r: 0.46 },
];

/**
 * 静态旋转矩形碰撞体（OBB）：集市摊位、木推车、长椅、滨湖护栏、8 栋霍格莫德店铺
 */
const STATIC_OBBS: ObbCollider[] = [
  // 1. 热黄油啤酒木推车摊（含摊后轻松熊摊主区域）
  { x: -11.4, z: 5.6, halfW: 2.05, halfD: 1.45, rotY: 0.95 },

  // 2. 滨湖左右两座圣诞木棚热饮摊
  { x: -13.5, z: -20.6, halfW: 2.45, halfD: 1.45, rotY: 0.28 },
  { x: 13.5, z: -20.6, halfW: 2.45, halfD: 1.45, rotY: -0.28 },

  // 3. 四条广场覆雪铁艺长椅
  { x: -15.2, z: 1.5, halfW: 1.2, halfD: 0.46, rotY: Math.PI * 0.45 },
  { x: 15.2, z: 1.5, halfW: 1.2, halfD: 0.46, rotY: -Math.PI * 0.45 },
  { x: -9.5, z: -15.5, halfW: 1.2, halfD: 0.46, rotY: Math.PI * 0.18 },
  { x: 9.5, z: -15.5, halfW: 1.2, halfD: 0.46, rotY: -Math.PI * 0.18 },

  // 4. 滨湖左右观景护栏（保留中间 x∈[-8.5, 8.5] 宽阔步入冰湖通道）
  { x: -15.75, z: -28.4, halfW: 7.4, halfD: 0.36, rotY: 0 },
  { x: 15.75, z: -28.4, halfW: 7.4, halfD: 0.36, rotY: 0 },

  // 5. 八栋霍格莫德精品魔法店铺外墙
  { x: -20.0, z: 17.6, halfW: 4.95, halfD: 4.15, rotY: Math.PI * 0.28 },
  { x: -26.4, z: 5.4, halfW: 4.75, halfD: 4.15, rotY: Math.PI * 0.36 },
  { x: -24.8, z: -8.5, halfW: 4.65, halfD: 3.95, rotY: Math.PI * 0.24 },
  { x: -27.5, z: -21.2, halfW: 4.45, halfD: 3.75, rotY: Math.PI * 0.24 },
  { x: 20.0, z: 17.6, halfW: 4.85, halfD: 4.15, rotY: -Math.PI * 0.28 },
  { x: 26.4, z: 5.4, halfW: 4.75, halfD: 4.15, rotY: -Math.PI * 0.36 },
  { x: 24.8, z: -8.5, halfW: 4.65, halfD: 4.05, rotY: -Math.PI * 0.24 },
  { x: 27.5, z: -21.2, halfW: 4.45, halfD: 3.75, rotY: -Math.PI * 0.24 },

  // 6. 左岸极光暖金冰晶宫 & 右岸星空摩天轮基座（彻底防止玩家穿模）
  { x: -32.0, z: -68.0, halfW: 13.6, halfD: 8.6, rotY: 0.34 },
  { x: 27.5, z: -69.0, halfW: 12.6, halfD: 6.4, rotY: -0.28 },

  // 7. 扩展圣诞小镇 18 栋童话木屋 OBB 碰撞体
  ...TOWN_HOUSES.map((h) => ({
    x: h.pos[0],
    z: h.pos[2],
    halfW: h.w * 0.5 + 0.35,
    halfD: h.d * 0.5 + 0.35,
    rotY: h.rotY,
  })),

  // 8. 尖顶石砌圣诞教堂 & 3D 烤红薯小推车 & 山下缆车站 & 4 栋透明玻璃精致街铺外墙碰撞体
  { x: -39.5, z: -39.5, halfW: 6.2, halfD: 8.8, rotY: 0.25 },
  { x: 12.4, z: 10.2, halfW: 1.45, halfD: 0.95, rotY: -1.15 },
  { x: -11.5, z: -28.8, halfW: 3.6, halfD: 3.2, rotY: 0 },
  ...INTERIOR_SHOP_SPOTS.map((s) => ({
    x: s.pos[0],
    z: s.pos[2],
    halfW: 3.9,
    halfD: 3.3,
    rotY: s.rotY,
  })),
];

const TOWN_EXTRA_CIRCLES: CircleCollider[] = [
  ...TOWN_SNOWMEN.map((s) => ({ x: s.pos[0], z: s.pos[2], r: 0.68 })),
  ...TOWN_STREETLAMPS.map((l) => ({ x: l[0], z: l[2], r: 0.4 })),
];

/** 动态 NPC 实时碰撞注册表（包括广场站立居民、小路散步角色、冰湖滑冰角色） */
const dynamicColliders = new Map<string, CircleCollider>();

/** 玩家角色实时位置与激活状态（供小路/冰面 NPC 主动避让） */
export const playerLiveState = {
  active: false,
  x: 0,
  z: 17.8,
  r: PLAYER_COLLISION_RADIUS,
};

export function upsertCharacterCollider(id: string, x: number, z: number, r: number) {
  const existing = dynamicColliders.get(id);
  if (existing) {
    existing.x = x;
    existing.z = z;
    existing.r = r;
  } else {
    dynamicColliders.set(id, { x, z, r });
  }
}

export function removeCharacterCollider(id: string) {
  dynamicColliders.delete(id);
}

export function getCharacterCollider(id: string): CircleCollider | undefined {
  return dynamicColliders.get(id);
}

/** 圆 vs 圆平滑推离（无穿模） */
function pushOutCircle(pos: THREE.Vector3, radius: number, cx: number, cz: number, cr: number) {
  const dx = pos.x - cx;
  const dz = pos.z - cz;
  const minDist = radius + cr;
  const distSq = dx * dx + dz * dz;
  if (distSq >= minDist * minDist) return;

  if (distSq < 1e-8) {
    pos.z += minDist;
    return;
  }
  const dist = Math.sqrt(distSq);
  const push = minDist - dist;
  pos.x += (dx / dist) * push;
  pos.z += (dz / dist) * push;
}

/** 圆 vs 旋转矩形（OBB）平滑滑动推离 */
function pushOutObb(pos: THREE.Vector3, radius: number, obb: ObbCollider) {
  const dx = pos.x - obb.x;
  const dz = pos.z - obb.z;
  // 世界坐标转到 OBB 局部坐标（逆旋转 -rotY）
  const cos = Math.cos(-obb.rotY);
  const sin = Math.sin(-obb.rotY);
  const lx = dx * cos - dz * sin;
  const lz = dx * sin + dz * cos;

  const clampedX = THREE.MathUtils.clamp(lx, -obb.halfW, obb.halfW);
  const clampedZ = THREE.MathUtils.clamp(lz, -obb.halfD, obb.halfD);

  const rx = lx - clampedX;
  const rz = lz - clampedZ;
  const distSq = rx * rx + rz * rz;

  if (distSq >= radius * radius) return;

  let pushLx = 0;
  let pushLz = 0;
  if (distSq > 1e-8) {
    const dist = Math.sqrt(distSq);
    const overlap = radius - dist;
    pushLx = (rx / dist) * overlap;
    pushLz = (rz / dist) * overlap;
  } else {
    // 圆心已落入矩形内部：沿最近边推出
    const penX = obb.halfW - Math.abs(lx) + radius;
    const penZ = obb.halfD - Math.abs(lz) + radius;
    if (penX < penZ) {
      pushLx = lx >= 0 ? penX : -penX;
    } else {
      pushLz = lz >= 0 ? penZ : -penZ;
    }
  }

  // 局部推离向量转回世界坐标（正向旋转 +rotY）
  const fCos = Math.cos(obb.rotY);
  const fSin = Math.sin(obb.rotY);
  pos.x += pushLx * fCos - pushLz * fSin;
  pos.z += pushLx * fSin + pushLz * fCos;
}

function clampWorldBounds(pos: THREE.Vector3) {
  pos.z = THREE.MathUtils.clamp(pos.z, -79, 74);
  if (pos.z > 42) {
    // 入口鹅卵石小路区段
    const cx = getPathCenterX(pos.z);
    pos.x = THREE.MathUtils.clamp(pos.x, cx - 3.5, cx + 3.5);
  } else if (pos.z > -27) {
    // 中央广场 + 连通东西南圣诞镇街均可自由漫步！
    pos.x = THREE.MathUtils.clamp(pos.x, -44.5, 44.5);
  } else {
    // 冻结镜面冰湖与两岸观景长廊
    pos.x = THREE.MathUtils.clamp(pos.x, -46, 46);
  }
}

/**
 * 玩家探索模式全场景碰撞解算：
 * 3 次迭代松弛，确保玩家丝滑绕过所有建筑、集市摊位、长椅、火盆、路灯、雪人、护栏与全部 NPC，杜绝穿模
 */
export function resolvePlayerCollisions(pos: THREE.Vector3, radius = PLAYER_COLLISION_RADIUS) {
  for (let iter = 0; iter < 3; iter++) {
    clampWorldBounds(pos);

    for (let i = 0; i < STATIC_CIRCLES.length; i++) {
      const c = STATIC_CIRCLES[i];
      pushOutCircle(pos, radius, c.x, c.z, c.r);
    }

    for (let i = 0; i < TOWN_EXTRA_CIRCLES.length; i++) {
      const c = TOWN_EXTRA_CIRCLES[i];
      pushOutCircle(pos, radius, c.x, c.z, c.r);
    }

    for (let i = 0; i < STATIC_OBBS.length; i++) {
      pushOutObb(pos, radius, STATIC_OBBS[i]);
    }

    dynamicColliders.forEach((npc) => {
      pushOutCircle(pos, radius, npc.x, npc.z, npc.r);
    });
  }
  clampWorldBounds(pos);
}

/**
 * 为动态行走/滑冰 NPC 计算与其他角色（含玩家）的防穿模分离偏移
 */
export function separateNpcFromCharacters(
  selfId: string,
  pos: THREE.Vector3,
  radius: number,
  includePlayer = true
) {
  if (includePlayer && playerLiveState.active) {
    pushOutCircle(pos, radius, playerLiveState.x, playerLiveState.z, playerLiveState.r);
  }
  dynamicColliders.forEach((other, otherId) => {
    if (otherId === selfId) return;
    pushOutCircle(pos, radius, other.x, other.z, other.r);
  });
}
