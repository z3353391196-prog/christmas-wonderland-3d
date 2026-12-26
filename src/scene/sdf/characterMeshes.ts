/**
 * Organic SDF-sculpted plush meshes for all 12 animated characters.
 * Powered by the MIT-licensed Narrow-Band Surface Nets SDF engine (`sdfEngine.ts`),
 * eliminating stiff cylinder/torus primitives in favor of smooth-blended plush forms.
 */

import * as THREE from 'three';
import { SDFModel, buildSDFGeometry, raycastSDFSurface, type Vec3 } from './sdfEngine';

const cache = new Map<string, THREE.BufferGeometry>();

function cached(key: string, fn: () => THREE.BufferGeometry): THREE.BufferGeometry {
  let g = cache.get(key);
  if (!g) {
    g = fn();
    cache.set(key, g);
  }
  return g;
}

// ============================================================================
// 1. 噜噜 & 噜妹 — 严格按四视图三视设定稿雕塑：宽圆厚下颌 + 饱满前凸大橘吻 + 清晰黄橘分界 + 矮胖Q萌身材
// ============================================================================

function smoothstep01(e0: number, e1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

let cachedLuluHeadSDF: SDFModel | null = null;
/** 精确四视图头部 SDF 模型（上脑门圆窄、下脸颊宽胖饱满、正面大吻部明显前凸、底部圆润平宽） */
export function getLuluTurnaroundHeadSDF(): SDFModel {
  if (cachedLuluHeadSDF) return cachedLuluHeadSDF;
  const m = new SDFModel();
  // 1. 较圆润收窄的上脑门（双耳与双眼区）
  m.ell({ c: [0, 0.095, -0.045], r: [0.345, 0.255, 0.32], k: 0.08 });
  // 2. 饱满圆润的后脑与中颅
  m.ell({ c: [0, -0.02, -0.06], r: [0.405, 0.285, 0.335], k: 0.11 });
  // 3. 宽胖饱满的左右下脸颊（严格还原四视图：脸下半部宽润饱满，绝不收尖发窄！）
  m.ell({ c: [-0.205, -0.10, 0.065], r: [0.27, 0.225, 0.255], k: 0.115 });
  m.ell({ c: [0.205, -0.10, 0.065], r: [0.27, 0.225, 0.255], k: 0.115 });
  // 4. 侧面视图标志性明显向前鼓起的大圆吻部
  m.ell({ c: [0, -0.11, 0.215], r: [0.36, 0.222, 0.255], k: 0.115 });
  // 5. 宽平圆润的下巴底垫，保证正面与侧面下颌同样宽厚圆润
  m.ell({ c: [0, -0.165, 0.13], r: [0.34, 0.155, 0.245], k: 0.095 });
  cachedLuluHeadSDF = m;
  return m;
}

/** 噜噜/噜妹四视图高精度 SDF 雕塑头部（含清晰柔和的明黄/暖橘吻部颜色分界！） */
export function getLuluTurnaroundHeadGeo(): THREE.BufferGeometry {
  return cached('lulu-turnaround-head', () => {
    const m = getLuluTurnaroundHeadSDF();
    const lemonYellow = new THREE.Color('#ffe042');
    const warmOrange = new THREE.Color('#ff820e');
    const deepOrange = new THREE.Color('#f26e06');

    return buildSDFGeometry(m, [-0.52, -0.37, -0.44], [0.52, 0.40, 0.52], {
      h: 0.017,
      creaseAO: 0.08,
      vertexColor: (x, y, z) => {
        // 3D 椭球吻部色块遮罩：
        // - 正视图：占满眼下宽润大吻部，左右保留一圈干净明黄脸颊轮廓
        // - 侧视图：后脑与侧面纯明黄，前凸吻部形成清晰柔和的黄→橘分界弧线
        // - 背视图：100% 纯明黄
        const mx = x / 0.39;
        const my = (y + 0.115) / 0.225;
        const mz = (z - 0.255) / 0.265;
        const d = Math.hypot(mx, my, mz);
        const frontHalf = smoothstep01(-0.02, 0.12, z);
        // 清晰而柔顺的分界带（0.90~1.03 之间自然毛绒过渡，绝不糊成一团）
        const orangeMask = smoothstep01(1.035, 0.885, d) * frontHalf;
        const col = lemonYellow.clone().lerp(warmOrange, orangeMask);
        // 吻部下缘极柔和加深一点点暖橘立体感
        const lowerShade = smoothstep01(-0.08, -0.30, y) * orangeMask * 0.24;
        col.lerp(deepOrange, lowerShade);
        return col;
      },
    });
  });
}

/** 基于 SDF 表面精确射线求交的双眼贴面坐标与法线（高居橘吻上方额坡，零穿模零变形） */
export function getLuluTurnaroundEyeAnchors(): {
  left: { pos: [number, number, number]; rot: [number, number, number] };
  right: { pos: [number, number, number]; rot: [number, number, number] };
} {
  const m = getLuluTurnaroundHeadSDF();
  const makeEye = (side: -1 | 1) => {
    // 从颅内朝眉骨额坡方向射出，精准落在大橘吻正上方的明黄额面上
    const hit = raycastSDFSurface(m, [0, 0.11, -0.02], [side * 0.165, 0.105, 0.35], 0.7);
    const p = hit.pos.clone().addScaledVector(hit.normal, -0.008);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), hit.normal);
    const e = new THREE.Euler().setFromQuaternion(q);
    return {
      pos: [p.x, p.y, p.z] as [number, number, number],
      rot: [e.x, e.y, e.z] as [number, number, number],
    };
  };
  return { left: makeEye(-1), right: makeEye(1) };
}

