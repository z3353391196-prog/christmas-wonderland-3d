import * as THREE from 'three';

/**
 * 共享 gflow 绘本美术贴图异步加载缓存（单次加载、全场景复用、失败自动回退程序化底图）
 */
const artImageCache = new Map<string, Promise<HTMLImageElement>>();

function loadArtImage(url: string): Promise<HTMLImageElement> {
  const existing = artImageCache.get(url);
  if (existing) return existing;
  const p = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = url;
  });
  artImageCache.set(url, p);
  return p;
}

/**
 * 根据高度场原地刷新 DataTexture 法线贴图（确保法线与 gflow 漫反射贴图像素级严格对齐）
 */
function updateNormalDataFromHeight(
  height: Float32Array,
  size: number,
  strength: number,
  targetData: Uint8Array
): void {
  const idx = (x: number, y: number) => ((y + size) % size) * size + ((x + size) % size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = height[idx(x - 1, y - 1)];
      const t = height[idx(x, y - 1)];
      const tr = height[idx(x + 1, y - 1)];
      const l = height[idx(x - 1, y)];
      const r = height[idx(x + 1, y)];
      const bl = height[idx(x - 1, y + 1)];
      const b = height[idx(x, y + 1)];
      const br = height[idx(x + 1, y + 1)];

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);

      const o = (y * size + x) * 4;
      targetData[o] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      targetData[o + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      targetData[o + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      targetData[o + 3] = 255;
    }
  }
}

/**
 * 确定性伪随机与周期性 2D 噪声工具（确保所有 PBR 贴图无缝平铺）
 */