/** 精确贴合四视图前凸大橘吻表面的 3D 微笑弧线 */
export function getLuluTurnaroundSmileGeo(): THREE.TubeGeometry {
  const key = 'lulu-turnaround-smile';
  const existing = cache.get(key) as THREE.TubeGeometry | undefined;
  if (existing) return existing;
  const m = getLuluTurnaroundHeadSDF();
  const pts: THREE.Vector3[] = [];
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const s = (i / steps) * 2 - 1;
    const hit = raycastSDFSurface(
      m,
      [0, -0.14, 0.02],
      [s * 0.088, -0.048 + 0.022 * s * s, 0.44],
      0.75
    );
    pts.push(hit.pos.addScaledVector(hit.normal, 0.0055));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = new THREE.TubeGeometry(curve, 20, 0.0072, 8, false);
  cache.set(key, geo);
  return geo;
}

/** 噜噜矮胖 Q 萌圣诞大衣（严格对齐四视图宽厚短躯干：y=0.15..0.58，带圆润后臀弧度与自然垂褶） */
export function getLuluCoatGeo(): THREE.BufferGeometry {
  return cached('lulu-coat-v2', () => {
    const m = new SDFModel();
    // 宽厚短肩胸
    m.ell({ c: [0, 0.49, 0], r: [0.315, 0.165, 0.285], k: 0.065 });
    // 矮胖圆润小肚腩 + 侧视图标志性圆润小屁股微翘弧度
    m.ell({ c: [0, 0.34, 0.02], r: [0.385, 0.20, 0.345], k: 0.095 });
    m.ell({ c: [0, 0.29, -0.065], r: [0.355, 0.165, 0.285], k: 0.09 });
    // 下摆 10 道柔和蓬松衣褶
    const pleats = 10;
    for (let i = 0; i < pleats; i++) {
      const ang = (i / pleats) * Math.PI * 2;
      const rad = 0.275 + (i % 2 === 0 ? 0.018 : -0.008);
      m.cone({
        a: [Math.sin(ang) * 0.18, 0.47, Math.cos(ang) * 0.16],
        b: [Math.sin(ang) * rad, 0.195, Math.cos(ang) * rad],
        ra: 0.11,
        rb: 0.135,
        k: 0.075,
      });
    }
    // 底部柔和压平，稳稳落在矮短双腿上方
    m.ell({ c: [0, 0.03, 0], r: [0.62, 0.14, 0.62], k: 0.045, carve: true });
    // 正中微妙外套开襟柔槽
    m.cone({
      a: [0, 0.16, 0.39],
      b: [0, 0.30, 0.38],
      ra: 0.025,
      rb: 0.014,
      k: 0.022,
      carve: true,
    });

    return buildSDFGeometry(m, [-0.48, 0.12, -0.44], [0.48, 0.68, 0.48], {
      h: 0.024,
      creaseAO: 0.22,
    });
  });
}

/** 噜噜外套下摆蓬松云朵白毛绒边（对齐矮胖下摆 y=0.185） */
export function getLuluFurHemGeo(): THREE.BufferGeometry {
  return cached('lulu-fur-hem-v2', () => {
    const m = new SDFModel();
    const count = 18;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2;
      const frontFactor = Math.max(0, Math.cos(ang));
      const yLift = frontFactor > 0.92 ? 0.018 : 0;
      const puff = 0.064 + (i % 2 === 0 ? 0.008 : -0.004);
      const r = 0.378 + Math.cos(ang) * 0.012;
      m.ell({
        c: [Math.sin(ang) * r, 0.185 + yLift, Math.cos(ang) * r],
        r: [puff * 1.14, puff * 0.94, puff * 1.14],
        k: 0.044,
      });
    }
    return buildSDFGeometry(m, [-0.50, 0.09, -0.50], [0.50, 0.30, 0.50], {
      h: 0.024,
      creaseAO: 0.18,
    });
  });
}

/** 噜噜贴合矮胖圆肚皮的柔和黑皮带（y=0.285） */
export function getLuluBeltGeo(): THREE.BufferGeometry {
  return cached('lulu-belt-v2', () => {
    const m = new SDFModel();
    const count = 20;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2;
      const r = 0.372 + Math.max(0, Math.cos(ang)) * 0.016;
      m.ell({
        c: [Math.sin(ang) * r, 0.285, Math.cos(ang) * r],
        r: [0.062, 0.042, 0.062],
        k: 0.036,
      });
    }
    return buildSDFGeometry(m, [-0.48, 0.21, -0.48], [0.48, 0.36, 0.48], {
      h: 0.024,
      creaseAO: 0.12,
    });
  });
}

/** 噜噜环颈厚实针织围巾（紧贴宽胖下颌下方 y=0.565） */
export function getLuluScarfCollarGeo(): THREE.BufferGeometry {
  return cached('lulu-scarf-collar-v2', () => {
    const m = new SDFModel();
    const count = 16;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2;
      const r = 0.285 + Math.cos(ang * 2) * 0.008;
      const y = 0.565 + Math.sin(ang * 3) * 0.008;
      m.ell({
        c: [Math.sin(ang) * r, y, Math.cos(ang) * r + 0.018],
        r: [0.076, 0.064, 0.076],
        k: 0.046,
      });
    }
    return buildSDFGeometry(m, [-0.42, 0.46, -0.40], [0.42, 0.67, 0.42], {
      h: 0.023,
      cylindricalUV: { yMin: 0.49, yMax: 0.64, uRepeat: 3 },
      creaseAO: 0.16,
    });
  });
}

export function getLuluScarfTailGeo(): THREE.BufferGeometry {
  return cached('lulu-scarf-tail-v2', () => {
    const m = new SDFModel();
    const pts: Vec3[] = [
      [-0.15, 0.52, 0.295],
      [-0.16, 0.44, 0.365],
      [-0.155, 0.36, 0.398],
      [-0.145, 0.28, 0.392],
    ];
    for (let i = 0; i < pts.length - 1; i++) {
      m.cone({ a: pts[i], b: pts[i + 1], ra: 0.052, rb: 0.056, k: 0.035 });
    }
    for (let i = 0; i < pts.length; i++) {
      m.ell({
        c: [pts[i][0] - 0.038, pts[i][1], pts[i][2] - 0.004],
        r: [0.038, 0.046, 0.03],
        k: 0.032,
      });
      m.ell({
        c: [pts[i][0] + 0.038, pts[i][1], pts[i][2] - 0.004],
        r: [0.038, 0.046, 0.03],
        k: 0.032,
      });
    }
    return buildSDFGeometry(m, [-0.29, 0.21, 0.20], [-0.01, 0.60, 0.48], {
      h: 0.018,
      cylindricalUV: { yMin: 0.24, yMax: 0.56, uRepeat: 1 },
      creaseAO: 0.14,
    });
  });
}

/** 噜噜自然弯曲垂落的绒布圣诞帽 */
export function getLuluHatConeGeo(): THREE.BufferGeometry {
  return cached('lulu-hat-cone', () => {
    const m = new SDFModel();
    const spine: { p: Vec3; r: number }[] = [
      { p: [0.0, 0.03, -0.01], r: 0.30 },
      { p: [0.045, 0.15, -0.02], r: 0.25 },
      { p: [0.14, 0.24, -0.025], r: 0.18 },
      { p: [0.255, 0.235, -0.015], r: 0.122 },
      { p: [0.345, 0.15, 0.005], r: 0.074 },
      { p: [0.385, 0.08, 0.02], r: 0.045 },
    ];
    for (let i = 0; i < spine.length - 1; i++) {
      m.cone({
        a: spine[i].p,
        b: spine[i + 1].p,
        ra: spine[i].r,
        rb: spine[i + 1].r,
        k: 0.055,
      });
    }
    m.ell({ c: [0, -0.14, 0], r: [0.46, 0.14, 0.46], k: 0.03, carve: true });
    return buildSDFGeometry(m, [-0.36, -0.06, -0.36], [0.48, 0.45, 0.36], {
      h: 0.024,
      creaseAO: 0.18,
    });
  });
}