function hash2(x: number, y: number, period: number, seed: number): number {
  const px = ((x % period) + period) % period;
  const py = ((y % period) + period) % period;
  let n = Math.imul(px, 374761393) + Math.imul(py, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function tileableValueNoise(u: number, v: number, period: number, seed: number): number {
  const x = u * period;
  const y = v * period;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);

  const n00 = hash2(x0, y0, period, seed);
  const n10 = hash2(x0 + 1, y0, period, seed);
  const n01 = hash2(x0, y0 + 1, period, seed);
  const n11 = hash2(x0 + 1, y0 + 1, period, seed);

  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

function tileableFbm(u: number, v: number, basePeriod: number, octaves: number, seed: number): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let period = basePeriod;
  for (let i = 0; i < octaves; i++) {
    sum += tileableValueNoise(u, v, period, seed + i * 97) * amp;
    norm += amp;
    amp *= 0.5;
    period *= 2;
  }
  return sum / norm;
}

/**
 * 从高度场直接用 Sobel 算子导出高精度无缝 Normal Map
 */
function heightToNormalTexture(
  height: Float32Array,
  size: number,
  strength: number,
  repeatX: number,
  repeatY: number
): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  const idx = (x: number, y: number) => ((y + size) % size) * size + ((x + size) % size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = height[idx(x - 1, y - 1)];
      const t = height[idx(x, y - 1)];
      const tr = height[idx(x + 1, y - 1)];
      const l = height[idx(x - 1, y)];
      const r = height[idx(x + 1, y)];
      const bl = height[idx(x - 1, y + 1)];
      const b = height[idx(x, y + 1)];
      const br = height[idx(x + 1, y + 1)];

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);

      const o = (y * size + x) * 4;
      data[o] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      data[o + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      data[o + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      data[o + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

export interface PBRTextureSet {
  map: THREE.CanvasTexture | THREE.DataTexture;
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
}

/**
 * 1. 高清湿润覆雪古旧鹅卵石 PBR 套件（Voronoi 错缝天然块石 + 融雪镜面反光 + 缝隙积雪）
 */
export function createWetCobblestonePBR(repeatX = 4, repeatY = 16): PBRTextureSet {
  const size = 512;
  const height = new Float32Array(size * size);
  const albedoData = new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);

  const cols = 10;
  const rows = 16;

  // 预生成周期性错缝石块中心
  const centers: { x: number; y: number; shade: number; warm: number }[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const stagger = (r % 2) * 0.5;
      const jx = (hash2(c, r, 1024, 11) - 0.5) * 0.24;
      const jy = (hash2(c, r, 1024, 23) - 0.5) * 0.18;
      centers.push({
        x: ((c + stagger + 0.5 + jx) / cols + 1) % 1,
        y: ((r + 0.5 + jy) / rows + 1) % 1,
        shade: 0.72 + hash2(c, r, 1024, 37) * 0.45,
        warm: (hash2(c, r, 1024, 53) - 0.45) * 18,
      });
    }
  }

  for (let py = 0; py < size; py++) {
    const v = py / size;
    const gr = Math.floor(v * rows);
    for (let px = 0; px < size; px++) {
      const u = px / size;
      const gc = Math.floor(u * cols);

      let d1 = 999;
      let d2 = 999;
      let bestShade = 1;
      let bestWarm = 0;

      for (let dr = -1; dr <= 1; dr++) {
        const nr = ((gr + dr) % rows + rows) % rows;
        for (let dc = -2; dc <= 2; dc++) {
          const nc = ((gc + dc) % cols + cols) % cols;
          const cell = centers[nr * cols + nc];
          let dx = u - cell.x;
          let dy = v - cell.y;
          if (dx > 0.5) dx -= 1;
          if (dx < -0.5) dx += 1;
          if (dy > 0.5) dy -= 1;
          if (dy < -0.5) dy += 1;
          // 椭圆拉伸匹配欧洲长方石砖比例
          const sx = dx * cols;
          const sy = dy * rows * 1.15;
          const dist = Math.sqrt(sx * sx + sy * sy);
          if (dist < d1) {
            d2 = d1;
            d1 = dist;
            bestShade = cell.shade;
            bestWarm = cell.warm;
          } else if (dist < d2) {
            d2 = dist;
          }
        }
      }

      const edge = d2 - d1;
      const rockMicro = tileableFbm(u, v, 24, 3, 71);
      const snowPatch = tileableFbm(u, v, 4, 3, 191);

      // 拱形隆起石块高度场
      const stoneMask = THREE.MathUtils.smoothstep(edge, 0.04, 0.22);
      const dome = Math.pow(Math.max(0, 1 - d1 * 1.2), 0.55);
      const hVal = stoneMask * (0.38 + dome * 0.52 + (rockMicro - 0.5) * 0.14);
      height[py * size + px] = hVal;

      // 缝隙积雪与边沿轻雪
      const creviceSnow = (1 - stoneMask) * THREE.MathUtils.smoothstep(snowPatch, 0.28, 0.62);
      const surfaceSnow = THREE.MathUtils.smoothstep(snowPatch + (1 - dome) * 0.18, 0.72, 0.88);
      const snowMix = Math.min(1, creviceSnow * 0.92 + surfaceSnow * 0.75);

      // 湿润深青灰玄武岩鹅卵石基础色
      const baseR = (42 + rockMicro * 24 + bestWarm) * bestShade;
      const baseG = (45 + rockMicro * 24 + bestWarm * 0.5) * bestShade;
      const baseB = (54 + rockMicro * 28) * bestShade;

      // 石缝暗色与积雪亮白冷灰混合
      const creviceFactor = 0.35 + stoneMask * 0.65;
      const rCol = THREE.MathUtils.lerp(baseR * creviceFactor, 218, snowMix);
      const gCol = THREE.MathUtils.lerp(baseG * creviceFactor, 228, snowMix);
      const bCol = THREE.MathUtils.lerp(baseB * creviceFactor, 244, snowMix);

      const o = (py * size + px) * 4;
      albedoData[o] = Math.min(255, Math.max(0, Math.round(rCol)));
      albedoData[o + 1] = Math.min(255, Math.max(0, Math.round(gCol)));
      albedoData[o + 2] = Math.min(255, Math.max(0, Math.round(bCol)));
      albedoData[o + 3] = 255;

      // 粗糙度：石块顶面因融雪湿润呈现低粗糙度 (0.20~0.36) 反射金色路灯光泽；雪和缝隙粗糙 (0.88)
      const wetStoneRough = 0.20 + rockMicro * 0.16;
      const rough = THREE.MathUtils.lerp(wetStoneRough, 0.9, Math.max(snowMix, (1 - stoneMask) * 0.85));
      const rByte = Math.round(rough * 255);
      roughData[o] = rByte;
      roughData[o + 1] = rByte;
      roughData[o + 2] = rByte;
      roughData[o + 3] = 255;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const initImg = ctx.createImageData(size, size);
  initImg.data.set(albedoData);
  ctx.putImageData(initImg, 0, 0);

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  map.needsUpdate = true;

  const roughnessMap = new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeatX, repeatY);
  roughnessMap.needsUpdate = true;

  const normalMap = heightToNormalTexture(height, size, 3.6, repeatX, repeatY);

  // 无缝接入 gflow 手绘覆雪鹅卵石贴图，并像素级实时衍生匹配的湿石/积雪法线与粗糙度
  loadArtImage('./art/cobble-snow.webp')
    .then((img) => {
      ctx.drawImage(img, 0, 0, size, size);
      map.needsUpdate = true;

      const pixels = ctx.getImageData(0, 0, size, size).data;
      const derivedHeight = new Float32Array(size * size);
      const rTarget = roughnessMap.image.data as Uint8Array;
      for (let i = 0; i < size * size; i++) {
        const o = i * 4;
        const r = pixels[o] / 255;
        const g = pixels[o + 1] / 255;
        const b = pixels[o + 2] / 255;
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        // 偏白偏冷的缝隙积雪高亮度且粗糙；深色暖石块高凸且湿润反光
        const isSnow = Math.max(0, Math.min(1, (lum - 0.62) * 3.2));
        derivedHeight[i] = isSnow > 0.35 ? 0.28 + lum * 0.14 : 0.45 + lum * 0.55;
        const roughVal = isSnow * 0.88 + (1 - isSnow) * (0.24 + (1 - lum) * 0.18);
        const rByte = Math.round(Math.min(1, Math.max(0.18, roughVal)) * 255);
        rTarget[o] = rByte;
        rTarget[o + 1] = rByte;
        rTarget[o + 2] = rByte;
        rTarget[o + 3] = 255;
      }
      updateNormalDataFromHeight(derivedHeight, size, 3.2, normalMap.image.data as Uint8Array);
      normalMap.needsUpdate = true;
      roughnessMap.needsUpdate = true;
    })
    .catch(() => {
      // 保留程序化贴图回退
    });

  return { map, normalMap, roughnessMap };
}

/**
 * 2. 高清蓬松冬日积雪 PBR 套件（柔波雪纹 + 微冰晶闪光粗糙度）
 */
export function createSnowPBR(repeat = 26): PBRTextureSet {
  const size = 512;
  const height = new Float32Array(size * size);
  const albedoData = new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);

  for (let py = 0; py < size; py++) {
    const v = py / size;
    for (let px = 0; px < size; px++) {
      const u = px / size;
      const drift = tileableFbm(u, v, 4, 4, 307);
      const micro = tileableFbm(u, v, 32, 2, 509);
      const sparkle = hash2(px, py, size, 991) > 0.992 ? 1.0 : 0.0;

      height[py * size + px] = drift * 0.82 + micro * 0.18;

      const shade = 205 + drift * 36 + sparkle * 14;
      const o = (py * size + px) * 4;
      albedoData[o] = Math.min(255, Math.round(shade * 0.94));
      albedoData[o + 1] = Math.min(255, Math.round(shade * 0.97));
      albedoData[o + 2] = Math.min(255, Math.round(Math.min(255, shade * 1.03)));
      albedoData[o + 3] = 255;

      // 细微冰晶低粗糙度闪点
      const rVal = sparkle > 0.5 ? 0.18 : 0.78 + micro * 0.16;
      const rByte = Math.round(rVal * 255);
      roughData[o] = rByte;
      roughData[o + 1] = rByte;
      roughData[o + 2] = rByte;
      roughData[o + 3] = 255;
    }
  }

  const map = new THREE.DataTexture(albedoData, size, size, THREE.RGBAFormat);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeat, repeat);
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;

  const roughnessMap = new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeat, repeat);
  roughnessMap.needsUpdate = true;

  const normalMap = heightToNormalTexture(height, size, 1.8, repeat, repeat);

  return { map, normalMap, roughnessMap };
}