/** 噜噜蓬松柔和白毛绒帽檐 */
export function getLuluHatBrimGeo(): THREE.BufferGeometry {
  return cached('lulu-hat-brim', () => {
    const m = new SDFModel();
    const count = 16;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2;
      const puff = 0.072 + (i % 2 === 0 ? 0.009 : -0.004);
      const r = 0.305;
      m.ell({
        c: [Math.sin(ang) * r, Math.cos(ang * 2) * 0.008, Math.cos(ang) * r + 0.01],
        r: [puff * 1.15, puff * 0.92, puff * 1.15],
        k: 0.045,
      });
    }
    return buildSDFGeometry(m, [-0.44, -0.12, -0.42], [0.44, 0.14, 0.44], {
      h: 0.022,
      creaseAO: 0.16,
    });
  });
}

/** 通用矮短肉嘟嘟毛绒小短袖手臂（严格对齐四视图微向外下垂的胖短臂） */
export function getPlushSleeveGeo(): THREE.BufferGeometry {
  return cached('plush-sleeve-v2', () => {
    const m = new SDFModel();
    m.cone({ a: [0, 0.02, 0], b: [-0.115, -0.105, 0.04], ra: 0.095, rb: 0.106, k: 0.032 });
    return buildSDFGeometry(m, [-0.24, -0.24, -0.14], [0.14, 0.15, 0.18], {
      h: 0.018,
      creaseAO: 0.14,
    });
  });
}

/** 通用蓬松毛绒袖口（云朵环） */
export function getPlushCuffGeo(): THREE.BufferGeometry {
  return cached('plush-cuff', () => {
    const m = new SDFModel();
    const count = 10;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2;
      const r = 0.085;
      m.sphere({
        c: [Math.cos(ang) * r * 0.38, Math.sin(ang) * r, Math.cos(ang) * r * 0.92],
        rad: 0.042 + (i % 2 === 0 ? 0.005 : 0),
        k: 0.024,
      });
    }
    return buildSDFGeometry(m, [-0.16, -0.16, -0.16], [0.16, 0.16, 0.16], {
      h: 0.016,
      creaseAO: 0.14,
    });
  });
}

/** 通用肉嘟嘟带小拇指的毛绒圆小手 */
export function getPlushPawGeo(): THREE.BufferGeometry {
  return cached('plush-paw', () => {
    const m = new SDFModel();
    m.ell({ c: [0, 0, 0], r: [0.088, 0.082, 0.084], k: 0.03 });
    m.ell({ c: [0.032, 0.052, 0.034], r: [0.038, 0.042, 0.036], k: 0.032 });
    return buildSDFGeometry(m, [-0.13, -0.12, -0.13], [0.13, 0.13, 0.13], {
      h: 0.016,
      creaseAO: 0.12,
    });
  });
}

/** 严格对齐四视图的宽距矮短圆润平底小短腿（脚底稳稳平踩地面） */
export function getPlushLegGeo(): THREE.BufferGeometry {
  return cached('plush-leg-v2', () => {
    const m = new SDFModel();
    m.cone({ a: [0, 0.03, -0.005], b: [0, -0.11, 0.008], ra: 0.112, rb: 0.108, k: 0.04 });
    m.ell({ c: [0, -0.12, 0.032], r: [0.112, 0.075, 0.135], k: 0.045 });
    // 脚底微平，贴合四视图稳重小短脚
    m.ell({ c: [0, -0.25, 0.02], r: [0.22, 0.08, 0.25], k: 0.025, carve: true });
    return buildSDFGeometry(m, [-0.16, -0.20, -0.15], [0.16, 0.15, 0.21], {
      h: 0.018,
      creaseAO: 0.14,
    });
  });
}

// ============================================================================
// 2. 噜妹 (Lumei) — 对齐四视图矮胖身材的钟形波浪雪花斗篷 + 贴合宽下颌的连续蕾丝花边帽
// ============================================================================

/** 噜妹矮胖萌系钟形垂褶红色雪花小斗篷（y=0.20..0.58，宽A字外蓬 + 正中微V开衩） */
export function getLumeiCapeGeo(): THREE.BufferGeometry {
  return cached('lumei-cape-v2', () => {
    const m = new SDFModel();
    m.ell({ c: [0, 0.50, 0], r: [0.285, 0.14, 0.27], k: 0.06 });
    m.ell({ c: [0, 0.36, 0.01], r: [0.365, 0.18, 0.345], k: 0.08 });
    const pleats = 10;
    for (let i = 0; i < pleats; i++) {
      const ang = ((i + 0.5) / pleats) * Math.PI * 2;
      const rTop = 0.19;
      const rBot = 0.365 + (i % 2 === 0 ? 0.022 : -0.008);
      m.cone({
        a: [Math.sin(ang) * rTop, 0.52, Math.cos(ang) * rTop],
        b: [Math.sin(ang) * rBot, 0.235, Math.cos(ang) * rBot],
        ra: 0.115,
        rb: 0.14,
        k: 0.068,
      });
    }
    m.ell({ c: [0, 0.06, 0], r: [0.68, 0.15, 0.68], k: 0.045, carve: true });
    m.cone({
      a: [0, 0.19, 0.47],
      b: [0, 0.40, 0.38],
      ra: 0.056,
      rb: 0.018,
      k: 0.028,
      carve: true,
    });

    return buildSDFGeometry(m, [-0.56, 0.16, -0.54], [0.56, 0.66, 0.56], {
      h: 0.025,
      cylindricalUV: { yMin: 0.20, yMax: 0.60, uRepeat: 1.0 },
      creaseAO: 0.22,
    });
  });
}

/** 噜妹斗篷下摆云朵白毛绒滚边（y=0.22） */
export function getLumeiCapeHemGeo(): THREE.BufferGeometry {
  return cached('lumei-cape-hem-v2', () => {
    const m = new SDFModel();
    const count = 20;
    for (let i = 0; i < count; i++) {
      const ang = ((i + 0.5) / count) * Math.PI * 2;
      const wave = Math.sin(ang * 5) * 0.012;
      const frontGap = Math.max(0, Math.cos(ang));
      const yLift = frontGap > 0.9 ? (frontGap - 0.9) * 0.32 : 0;
      const r = 0.465 + wave - frontGap * 0.015;
      const puff = 0.062 + (i % 2 === 0 ? 0.008 : -0.004);
      m.ell({
        c: [Math.sin(ang) * r, 0.22 + yLift, Math.cos(ang) * r],
        r: [puff * 1.14, puff * 0.95, puff * 1.14],
        k: 0.044,
      });
    }
    return buildSDFGeometry(m, [-0.58, 0.12, -0.58], [0.58, 0.34, 0.58], {
      h: 0.024,
      creaseAO: 0.18,
    });
  });
}

/** 噜妹斗篷领口柔软毛绒圆领（紧贴宽胖下巴下方 y=0.58） */
export function getLumeiCollarGeo(): THREE.BufferGeometry {
  return cached('lumei-collar-v2', () => {
    const m = new SDFModel();
    const count = 14;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2;
      const r = 0.285;
      const puff = 0.056 + (i % 2 === 0 ? 0.006 : -0.003);
      m.ell({
        c: [Math.sin(ang) * r, 0.58 + Math.cos(ang) * 0.01, Math.cos(ang) * r + 0.015],
        r: [puff * 1.12, puff * 0.94, puff * 1.12],
        k: 0.04,
      });
    }
    return buildSDFGeometry(m, [-0.40, 0.49, -0.38], [0.40, 0.68, 0.41], {
      h: 0.022,
      creaseAO: 0.16,
    });
  });
}

/** 噜妹斗篷下露出的柔和百褶小红裙（y=0.14..0.24） */
export function getLumeiSkirtGeo(): THREE.BufferGeometry {
  return cached('lumei-skirt-v2', () => {
    const m = new SDFModel();
    const pleats = 12;
    for (let i = 0; i < pleats; i++) {
      const ang = (i / pleats) * Math.PI * 2;
      const r = 0.365 + (i % 2 === 0 ? 0.018 : -0.006);
      m.cone({
        a: [Math.sin(ang) * 0.26, 0.26, Math.cos(ang) * 0.26],
        b: [Math.sin(ang) * r, 0.155, Math.cos(ang) * r],
        ra: 0.085,
        rb: 0.095,
        k: 0.048,
      });
    }
    return buildSDFGeometry(m, [-0.49, 0.07, -0.49], [0.49, 0.34, 0.49], {
      h: 0.024,
      creaseAO: 0.2,
    });
  });
}