/**
 * 3. 古旧中世纪灰泥墙 & 粗石砌块 PBR 套件（霍格莫德木屋建筑材质）
 */
export function createPlasterWallPBR(repeatX = 2, repeatY = 2): PBRTextureSet {
  const size = 512;
  const height = new Float32Array(size * size);
  const albedoData = new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);

  for (let py = 0; py < size; py++) {
    const v = py / size;
    for (let px = 0; px < size; px++) {
      const u = px / size;
      const blotch = tileableFbm(u, v, 6, 4, 613);
      const grit = tileableFbm(u, v, 36, 2, 733);
      const damp = tileableFbm(u, v * 0.5, 4, 2, 811);

      height[py * size + px] = blotch * 0.65 + grit * 0.35;

      // 温润古旧泛黄米灰灰泥
      const base = 98 + blotch * 48 + (grit - 0.5) * 18 - damp * 16;
      const o = (py * size + px) * 4;
      albedoData[o] = Math.min(255, Math.max(20, Math.round(base * 1.06)));
      albedoData[o + 1] = Math.min(255, Math.max(20, Math.round(base * 0.98)));
      albedoData[o + 2] = Math.min(255, Math.max(20, Math.round(base * 0.87)));
      albedoData[o + 3] = 255;

      const rByte = Math.round((0.82 + grit * 0.14) * 255);
      roughData[o] = rByte;
      roughData[o + 1] = rByte;
      roughData[o + 2] = rByte;
      roughData[o + 3] = 255;
    }
  }

  const map = new THREE.DataTexture(albedoData, size, size, THREE.RGBAFormat);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;

  const roughnessMap = new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeatX, repeatY);
  roughnessMap.needsUpdate = true;

  const normalMap = heightToNormalTexture(height, size, 2.2, repeatX, repeatY);
  return { map, normalMap, roughnessMap };
}

/**
 * 4. 中世纪深色石砌地基 / 烟囱砖石 PBR 套件
 */