/** 噜妹连续柔和波浪蕾丝花边帽檐（专为四视图宽润下脸颊量身扩宽，完美环抱绝不穿脸） */
export function getLumeiBonnetRuffleGeo(): THREE.BufferGeometry {
  return cached('lumei-bonnet-ruffle-v2', () => {
    const m = new SDFModel();
    const count = 25;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const ang = THREE.MathUtils.lerp(-Math.PI * 0.68, Math.PI * 0.68, t);
      const ripple = Math.sin(t * Math.PI * 9) * 0.022;
      // 额顶较窄(0.36) -> 宽胖双颊平滑外扩至 0.495，贴合四视图梨形大圆脸！
      const lowerBroad = Math.pow(Math.abs(Math.sin(ang)), 1.35);
      const rX = 0.385 + lowerBroad * 0.115 + ripple * 0.7;
      const rY = 0.348 + Math.cos(t * Math.PI * 9) * 0.012;
      const x = Math.sin(ang) * rX;
      const y = Math.cos(ang) * rY + 0.015;
      const z = 0.02 + Math.cos(ang) * 0.065 + ripple * 0.45;
      const rad = 0.062 + Math.sin(t * Math.PI) * 0.01;
      m.ell({
        c: [x, y, z],
        r: [rad * 1.12, rad * 1.05, rad * 0.92],
        k: 0.048,
      });
    }
    return buildSDFGeometry(m, [-0.62, -0.34, -0.20], [0.62, 0.48, 0.24], {
      h: 0.021,
      creaseAO: 0.22,
    });
  });
}

/** 噜妹后脑贴合圆润红绒雪花帽身（匹配宽胖四视图后脑轮廓） */
export function getLumeiBonnetCapGeo(): THREE.BufferGeometry {
  return cached('lumei-bonnet-cap-v2', () => {
    const m = new SDFModel();
    m.ell({ c: [0, 0.04, -0.085], r: [0.465, 0.365, 0.375], k: 0.06 });
    m.ell({ c: [0, 0.32, -0.01], r: [0.24, 0.11, 0.21], k: 0.06 });
    // 挖空脸部与前凸大橘吻空间，只包覆额顶与后脑两侧
    m.ell({ c: [0, -0.03, 0.22], r: [0.44, 0.35, 0.30], k: 0.04, carve: true });
    return buildSDFGeometry(m, [-0.54, -0.34, -0.50], [0.54, 0.46, 0.26], {
      h: 0.024,
      cylindricalUV: { yMin: -0.26, yMax: 0.44, uRepeat: 1.0 },
      creaseAO: 0.18,
    });
  });
}

/** 蓬松圆润布艺圣诞大蝴蝶结（无缝融合双翼 + 中央结 + 柔软微弯飘带） */
export function getPlushBowGeo(): THREE.BufferGeometry {
  return cached('plush-bow', () => {
    const m = new SDFModel();
    // 饱满左翼 & 右翼
    m.ell({ c: [-0.092, 0.016, 0], r: [0.102, 0.072, 0.046], axis: [0.25, 0, 1], up: [-0.28, 1, 0], k: 0.035 });
    m.ell({ c: [0.092, 0.016, 0], r: [0.102, 0.072, 0.046], axis: [-0.25, 0, 1], up: [0.28, 1, 0], k: 0.035 });
    // 中央鼓鼓蝴蝶结芯
    m.ell({ c: [0, 0.005, 0.014], r: [0.048, 0.046, 0.042], k: 0.03 });
    // 左右柔软微翘垂带
    m.cone({ a: [-0.025, -0.02, -0.005], b: [-0.088, -0.145, 0.015], ra: 0.032, rb: 0.04, k: 0.024 });
    m.cone({ a: [0.025, -0.02, -0.005], b: [0.088, -0.145, 0.015], ra: 0.032, rb: 0.04, k: 0.024 });
    return buildSDFGeometry(m, [-0.23, -0.21, -0.09], [0.23, 0.13, 0.09], {
      h: 0.014,
      creaseAO: 0.24,
    });
  });
}