export function createMasonryStonePBR(repeatX = 3, repeatY = 2): PBRTextureSet {
  const size = 512;
  const height = new Float32Array(size * size);
  const albedoData = new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);

  const rows = 12;
  const cols = 6;

  for (let py = 0; py < size; py++) {
    const v = py / size;
    const rowIdx = Math.floor(v * rows);
    const rv = (v * rows) % 1;
    const stagger = (rowIdx % 2) * 0.5;
    for (let px = 0; px < size; px++) {
      const u = px / size;
      const su = (u * cols + stagger) % cols;
      const colIdx = Math.floor(su);
      const ru = su % 1;

      const mortarX = Math.min(ru, 1 - ru);
      const mortarY = Math.min(rv, 1 - rv);
      const blockMask =
        THREE.MathUtils.smoothstep(mortarX, 0.03, 0.09) *
        THREE.MathUtils.smoothstep(mortarY, 0.05, 0.14);

      const tone = 0.72 + hash2(colIdx, rowIdx, 256, 401) * 0.48;
      const grain = tileableFbm(u, v, 24, 3, 443);

      height[py * size + px] = blockMask * (0.45 + grain * 0.55);

      const base = (56 + grain * 32) * tone * (0.35 + blockMask * 0.65);
      const o = (py * size + px) * 4;
      albedoData[o] = Math.round(base * 1.02);
      albedoData[o + 1] = Math.round(base * 0.99);
      albedoData[o + 2] = Math.round(base * 1.05);
      albedoData[o + 3] = 255;

      const rByte = Math.round((0.76 + (1 - blockMask) * 0.2 + grain * 0.08) * 255);
      roughData[o] = rByte;
      roughData[o + 1] = rByte;
      roughData[o + 2] = rByte;
      roughData[o + 3] = 255;
    }
  }

  const map = new THREE.DataTexture(albedoData, size, size, THREE.RGBAFormat);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;

  const roughnessMap = new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeatX, repeatY);
  roughnessMap.needsUpdate = true;

  const normalMap = heightToNormalTexture(height, size, 3.2, repeatX, repeatY);
  return { map, normalMap, roughnessMap };
}

/**
 * 5. 深色古老橡木木纹 PBR（用于木屋梁柱、窗框、松树干与酒桶）
 */
export function createTimberWoodPBR(repeatX = 1, repeatY = 3): PBRTextureSet {
  const size = 256;
  const height = new Float32Array(size * size);
  const albedoData = new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);

  for (let py = 0; py < size; py++) {
    const v = py / size;
    for (let px = 0; px < size; px++) {
      const u = px / size;
      const streak = tileableFbm(u * 4, v * 0.5, 8, 3, 919);
      const fiber = Math.sin((u * 28 + streak * 4.5) * Math.PI * 2) * 0.5 + 0.5;
      height[py * size + px] = fiber * 0.6 + streak * 0.4;

      const val = 34 + fiber * 24 + streak * 18;
      const o = (py * size + px) * 4;
      albedoData[o] = Math.round(val * 1.15);
      albedoData[o + 1] = Math.round(val * 0.85);
      albedoData[o + 2] = Math.round(val * 0.64);
      albedoData[o + 3] = 255;

      const rByte = Math.round((0.8 + (1 - fiber) * 0.16) * 255);
      roughData[o] = rByte;
      roughData[o + 1] = rByte;
      roughData[o + 2] = rByte;
      roughData[o + 3] = 255;
    }
  }

  const map = new THREE.DataTexture(albedoData, size, size, THREE.RGBAFormat);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;

  const roughnessMap = new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeatX, repeatY);
  roughnessMap.needsUpdate = true;

  const normalMap = heightToNormalTexture(height, size, 2.4, repeatX, repeatY);
  return { map, normalMap, roughnessMap };
}

/**
 * 6. 霍格莫德魔法店铺内景暖光橱窗纹理（含室内书架/魔药瓶/复古吊灯层次，非单调格子）
 */
export function createCozyShopWindowTexture(variant = 0): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // 温暖壁炉 & 烛火室内氛围背景渐变
  const bgGrad = ctx.createRadialGradient(
    size * (0.48 + variant * 0.05),
    size * 0.56,
    24,
    size * 0.5,
    size * 0.5,
    size * 0.76
  );
  bgGrad.addColorStop(0, '#fff7d4');
  bgGrad.addColorStop(0.32, '#ffd073');
  bgGrad.addColorStop(0.68, '#d97a22');
  bgGrad.addColorStop(1, '#5c260a');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, size, size);

  // 室内温暖剪影：层板、魔法书脊、药水瓶与悬挂吊灯
  ctx.fillStyle = 'rgba(42, 18, 6, 0.52)';
  // 顶部吊灯剪影与柔光
  ctx.fillRect(size * 0.49, 0, 8, size * 0.22);
  ctx.beginPath();
  ctx.arc(size * 0.5, size * 0.25, 26, Math.PI, 0);
  ctx.fill();

  const lampGlow = ctx.createRadialGradient(size * 0.5, size * 0.28, 4, size * 0.5, size * 0.28, 120);
  lampGlow.addColorStop(0, 'rgba(255, 252, 224, 0.95)');
  lampGlow.addColorStop(0.45, 'rgba(255, 200, 95, 0.45)');
  lampGlow.addColorStop(1, 'rgba(255, 160, 50, 0)');
  ctx.fillStyle = lampGlow;
  ctx.fillRect(0, 0, size, size);

  // 两层木架与陈列物剪影
  ctx.fillStyle = 'rgba(38, 17, 7, 0.65)';
  const shelfYs = [size * 0.58, size * 0.82];
  shelfYs.forEach((sy, sIdx) => {
    ctx.fillRect(24, sy, size - 48, 12);
    let cx = 42;
    let seed = 101 + variant * 31 + sIdx * 73;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    while (cx < size - 58) {
      const itemW = 14 + rand() * 22;
      const itemH = 26 + rand() * 52;
      if (rand() > 0.35) {
        // 书籍/魔杖盒
        ctx.fillRect(cx, sy - itemH, itemW, itemH);
      } else {
        // 复古魔药瓶/圆罐
        ctx.beginPath();
        ctx.arc(cx + itemW * 0.5, sy - itemW * 0.55, itemW * 0.55, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(cx + itemW * 0.32, sy - itemW * 1.45, itemW * 0.36, itemW * 0.6);
      }
      cx += itemW + 6 + rand() * 14;
    }
  });

  // 玻璃边缘微霜与暖金反光
  const frostGrad = ctx.createRadialGradient(size * 0.5, size * 0.5, size * 0.25, size * 0.5, size * 0.5, size * 0.68);
  frostGrad.addColorStop(0, 'rgba(255,255,255,0)');
  frostGrad.addColorStop(1, 'rgba(180, 210, 245, 0.22)');
  ctx.fillStyle = frostGrad;
  ctx.fillRect(0, 0, size, size);

  // 精细铅条/黑木窗格
  ctx.strokeStyle = '#19120d';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, size - 14, size - 14);
  ctx.lineWidth = 8;
  const cols = variant === 0 ? 4 : 3;
  const rows = 4;
  for (let i = 1; i < cols; i++) {
    ctx.beginPath();
    ctx.moveTo((size / cols) * i, 0);
    ctx.lineTo((size / cols) * i, size);
    ctx.stroke();
  }
  for (let j = 1; j < rows; j++) {
    ctx.beginPath();
    ctx.moveTo(0, (size / rows) * j);
    ctx.lineTo(size, (size / rows) * j);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const winUrl = variant === 0 ? './art/win-cozy-0.webp' : './art/win-cozy-1.webp';
  loadArtImage(winUrl)
    .then((img) => {
      ctx.clearRect(0, 0, size, size);
      ctx.drawImage(img, 0, 0, size, size);
      tex.needsUpdate = true;
    })
    .catch(() => {});

  return tex;
}

/**
 * 7. 高精真实覆雪松针枝桠贴图（1024x1024 带透明 Alpha 剪裁，用于彻底取代低模圆锥松树！）
 */