// ============================================================================
// 3. Chiikawa 三小只 — 一体成型软糯麻薯梨形身躯 + 钟形波浪圣诞斗篷 + 兔耳
// ============================================================================

/** Chiikawa 三小只一体成型超软萌糯米梨形身头（头与身无生硬接缝，圆脸鼓颊） */
export function getChiikawaBodyGeo(): THREE.BufferGeometry {
  return cached('chiikawa-body', () => {
    const m = new SDFModel();
    // 上半圆润大萌头
    m.ell({ c: [0, 0.88, 0.01], r: [0.43, 0.37, 0.39], k: 0.08 });
    // 双颊软嘟嘟微鼓
    m.ell({ c: [-0.19, 0.77, 0.12], r: [0.23, 0.20, 0.22], k: 0.12 });
    m.ell({ c: [0.19, 0.77, 0.12], r: [0.23, 0.20, 0.22], k: 0.12 });
    // 平滑融合的胖乎乎小肚子
    m.ell({ c: [0, 0.44, 0.0], r: [0.34, 0.28, 0.31], k: 0.12 });
    return buildSDFGeometry(m, [-0.50, 0.12, -0.44], [0.50, 1.30, 0.46], {
      h: 0.026,
      creaseAO: 0.14,
    });
  });
}

/** Chiikawa 圣诞红斗篷（钟形垂褶） */
export function getChiikawaCapeGeo(): THREE.BufferGeometry {
  return cached('chiikawa-cape', () => {
    const m = new SDFModel();
    m.ell({ c: [0, 0.56, 0], r: [0.29, 0.14, 0.28], k: 0.06 });
    const pleats = 10;
    for (let i = 0; i < pleats; i++) {
      const ang = ((i + 0.5) / pleats) * Math.PI * 2;
      const rBot = 0.345 + (i % 2 === 0 ? 0.02 : -0.008);
      m.cone({
        a: [Math.sin(ang) * 0.20, 0.58, Math.cos(ang) * 0.20],
        b: [Math.sin(ang) * rBot, 0.23, Math.cos(ang) * rBot],
        ra: 0.105,
        rb: 0.128,
        k: 0.062,
      });
    }
    m.ell({ c: [0, 0.05, 0], r: [0.60, 0.15, 0.60], k: 0.04, carve: true });
    return buildSDFGeometry(m, [-0.52, 0.16, -0.52], [0.52, 0.72, 0.52], {
      h: 0.025,
      creaseAO: 0.22,
    });
  });
}

/** Chiikawa 斗篷底边连续波浪白花边 */
export function getChiikawaScallopGeo(): THREE.BufferGeometry {
  return cached('chiikawa-scallop', () => {
    const m = new SDFModel();
    const count = 18;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2;
      const r = 0.445 + (i % 2 === 0 ? 0.012 : -0.008);
      m.sphere({
        c: [Math.sin(ang) * r, 0.225 + (i % 2 === 0 ? -0.008 : 0.008), Math.cos(ang) * r],
        rad: 0.056,
        k: 0.036,
      });
    }
    return buildSDFGeometry(m, [-0.54, 0.13, -0.54], [0.54, 0.32, 0.54], {
      h: 0.022,
      creaseAO: 0.16,
    });
  });
}

/** 乌萨奇柔软微弯大长兔耳 */
export function getUsagiEarGeo(): THREE.BufferGeometry {
  return cached('usagi-ear', () => {
    const m = new SDFModel();
    m.cone({ a: [0, 0, 0], b: [0.015, 0.18, 0.01], ra: 0.072, rb: 0.082, k: 0.03 });
    m.cone({ a: [0.015, 0.18, 0.01], b: [0.065, 0.35, 0.035], ra: 0.082, rb: 0.058, k: 0.04 });
    return buildSDFGeometry(m, [-0.11, -0.08, -0.10], [0.16, 0.44, 0.13], {
      h: 0.018,
      creaseAO: 0.12,
    });
  });
}

// ============================================================================
// 4. 轻松熊 & 熊妹 — 圆润胖嘟嘟布偶熊躯干、毛绒大熊头、熊妹驯鹿帽与鹿角
// ============================================================================

/** 轻松熊/熊妹胖乎乎软萌熊身（自然梨形小圆肚，告别柱状躯干） */
export function getBearTorsoGeo(): THREE.BufferGeometry {
  return cached('bear-torso', () => {
    const m = new SDFModel();
    m.ell({ c: [0, 0.58, 0], r: [0.29, 0.22, 0.27], k: 0.08 });
    m.ell({ c: [0, 0.38, 0.03], r: [0.355, 0.25, 0.335], k: 0.10 });
    return buildSDFGeometry(m, [-0.42, 0.10, -0.38], [0.42, 0.84, 0.42], {
      h: 0.025,
      creaseAO: 0.14,
    });
  });
}

/** 轻松熊/熊妹标志性宽润软萌熊头（自然微宽双颊） */
export function getBearHeadGeo(): THREE.BufferGeometry {
  return cached('bear-head', () => {
    const m = new SDFModel();
    m.ell({ c: [0, 0.02, 0], r: [0.43, 0.355, 0.365], k: 0.08 });
    m.ell({ c: [-0.22, -0.08, 0.08], r: [0.21, 0.19, 0.21], k: 0.11 });
    m.ell({ c: [0.22, -0.08, 0.08], r: [0.21, 0.19, 0.21], k: 0.11 });
    return buildSDFGeometry(m, [-0.49, -0.38, -0.42], [0.49, 0.42, 0.42], {
      h: 0.025,
      creaseAO: 0.12,
    });
  });
}

/** 熊妹毛绒驯鹿兜帽（柔和包住圆脸的白毛帽身） */
export function getKoriHoodGeo(): THREE.BufferGeometry {
  return cached('kori-hood', () => {
    const m = new SDFModel();
    m.ell({ c: [0, 0.02, -0.055], r: [0.47, 0.405, 0.415], k: 0.06 });
    // 正面环脸毛绒波浪圈
    const count = 18;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2;
      m.sphere({
        c: [Math.cos(ang) * 0.425, Math.sin(ang) * 0.355 + 0.01, 0.155],
        rad: 0.065 + (i % 2 === 0 ? 0.008 : 0),
        k: 0.042,
      });
    }
    // 挖空面部开口，自然露出熊妹软萌小脸
    m.ell({ c: [0, 0.0, 0.22], r: [0.385, 0.315, 0.26], k: 0.04, carve: true });
    return buildSDFGeometry(m, [-0.54, -0.44, -0.52], [0.54, 0.48, 0.30], {
      h: 0.025,
      creaseAO: 0.18,
    });
  });
}

/** 熊妹圆润毛绒驯鹿小分叉角 */
export function getReindeerAntlerGeo(): THREE.BufferGeometry {
  return cached('reindeer-antler', () => {
    const m = new SDFModel();
    m.cone({ a: [0, 0, 0], b: [0.02, 0.24, 0], ra: 0.042, rb: 0.036, k: 0.02 });
    m.cone({ a: [0.01, 0.12, 0], b: [0.115, 0.21, 0.01], ra: 0.034, rb: 0.03, k: 0.024 });
    m.cone({ a: [0.005, 0.16, 0], b: [-0.085, 0.25, 0.01], ra: 0.032, rb: 0.028, k: 0.024 });
    return buildSDFGeometry(m, [-0.14, -0.05, -0.08], [0.17, 0.31, 0.08], {
      h: 0.016,
      creaseAO: 0.16,
    });
  });
}

// ============================================================================
// 5. 角落生物五小只 — Q 弹软糯水滴团子（带无缝小短手融合感）
// ============================================================================

/** 角落生物超软糯水滴麻薯团子（微宽圆底 + 柔和鼓颊 + 顶圆润收弧） */
export function getSumikkoSculptGeo(): THREE.BufferGeometry {
  return cached('sumikko-mochi', () => {
    const m = new SDFModel();
    // 饱满下身团子基座
    m.ell({ c: [0, 0.37, 0.01], r: [0.455, 0.33, 0.425], k: 0.10 });
    // 上半圆润小脑门
    m.ell({ c: [0, 0.72, 0.0], r: [0.385, 0.33, 0.365], k: 0.14 });
    // 微扁软落地底面（像糯米团子软软坐着）
    m.ell({ c: [0, -0.08, 0], r: [0.58, 0.15, 0.58], k: 0.05, carve: true });
    return buildSDFGeometry(m, [-0.52, 0.02, -0.48], [0.52, 1.12, 0.48], {
      h: 0.025,
      cylindricalUV: { yMin: 0.05, yMax: 1.05, uRepeat: 1.5 },
      creaseAO: 0.14,
    });
  });
}