export function createSnowyPineBranchTexture(): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  let seed = 202612;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // 从底部中央 (512, 990) 向上扇形舒展的真实雪松枝条体系
  const drawBranch = (
    x0: number,
    y0: number,
    angle: number,
    len: number,
    thickness: number,
    depth: number
  ) => {
    const x1 = x0 + Math.cos(angle) * len;
    const y1 = y0 + Math.sin(angle) * len;

    // 木质小枝干
    ctx.strokeStyle = depth === 0 ? '#2b1e15' : '#24291d';
    ctx.lineWidth = thickness;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();

    // 沿枝条密生辐射状深墨绿松针
    const needleCount = Math.floor(len * (depth === 0 ? 0.55 : 0.72));
    for (let i = 0; i < needleCount; i++) {
      const t = i / Math.max(1, needleCount);
      const nx = x0 + (x1 - x0) * t;
      const ny = y0 + (y1 - y0) * t;
      const nLen = (1 - t * 0.42) * (depth === 0 ? 58 : 38) * (0.75 + rand() * 0.5);

      for (const side of [-1, 1]) {
        const nAngle = angle + side * (0.42 + rand() * 0.48);
        const ex = nx + Math.cos(nAngle) * nLen;
        const ey = ny + Math.sin(nAngle) * nLen;

        // 层次丰富的松针绿（深墨绿底 + 偏蓝冷杉绿）
        const shade = Math.floor(24 + rand() * 34);
        ctx.strokeStyle = `rgb(${Math.floor(shade * 0.45)}, ${shade + 22}, ${Math.floor(shade * 0.78 + 8)})`;
        ctx.lineWidth = depth === 0 ? 3.8 : 2.6;
        ctx.beginPath();
        ctx.moveTo(nx, ny);
        ctx.lineTo(ex, ey);
        ctx.stroke();

        // 枝条上侧针尖自然挂绒雪
        if (rand() < (depth === 0 ? 0.24 : 0.36) && t > 0.2) {
          ctx.strokeStyle = `rgba(216, 229, 246, ${0.65 + rand() * 0.3})`;
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(nx + (ex - nx) * 0.42, ny + (ey - ny) * 0.42);
          ctx.lineTo(ex, ey);
          ctx.stroke();
        }
      }
    }

    // 递归分生侧枝
    if (depth < 2) {
      const subCount = depth === 0 ? 7 : 3;
      for (let s = 1; s <= subCount; s++) {
        const t = 0.14 + (s / (subCount + 1)) * 0.78;
        const sx = x0 + (x1 - x0) * t;
        const sy = y0 + (y1 - y0) * t;
        const subLen = len * (1 - t * 0.56) * (depth === 0 ? 0.52 : 0.48);
        for (const side of [-1, 1]) {
          drawBranch(
            sx,
            sy,
            angle + side * (0.58 + rand() * 0.22),
            subLen,
            thickness * 0.6,
            depth + 1
          );
        }
      }
    }

    // 枝梢柔软蓬松雪团点缀
    if (depth >= 1 && rand() < 0.65) {
      const snowR = 12 + rand() * 18;
      const g = ctx.createRadialGradient(x1, y1, 2, x1, y1, snowR);
      g.addColorStop(0, 'rgba(232, 240, 252, 0.88)');
      g.addColorStop(0.65, 'rgba(202, 218, 240, 0.52)');
      g.addColorStop(1, 'rgba(190, 210, 238, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x1, y1, snowR, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  // 绘制主枝与左右护翼枝，形成饱满自然的松枝扇片
  drawBranch(size * 0.5, size * 0.96, -Math.PI / 2, size * 0.84, 15, 0);
  drawBranch(size * 0.5, size * 0.92, -Math.PI / 2 - 0.48, size * 0.62, 10, 1);
  drawBranch(size * 0.5, size * 0.92, -Math.PI / 2 + 0.48, size * 0.62, 10, 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * 8. 单反大光圈暖金 Bokeh 软光斑贴图（纯高斯径向柔光，无交叉过曝线，彻底杜绝黑心伪影）
 */
export function createBokehGlowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;

  ctx.clearRect(0, 0, size, size);
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, 'rgba(255, 250, 224, 1.0)');
  grad.addColorStop(0.24, 'rgba(255, 226, 148, 0.92)');
  grad.addColorStop(0.52, 'rgba(255, 178, 66, 0.42)');
  grad.addColorStop(0.80, 'rgba(255, 140, 32, 0.10)');
  grad.addColorStop(1.0, 'rgba(255, 120, 20, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 9. 柔和云雾 / 炊烟贴图（用于烟囱上升青烟与霍格沃茨山腰体积夜雾）
 */
export function createSoftSmokeTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (x / size) * 2 - 1;
      const ny = (y / size) * 2 - 1;
      const r = Math.sqrt(nx * nx + ny * ny);
      const radial = Math.pow(Math.max(0, 1 - r), 1.8);
      const cloud = tileableFbm(x / size, y / size, 4, 4, 1559);
      const alpha = Math.max(0, Math.min(1, radial * (0.45 + cloud * 0.95)));

      const o = (y * size + x) * 4;
      img.data[o] = 215;
      img.data[o + 1] = 228;
      img.data[o + 2] = 248;
      img.data[o + 3] = Math.round(alpha * 255);
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 10. 高清仿真弯月贴图（清晰锐利的一弯银月 + 柔和冷蓝大气微晕）
 */
export function createCrescentMoonTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;

  ctx.clearRect(0, 0, size, size);

  // 极淡的冷蓝月光大气外晕（位于弯月亮面一侧，绝不填满暗部）
  const halo = ctx.createRadialGradient(c + 12, c + 4, size * 0.06, c + 8, c + 2, size * 0.46);
  halo.addColorStop(0, 'rgba(185, 215, 255, 0.24)');
  halo.addColorStop(0.45, 'rgba(105, 148, 225, 0.09)');
  halo.addColorStop(1, 'rgba(60, 100, 190, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, size, size);

  // 离屏绘制清晰锐利的弯月轮廓
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d')!;
  octx.save();
  octx.beginPath();
  octx.arc(c, c, size * 0.22, 0, Math.PI * 2);
  octx.clip();

  const moonGrad = octx.createRadialGradient(c + 14, c + 6, 4, c, c, size * 0.24);
  moonGrad.addColorStop(0, '#ffffff');
  moonGrad.addColorStop(0.7, '#e2edff');
  moonGrad.addColorStop(1, '#b6ccf0');
  octx.fillStyle = moonGrad;
  octx.fillRect(0, 0, size, size);

  // 轻柔月海阴影
  for (let i = 0; i < 10; i++) {
    const mx = c + 12 + (hash2(i, 1, 64, 7) - 0.5) * size * 0.22;
    const my = c + (hash2(i, 2, 64, 13) - 0.5) * size * 0.28;
    const mr = 5 + hash2(i, 3, 64, 29) * 10;
    octx.fillStyle = 'rgba(130, 152, 190, 0.2)';
    octx.beginPath();
    octx.arc(mx, my, mr, 0, Math.PI * 2);
    octx.fill();
  }

  // 明显切出一弯纤细优雅的新月月牙（扣减圆半径略大于月亮半径，仅保留右侧优雅弯弧）
  octx.globalCompositeOperation = 'destination-out';
  octx.beginPath();
  octx.arc(c - size * 0.055, c - size * 0.035, size * 0.225, 0, Math.PI * 2);
  octx.fill();
  octx.restore();

  ctx.drawImage(off, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 11. 高清霍格莫德专属手绘复古木雕烫金招牌纹理（清晰衬线字体 + 装饰边框，每家店独一无二！）
 */
export function createShopSignTexture(
  title: string,
  subtitle: string,
  bgHex: string,
  goldHex = '#f5d27a'
): THREE.CanvasTexture {
  const w = 512;
  const h = 160;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // 深色复古木牌渐变底
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, bgHex);
  grad.addColorStop(1, '#120c09');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // 木纹微妙水平线
  ctx.fillStyle = 'rgba(255, 220, 160, 0.05)';
  for (let y = 0; y < h; y += 6) {
    ctx.fillRect(0, y, w, 2);
  }

  // 双层复古烫金装饰边线与四角星花
  ctx.strokeStyle = goldHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, w - 36, h - 36);

  const drawTypography = () => {
    // 主店名（高清 Canvas 排版，彻底避免 AI 生图文字畸变）
    ctx.save();
    ctx.fillStyle = goldHex;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 34px "Noto Serif SC", Georgia, "Times New Roman", serif';
    ctx.shadowColor = 'rgba(18, 8, 2, 0.92)';
    ctx.shadowBlur = 10;
    ctx.fillText(title, w * 0.5, subtitle ? h * 0.43 : h * 0.52, w - 136);

    if (subtitle) {
      ctx.shadowBlur = 6;
      ctx.font = 'italic 17px "Noto Serif SC", Georgia, "Times New Roman", serif';
      ctx.fillStyle = '#fae8c0';
      ctx.fillText(subtitle, w * 0.5, h * 0.72, w - 150);
    }
    ctx.restore();
  };

  drawTypography();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  // 叠加无字手绘雕花烫金木牌底图，再叠绘清晰文字
  loadArtImage('./art/sign-plaque.webp')
    .then((img) => {
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      // 叠加一层轻微店铺主题色染色，保留各店辨识度
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = bgHex;
      ctx.globalAlpha = 0.28;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
      drawTypography();
      tex.needsUpdate = true;
    })
    .catch(() => {});

  return tex;
}

/**
 * 12. 蜂蜜公爵 / 糖果主题绚丽暖光橱窗纹理（彩色糖果罐 + 圣诞树剪影 + 温暖琥珀灯光）
 */
export function createSweetShopWindowTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size * 0.5, size * 0.52, 20, size * 0.5, size * 0.5, size * 0.76);
  grad.addColorStop(0, '#fff7dc');
  grad.addColorStop(0.38, '#ffd485');
  grad.addColorStop(0.72, '#e27d4e');
  grad.addColorStop(1, '#5d212b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // 橱窗内五彩糖果玻璃罐
  const candyColors = ['#ff5978', '#54d9a6', '#ffd147', '#ff8243', '#b87dff', '#ff4757'];
  const shelves = [size * 0.56, size * 0.84];
  shelves.forEach((sy, sIdx) => {
    ctx.fillStyle = 'rgba(55, 18, 16, 0.65)';
    ctx.fillRect(20, sy, size - 40, 12);
    for (let i = 0; i < 6; i++) {
      const cx = 62 + i * 74;
      const r = 24 + ((i + sIdx) % 2) * 5;
      ctx.fillStyle = candyColors[(i + sIdx * 2) % candyColors.length];
      ctx.beginPath();
      ctx.arc(cx, sy - r - 2, r, 0, Math.PI * 2);
      ctx.fill();
      // 玻璃罐高光
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.arc(cx - r * 0.3, sy - r * 1.25, r * 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // 顶部节日彩旗挂饰
  ctx.strokeStyle = 'rgba(85, 22, 24, 0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 56);
  ctx.quadraticCurveTo(size * 0.5, 128, size, 56);
  ctx.stroke();

  // 奶油白欧式格子窗棂
  ctx.strokeStyle = '#f2e8d5';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, size - 14, size - 14);
  ctx.lineWidth = 7;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo((size / 4) * i, 0);
    ctx.lineTo((size / 4) * i, size);
    ctx.stroke();
  }
  for (let j = 1; j < 4; j++) {
    ctx.beginPath();
    ctx.moveTo(0, (size / 4) * j);
    ctx.lineTo(size, (size / 4) * j);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  loadArtImage('./art/win-sweet.webp')
    .then((img) => {
      ctx.clearRect(0, 0, size, size);
      ctx.drawImage(img, 0, 0, size, size);
      tex.needsUpdate = true;
    })
    .catch(() => {});

  return tex;
}

/**
 * 13. 节日条纹雨棚布纹理（用于蜂蜜公爵、帕笛芙茶馆、黄油啤酒摊等）
 */
export function createStripedAwningTexture(colorA: string, colorB: string): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const stripes = 8;
  const sw = size / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? colorA : colorB;
    ctx.fillRect(i * sw, 0, sw, size);
  }
  // 边缘微雪与织物暗影
  const shade = ctx.createLinearGradient(0, 0, 0, size);
  shade.addColorStop(0, 'rgba(235, 244, 255, 0.45)');
  shade.addColorStop(0.28, 'rgba(255, 255, 255, 0)');
  shade.addColorStop(1, 'rgba(0, 0, 0, 0.35)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 14. 镜面滑冰冰湖 PBR 套件（深海冰蓝底色 + 细腻冰刀弧形划痕 + 霜纹裂隙法线与极低粗糙度）
 */
export function createFrozenIcePBR(repeatX = 6, repeatY = 4): PBRTextureSet {
  const size = 512;
  const height = new Float32Array(size * size);
  const colorData = new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);

  // 先生成平滑的冰下霜层与深冰纹理
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const nLarge = tileableFbm(u, v, 4, 4, 9101);
      const nFine = tileableFbm(u, v, 14, 3, 9203);
      // 模拟细微冰裂脊线
      const ridgeRaw = Math.abs(tileableFbm(u + nLarge * 0.08, v - nLarge * 0.06, 6, 3, 9307) - 0.5);
      const crack = Math.max(0, 1 - ridgeRaw * 22);
      const frost = Math.max(0, (nLarge - 0.56) * 2.2) * (0.6 + 0.4 * nFine);

      const h = 0.5 + frost * 0.14 - crack * 0.22 + (nFine - 0.5) * 0.04;
      const idx = y * size + x;
      height[idx] = h;

      // 镜面冰面基色：偏深冷冰青，霜纹与冰裂处提亮为冰白
      const r = Math.min(255, Math.round(58 + frost * 125 + crack * 115 + nFine * 18));
      const g = Math.min(255, Math.round(108 + frost * 115 + crack * 115 + nFine * 22));
      const b = Math.min(255, Math.round(156 + frost * 85 + crack * 85 + nFine * 20));

      const o = idx * 4;
      colorData[o] = r;
      colorData[o + 1] = g;
      colorData[o + 2] = b;
      colorData[o + 3] = 255;

      // 低粗糙度区呈镜面，霜斑和冰裂微糙
      const rough = Math.min(255, Math.round((0.12 + frost * 0.36 + crack * 0.42 + nFine * 0.08) * 255));
      roughData[o] = rough;
      roughData[o + 1] = rough;
      roughData[o + 2] = rough;
      roughData[o + 3] = 255;
    }
  }

  // 在 Canvas 上叠加细腻的滑冰冰刀弧形微划痕（自动无缝环绕）
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const imgData = ctx.createImageData(size, size);
  imgData.data.set(colorData);
  ctx.putImageData(imgData, 0, 0);

  ctx.save();
  ctx.lineCap = 'round';
  let seed = 41891;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 65; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const radius = 38 + rand() * 110;
    const startA = rand() * Math.PI * 2;
    const arcLen = 0.55 + rand() * 1.1;
    ctx.strokeStyle = `rgba(218, 242, 255, ${(0.06 + rand() * 0.12).toFixed(3)})`;
    ctx.lineWidth = 0.7 + rand() * 1.1;
    // 环绕绘制防止平铺接缝
    for (let ox = -1; ox <= 1; ox++) {
      for (let oy = -1; oy <= 1; oy++) {
        ctx.beginPath();
        ctx.arc(cx + ox * size, cy + oy * size, radius, startA, startA + arcLen);
        ctx.stroke();
      }
    }
  }
  ctx.restore();

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const normalMap = heightToNormalTexture(height, size, 2.2, repeatX, repeatY);

  const roughnessMap = new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeatX, repeatY);
  roughnessMap.needsUpdate = true;

  // 接入 gflow 无缝冰湖霜花贴图，并衍生匹配冰花微凸法线与镜面粗糙度
  loadArtImage('./art/frozen-ice.webp')
    .then((img) => {
      ctx.drawImage(img, 0, 0, size, size);
      map.needsUpdate = true;

      const pixels = ctx.getImageData(0, 0, size, size).data;
      const derivedHeight = new Float32Array(size * size);
      const rTarget = roughnessMap.image.data as Uint8Array;
      for (let i = 0; i < size * size; i++) {
        const o = i * 4;
        const lum = (0.299 * pixels[o] + 0.587 * pixels[o + 1] + 0.114 * pixels[o + 2]) / 255;
        derivedHeight[i] = 0.4 + lum * 0.45;
        // 冰花亮纹略糙，深色冰面保持低粗糙度镜面反射
        const roughVal = 0.11 + Math.max(0, lum - 0.25) * 0.52;
        const rByte = Math.round(Math.min(0.68, roughVal) * 255);
        rTarget[o] = rByte;
        rTarget[o + 1] = rByte;
        rTarget[o + 2] = rByte;
        rTarget[o + 3] = 255;
      }
      updateNormalDataFromHeight(derivedHeight, size, 1.9, normalMap.image.data as Uint8Array);
      normalMap.needsUpdate = true;
      roughnessMap.needsUpdate = true;
    })
    .catch(() => {});

  return { map, normalMap, roughnessMap };
}

/**
 * 15. 圣诞树礼盒复古手绘无缝包装纸贴图组（红金雪花 / 祖母绿苏格兰格纹 / 奶金手绘驯鹿）
 */
export function createGiftWrapTextures(): THREE.Texture[] {
  const urls = ['./art/gift-red.webp', './art/gift-green.webp', './art/gift-cream.webp'];
  const loader = new THREE.TextureLoader();
  return urls.map((url) => {
    const tex = loader.load(url);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1.25, 1.25);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  });
}
