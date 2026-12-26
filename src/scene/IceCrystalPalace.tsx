import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * 构建精确无穿模的矩形框哥特尖拱立面（顶平齐，绝不与屋顶平台或顶部尖塔穿插！）
 */
function buildFlatTopGothicArchGeometry(
  outerW: number,
  outerH: number,
  archW: number,
  archH: number,
  depth: number
): THREE.ExtrudeGeometry {
  const hw = outerW * 0.5;
  const ahw = archW * 0.5;
  const springY = archH * 0.58;

  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, outerH);
  shape.lineTo(-hw, outerH);
  shape.closePath();

  const hole = new THREE.Path();
  hole.moveTo(-ahw, 0);
  hole.lineTo(-ahw, springY);
  hole.quadraticCurveTo(-ahw * 0.88, archH * 0.88, 0, archH);
  hole.quadraticCurveTo(ahw * 0.88, archH * 0.88, ahw, springY);
  hole.lineTo(ahw, 0);
  hole.closePath();
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.1,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -depth * 0.5);
  // 统一归一化 ExtrudeGeometry UV（使其与圆柱/方块晶面比例完全一致，正立面拱墙展现同等清晰的冰川裂纹与切面！）
  const uv = geo.attributes.uv;
  if (uv) {
    const scale = 1 / Math.max(outerW, outerH);
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * scale, uv.getY(i) * scale);
    }
    uv.needsUpdate = true;
  }
  return geo;
}

/**
 * 程序化生成真实「雕刻冰川冰块 / 切面水晶」四合一 PBR 贴图组（512×512）：
 * - Voronoi 多面晶体切面 + 真实冰裂纹路 + 冰内气泡条纹
 * - map：深邃清透蓝宝石冰芯 + 霜白裂隙折射纹
 * - normalMap：由高度场 Sobel 导出的锐利晶体切面与冰裂凹凸法线（彻底消灭塑料光滑假面！）
 * - roughnessMap：切面镜面抛光（roughness≈0.06）与冰裂霜纹（roughness≈0.55）强烈质感对比
 * - emissiveMap：仅在冰裂深缝与晶体棱边透出微弱次表面冷暖折射光，绝不整面塑料泛光！
 */
function createCarvedIceCrystalPBR(repeatX = 2, repeatY = 2) {
  const size = 512;
  const heightField = new Float32Array(size * size);
  const edgeField = new Float32Array(size * size);

  // 生成可无缝平铺的 42 颗 Voronoi 晶体切面晶胞中心
  let seed = 20261224;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const cellCount = 42;
  const ptsX = new Float32Array(cellCount);
  const ptsY = new Float32Array(cellCount);
  const cellTint = new Float32Array(cellCount);
  const cellSlopeX = new Float32Array(cellCount);
  const cellSlopeY = new Float32Array(cellCount);
  for (let i = 0; i < cellCount; i++) {
    ptsX[i] = rand();
    ptsY[i] = rand();
    cellTint[i] = rand();
    cellSlopeX[i] = (rand() - 0.5) * 2.2;
    cellSlopeY[i] = (rand() - 0.5) * 2.2;
  }

  // 生成 32 条内部冰川微裂隙折线
  const cracks: { x0: number; y0: number; x1: number; y1: number; w: number }[] = [];
  for (let i = 0; i < 36; i++) {
    let cx = rand();
    let cy = rand();
    for (let seg = 0; seg < 3; seg++) {
      const ang = rand() * Math.PI * 2;
      const len = 0.06 + rand() * 0.14;
      const nx = cx + Math.cos(ang) * len;
      const ny = cy + Math.sin(ang) * len;
      cracks.push({ x0: cx, y0: cy, x1: nx, y1: ny, w: 0.0022 + rand() * 0.0032 });
      cx = nx;
      cy = ny;
    }
  }

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;
  const cImg = cCtx.createImageData(size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;
  const rImg = rCtx.createImageData(size, size);

  const emisCanvas = document.createElement('canvas');
  emisCanvas.width = size;
  emisCanvas.height = size;
  const eCtx = emisCanvas.getContext('2d')!;
  const eImg = eCtx.createImageData(size, size);

  // 逐像素求无缝 Voronoi 晶体切面、棱边倒角与微霜颗粒
  for (let py = 0; py < size; py++) {
    const v = py / size;
    for (let px = 0; px < size; px++) {
      const u = px / size;
      let d1 = 999;
      let d2 = 999;
      let bestIdx = 0;
      let bestDx = 0;
      let bestDy = 0;

      for (let i = 0; i < cellCount; i++) {
        let dx = u - ptsX[i];
        let dy = v - ptsY[i];
        if (dx > 0.5) dx -= 1;
        else if (dx < -0.5) dx += 1;
        if (dy > 0.5) dy -= 1;
        else if (dy < -0.5) dy += 1;
        const dist = Math.hypot(dx, dy);
        if (dist < d1) {
          d2 = d1;
          d1 = dist;
          bestIdx = i;
          bestDx = dx;
          bestDy = dy;
        } else if (dist < d2) {
          d2 = dist;
        }
      }

      const idx = py * size + px;
      // 晶体切面棱边（d2 - d1 越小越靠近晶面交界棱线！）
      const edgeDist = d2 - d1;
      const facetEdge = Math.max(0, 1 - edgeDist / 0.026);
      const sharpCrease = facetEdge * facetEdge;

      // 每个晶胞自带不同倾斜角的平面高度 + 细微冻霜噪点
      const microFrost =
        Math.sin(u * 94 + v * 62) * 0.5 +
        Math.cos(u * 148 - v * 112) * 0.3 +
        Math.sin(u * 230 + v * 190) * 0.2;
      const h =
        0.52 +
        bestDx * cellSlopeX[bestIdx] * 1.4 +
        bestDy * cellSlopeY[bestIdx] * 1.4 -
        sharpCrease * 0.34 +
        microFrost * 0.035;

      heightField[idx] = h;
      edgeField[idx] = sharpCrease;

      const tint = cellTint[bestIdx];
      // 深邃清澈冰蓝基色（不同切面有真实深浅折射差，绝不均匀平板蓝！）
      const rCol = Math.round(118 + tint * 54 + sharpCrease * 125 + microFrost * 8);
      const gCol = Math.round(182 + tint * 48 + sharpCrease * 72 + microFrost * 8);
      const bCol = Math.round(224 + tint * 28 + sharpCrease * 30 + microFrost * 5);

      const p4 = idx * 4;
      cImg.data[p4] = Math.min(255, Math.max(0, rCol));
      cImg.data[p4 + 1] = Math.min(255, Math.max(0, gCol));
      cImg.data[p4 + 2] = Math.min(255, Math.max(0, bCol));
      cImg.data[p4 + 3] = 255;

      // 切面镜面光滑（roughness 14~40/255），冰棱与霜缝偏粗糙（120~185/255）
      const roughVal = Math.min(
        255,
        Math.max(12, Math.round(18 + tint * 22 + sharpCrease * 145 + Math.abs(microFrost) * 16))
      );
      rImg.data[p4] = roughVal;
      rImg.data[p4 + 1] = roughVal;
      rImg.data[p4 + 2] = roughVal;
      rImg.data[p4 + 3] = 255;

      // 次表面内折射光（仅在冰晶棱线与微裂处微亮，中央清澈通透）
      const em = Math.pow(sharpCrease, 1.6) * 0.85 + tint * 0.08;
      eImg.data[p4] = Math.min(255, Math.round(120 * em));
      eImg.data[p4 + 1] = Math.min(255, Math.round(212 * em));
      eImg.data[p4 + 2] = Math.min(255, Math.round(255 * em));
      eImg.data[p4 + 3] = 255;
    }
  }

  cCtx.putImageData(cImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  eCtx.putImageData(eImg, 0, 0);

  // 叠加内部锐利冰川折射裂纹 + 霜晶微气泡
  const drawCracks = (ctx: CanvasRenderingContext2D, strokeStyle: string, widthScale: number) => {
    ctx.strokeStyle = strokeStyle;
    ctx.lineCap = 'round';
    cracks.forEach((cr) => {
      ctx.lineWidth = cr.w * size * widthScale;
      // 九宫格平铺绘制确保无缝
      for (let ox = -1; ox <= 1; ox++) {
        for (let oy = -1; oy <= 1; oy++) {
          ctx.beginPath();
          ctx.moveTo((cr.x0 + ox) * size, (cr.y0 + oy) * size);
          ctx.lineTo((cr.x1 + ox) * size, (cr.y1 + oy) * size);
          ctx.stroke();
        }
      }
    });
  };
  drawCracks(cCtx, 'rgba(235, 250, 255, 0.72)', 1.0);
  drawCracks(rCtx, 'rgba(195, 195, 195, 0.8)', 1.3);
  drawCracks(eCtx, 'rgba(170, 232, 255, 0.65)', 0.9);

  // 从高度场 + 裂纹直接 Sobel 导出高锐度切线空间法线贴图（让每一面冰晶都有刀削斧劈的真实折射折光！）
  const normCanvas = document.createElement('canvas');
  normCanvas.width = size;
  normCanvas.height = size;
  const nCtx = normCanvas.getContext('2d')!;
  const nImg = nCtx.createImageData(size, size);

  const crackRead = cCtx.getImageData(0, 0, size, size).data;
  const strength = 5.4;

  for (let py = 0; py < size; py++) {
    const ym = (py - 1 + size) % size;
    const yp = (py + 1) % size;
    for (let px = 0; px < size; px++) {
      const xm = (px - 1 + size) % size;
      const xp = (px + 1) % size;

      const sampleH = (x: number, y: number) => {
        const i = y * size + x;
        const crackBoost = (crackRead[i * 4] / 255) * 0.14;
        return heightField[i] + crackBoost;
      };

      const dx = (sampleH(xp, py) - sampleH(xm, py)) * strength;
      const dy = (sampleH(px, yp) - sampleH(px, ym)) * strength;
      const nx = -dx;
      const ny = -dy;
      const nz = 1.0;
      const len = Math.hypot(nx, ny, nz) || 1;

      const p4 = (py * size + px) * 4;
      nImg.data[p4] = Math.round(((nx / len) * 0.5 + 0.5) * 255);
      nImg.data[p4 + 1] = Math.round(((ny / len) * 0.5 + 0.5) * 255);
      nImg.data[p4 + 2] = Math.round(((nz / len) * 0.5 + 0.5) * 255);
      nImg.data[p4 + 3] = 255;
    }
  }
  nCtx.putImageData(nImg, 0, 0);

  const setup = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const t = new THREE.CanvasTexture(canvas);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
    t.anisotropy = 4;
    if (isColor) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };

  return {
    map: setup(colorCanvas, true),
    normalMap: setup(normCanvas, false),
    roughnessMap: setup(roughCanvas, false),
    emissiveMap: setup(emisCanvas, true),
  };
}

/**
 * 程序化绘制双面透光哥特彩绘玻璃玫瑰窗贴图
 */
function createStainedGlassRoseTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size * 0.5;
  const cy = size * 0.5;
  const maxR = size * 0.47;

  ctx.clearRect(0, 0, size, size);
  const bg = ctx.createRadialGradient(cx, cy, 12, cx, cy, maxR);
  bg.addColorStop(0, '#fff7cc');
  bg.addColorStop(0.28, '#ffa25a');
  bg.addColorStop(0.56, '#d9487b');
  bg.addColorStop(0.82, '#3a66cc');
  bg.addColorStop(1, '#1d377a');
  ctx.beginPath();
  ctx.arc(cx, cy, maxR, 0, Math.PI * 2);
  ctx.fillStyle = bg;
  ctx.fill();

  const petalColors = ['#ffd972', '#ff6e9c', '#62d4ff', '#ffad52', '#c37aff', '#7ce8c2'];
  for (let i = 0; i < 12; i++) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((i / 12) * Math.PI * 2);
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.quadraticCurveTo(28, -maxR * 0.56, 0, -maxR * 0.9);
    ctx.quadraticCurveTo(-28, -maxR * 0.56, 0, -34);
    ctx.fillStyle = petalColors[i % petalColors.length];
    ctx.globalAlpha = 0.88;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#332418';
    ctx.stroke();
    ctx.restore();
  }

  [0.98, 0.72, 0.44, 0.2].forEach((rFrac, idx) => {
    ctx.beginPath();
    ctx.arc(cx, cy, maxR * rFrac, 0, Math.PI * 2);
    ctx.lineWidth = idx === 0 ? 10 : 5;
    ctx.strokeStyle = idx % 2 === 0 ? '#f6d27a' : '#2a1d14';
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 檐口垂挂的真实多棱折射水晶冰凌簇（赋予建筑强烈的冰雕晶莹感与轮廓剪影细节！）
 */
const HangingIcicleRow = ({
  width,
  count,
  position,
  prismMat,
}: {
  width: number;
  count: number;
  position: [number, number, number];
  prismMat: THREE.Material;
}) => (
  <group position={position}>
    {Array.from({ length: count }).map((_, i) => {
      const x = count === 1 ? 0 : (i / (count - 1) - 0.5) * width;
      const len = 0.72 + ((i * 7) % 5) * 0.24;
      const rad = 0.08 + ((i * 3) % 3) * 0.032;
      return (
        <mesh
          key={i}
          position={[x, -len * 0.5, 0]}
          rotation={[Math.PI, i * 0.9, 0]}
          material={prismMat}
        >
          <coneGeometry args={[rad, len, 5]} />
        </mesh>
      );
    })}
  </group>
);

/**
 * 垂挂在水晶宫穹顶中央的三层旋转白金水晶大吊灯
 */
const GoldenCrystalChandelier = ({
  position,
  scale = 1,
  prismMat,
}: {
  position: [number, number, number];
  scale?: number;
  prismMat: THREE.Material;
}) => {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (ref.current) {
      ref.current.rotation.y = state.clock.elapsedTime * 0.22;
    }
  });

  return (
    <group position={position} scale={[scale, scale, scale]}>
      <mesh position={[0, 1.8, 0]}>
        <cylinderGeometry args={[0.055, 0.055, 3.6, 6]} />
        <meshStandardMaterial color="#f5e0a8" metalness={0.9} roughness={0.18} />
      </mesh>
      <group ref={ref}>
        {[
          { r: 2.0, y: 0, count: 12 },
          { r: 1.25, y: -1.0, count: 8 },
          { r: 0.65, y: -1.8, count: 5 },
        ].map((ring, rIdx) => (
          <group key={rIdx} position={[0, ring.y, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[ring.r, 0.075, 8, 24]} />
              <meshStandardMaterial
                color="#f8e2a6"
                emissive="#ffbd4f"
                emissiveIntensity={1.2}
                metalness={0.86}
                roughness={0.18}
                toneMapped={false}
              />
            </mesh>
            {Array.from({ length: ring.count }).map((_, i) => {
              const a = (i / ring.count) * Math.PI * 2;
              return (
                <group key={i} position={[Math.cos(a) * ring.r, 0, Math.sin(a) * ring.r]}>
                  <mesh position={[0, 0.22, 0]}>
                    <sphereGeometry args={[0.12, 8, 8]} />
                    <meshStandardMaterial
                      color="#fff6d8"
                      emissive="#ffbe4a"
                      emissiveIntensity={2.8}
                      toneMapped={false}
                    />
                  </mesh>
                  <mesh position={[0, -0.72, 0]} rotation={[Math.PI, 0, 0]} material={prismMat}>
                    <coneGeometry args={[0.095, 1.28, 6]} />
                  </mesh>
                </group>
              );
            })}
          </group>
        ))}
        <mesh position={[0, -2.55, 0]} material={prismMat}>
          <octahedronGeometry args={[0.52, 0]} />
        </mesh>
      </group>
    </group>
  );
};

/**
 * 高质感刀削棱面冰晶尖塔（真物理切面冰晶 + 8 道外凸水晶棱肋 + 垂挂冰凌 + 白金花冠环 + 钻石切面星冠）
 */
const GildedCrystalSpire = ({
  position,
  radius,
  bodyHeight,
  spireHeight,
  iceMat,
  prismMat,
  goldMat,
  glowWarmMat,
}: {
  position: [number, number, number];
  radius: number;
  bodyHeight: number;
  spireHeight: number;
  iceMat: THREE.Material;
  prismMat: THREE.Material;
  goldMat: THREE.Material;
  glowWarmMat: THREE.Material;
}) => (
  <group position={position}>
    {/* 塔基香槟白金压条 + 冰晶底座簇 */}
    <mesh position={[0, 0.22, 0]} material={goldMat}>
      <cylinderGeometry args={[radius * 1.04, radius * 1.12, 0.44, 8]} />
    </mesh>
    {/* 八棱雕刻冰晶主塔身 */}
    <mesh position={[0, 0.44 + bodyHeight * 0.5, 0]} material={iceMat}>
      <cylinderGeometry args={[radius * 0.9, radius * 1.0, bodyHeight, 8]} />
    </mesh>
    {/* 4 道外凸切面水晶扶壁棱肋（打破单调圆柱，增加锐利高光折面！） */}
    {[0, 1, 2, 3].map((i) => {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      return (
        <mesh
          key={`fin-${i}`}
          position={[Math.cos(a) * radius * 0.98, 0.44 + bodyHeight * 0.5, Math.sin(a) * radius * 0.98]}
          rotation={[0, -a, 0]}
          material={prismMat}
        >
          <boxGeometry args={[0.24, bodyHeight * 0.96, 0.24]} />
        </mesh>
      );
    })}
    {/* 塔身中段暖金透光狭长哥特冰窗 */}
    {[0, 1, 2, 3].map((i) => {
      const a = (i / 4) * Math.PI * 2;
      return (
        <mesh
          key={i}
          position={[Math.cos(a) * (radius * 0.96), 0.44 + bodyHeight * 0.56, Math.sin(a) * (radius * 0.96)]}
          rotation={[0, -a + Math.PI / 2, 0]}
          material={glowWarmMat}
        >
          <planeGeometry args={[radius * 0.42, bodyHeight * 0.34]} />
        </mesh>
      );
    })}
    {/* 塔檐白金雕花冠环 + 一圈悬垂水晶小尖柱 */}
    <mesh position={[0, 0.44 + bodyHeight, 0]} rotation={[Math.PI / 2, 0, 0]} material={goldMat}>
      <torusGeometry args={[radius * 1.0, 0.14, 10, 16]} />
    </mesh>
    {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
      const a = (i / 8) * Math.PI * 2;
      return (
        <mesh
          key={`ic-${i}`}
          position={[Math.cos(a) * radius * 1.02, 0.44 + bodyHeight - 0.36, Math.sin(a) * radius * 1.02]}
          rotation={[Math.PI, a, 0]}
          material={prismMat}
        >
          <coneGeometry args={[0.1, 0.72, 5]} />
        </mesh>
      );
    })}
    {/* 刀削棱面透亮棱锥冰晶尖顶 */}
    <mesh position={[0, 0.44 + bodyHeight + spireHeight * 0.5, 0]} material={prismMat}>
      <coneGeometry args={[radius * 0.98, spireHeight, 8]} />
    </mesh>
    {/* 塔尖细长白金尖针与钻石星冠 */}
    <mesh position={[0, 0.44 + bodyHeight + spireHeight + 0.95, 0]} material={goldMat}>
      <coneGeometry args={[0.12, 1.95, 6]} />
    </mesh>
    <mesh position={[0, 0.44 + bodyHeight + spireHeight + 2.0, 0]} material={glowWarmMat}>
      <octahedronGeometry args={[0.42, 0]} />
    </mesh>
  </group>
);

const PalaceFestiveWreath = ({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) => (
  <group position={position} scale={[scale, scale, scale]}>
    <mesh>
      <torusGeometry args={[0.72, 0.2, 10, 20]} />
      <meshStandardMaterial color="#185432" roughness={0.86} />
    </mesh>
    <mesh position={[-0.28, 0.62, 0.16]} rotation={[0, 0, 0.35]}>
      <boxGeometry args={[0.42, 0.24, 0.12]} />
      <meshStandardMaterial color="#c91d2b" roughness={0.48} />
    </mesh>
    <mesh position={[0.28, 0.62, 0.16]} rotation={[0, 0, -0.35]}>
      <boxGeometry args={[0.42, 0.24, 0.12]} />
      <meshStandardMaterial color="#c91d2b" roughness={0.48} />
    </mesh>
    <mesh position={[0, 0.62, 0.18]}>
      <sphereGeometry args={[0.15, 8, 8]} />
      <meshStandardMaterial color="#f5c654" emissive="#ffb738" emissiveIntensity={1.6} toneMapped={false} />
    </mesh>
  </group>
);

/**
 * 水晶宫可走入 360° 极光冰晶舞厅精装内部（抛光冰川冰镜地板 + 切面晶柱 + 雕刻冰晶王座 + 彩绘玫瑰花窗 + 冰晶圣诞树）
 */
const CrystalPalaceBallroomInterior = ({
  iceMat,
  prismMat,
  floorIceMat,
  goldMat,
  glowWarmMat,
  roseTex,
}: {
  iceMat: THREE.Material;
  prismMat: THREE.Material;
  floorIceMat: THREE.Material;
  goldMat: THREE.Material;
  glowWarmMat: THREE.Material;
  roseTex: THREE.CanvasTexture;
}) => {
  const diamondMotesRef = useRef<THREE.Group>(null);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (diamondMotesRef.current) {
      diamondMotesRef.current.rotation.y = t * 0.15;
      diamondMotesRef.current.position.y = 5.2 + Math.sin(t * 0.8) * 0.35;
    }
  });

  return (
    <group>
      {/* 1. 高光泽折射冰川冰镜舞池地板 + 鎏金星环 + 红丝绒金边皇家红毯 */}
      <mesh position={[0, 0.04, 0]} material={floorIceMat} receiveShadow>
        <boxGeometry args={[11.2, 0.08, 10.6]} />
      </mesh>
      <mesh position={[0, 0.09, 0.6]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.2, 2.55, 36]} />
        <meshStandardMaterial color="#f5df9c" emissive="#ffb842" emissiveIntensity={0.85} metalness={0.88} roughness={0.18} />
      </mesh>
      <mesh position={[0, 0.095, 0.8]}>
        <boxGeometry args={[2.85, 0.03, 8.8]} />
        <meshStandardMaterial color="#9e1c2c" roughness={0.88} />
      </mesh>
      {[-1.46, 1.46].map((gx, i) => (
        <mesh key={i} position={[gx, 0.105, 0.8]}>
          <boxGeometry args={[0.1, 0.035, 8.8]} />
          <meshStandardMaterial color="#f2d884" metalness={0.88} roughness={0.18} />
        </mesh>
      ))}

      {/* 2. 8 根室内雕刻八棱冰晶廊柱 + 香槟金柱头 + 晶钻壁灯 */}
      {[-4.4, 4.4].map((cx) =>
        [-3.4, -1.1, 1.2, 3.5].map((cz) => (
          <group key={`${cx}-${cz}`} position={[cx, 0.08, cz]}>
            <mesh position={[0, 0.25, 0]} material={goldMat}>
              <cylinderGeometry args={[0.44, 0.5, 0.5, 8]} />
            </mesh>
            <mesh position={[0, 5.8, 0]} material={prismMat}>
              <cylinderGeometry args={[0.35, 0.39, 10.6, 8]} />
            </mesh>
            <mesh position={[0, 11.2, 0]} material={goldMat}>
              <cylinderGeometry args={[0.52, 0.36, 0.55, 8]} />
            </mesh>
            <mesh position={[cx < 0 ? 0.46 : -0.46, 4.4, 0]} material={glowWarmMat}>
              <octahedronGeometry args={[0.24, 0]} />
            </mesh>
          </group>
        ))
      )}

      {/* 3. 左右拱形透光彩绘玻璃长窗 */}
      {[-5.32, 5.32].map((wx, side) =>
        [-2.2, 0.2, 2.6].map((wz, wi) => (
          <mesh
            key={`${side}-${wi}`}
            position={[wx, 5.8, wz]}
            rotation={[0, side === 0 ? Math.PI / 2 : -Math.PI / 2, 0]}
          >
            <planeGeometry args={[1.65, 6.4]} />
            <meshStandardMaterial
              map={roseTex}
              emissiveMap={roseTex}
              emissive="#ffe0a6"
              emissiveIntensity={1.25}
              side={THREE.DoubleSide}
              toneMapped={false}
            />
          </mesh>
        ))
      )}

      {/* 4. 大厅尽头：三阶冰晶高台 + 刀削切面水晶王座 + 双侧火盆 */}
      <group position={[0, 0.08, -3.7]}>
        {[0, 1, 2].map((st) => (
          <mesh key={st} position={[0, st * 0.26 + 0.13, st * -0.42]} material={iceMat}>
            <boxGeometry args={[5.4 - st * 0.65, 0.26, 2.4 - st * 0.35]} />
          </mesh>
        ))}
        <group position={[0, 0.82, -0.75]}>
          <mesh position={[0, 0.42, 0]} material={prismMat}>
            <boxGeometry args={[1.6, 0.82, 1.1]} />
          </mesh>
          <mesh position={[0, 0.88, 0.06]}>
            <boxGeometry args={[1.38, 0.16, 0.94]} />
            <meshStandardMaterial color="#a61c2c" roughness={0.85} />
          </mesh>
          <mesh position={[0, 2.35, -0.42]} material={prismMat}>
            <boxGeometry args={[1.75, 2.95, 0.22]} />
          </mesh>
          {[-0.65, 0, 0.65].map((rx, ri) => (
            <mesh
              key={ri}
              position={[rx, 4.15 - Math.abs(rx) * 0.4, -0.42]}
              rotation={[0, 0, -rx * 0.28]}
              material={prismMat}
            >
              <coneGeometry args={[0.2, 1.05, 6]} />
            </mesh>
          ))}
          {[-0.86, 0.86].map((ax, ai) => (
            <mesh key={ai} position={[ax, 1.1, 0]} material={goldMat}>
              <boxGeometry args={[0.18, 0.42, 1.08]} />
            </mesh>
          ))}
        </group>
        {[-2.2, 2.2].map((bx, bi) => (
          <group key={bi} position={[bx, 0.6, 0.4]}>
            <mesh position={[0, 0.48, 0]} material={goldMat}>
              <cylinderGeometry args={[0.38, 0.22, 0.96, 10]} />
            </mesh>
            <mesh position={[0, 1.12, 0]} material={glowWarmMat}>
              <dodecahedronGeometry args={[0.34, 0]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* 后墙巨幅双面透光彩绘玻璃玫瑰花窗 */}
      <group position={[0, 7.6, -4.9]}>
        <mesh>
          <circleGeometry args={[2.55, 36]} />
          <meshStandardMaterial
            map={roseTex}
            emissiveMap={roseTex}
            emissive="#ffe2a8"
            emissiveIntensity={1.65}
            transparent
            side={THREE.DoubleSide}
            toneMapped={false}
          />
        </mesh>
        <mesh material={goldMat}>
          <torusGeometry args={[2.62, 0.18, 10, 36]} />
        </mesh>
      </group>

      {/* 5. 两侧冰晶阶梯 + 室内刀削棱面水晶圣诞树 */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 3.85, 0.08, -1.6]}>
          {[0, 1, 2, 3, 4, 5].map((st) => (
            <mesh key={st} position={[0, st * 0.34 + 0.17, -st * 0.48]} material={iceMat}>
              <boxGeometry args={[1.35, 0.34, 0.5]} />
            </mesh>
          ))}
        </group>
      ))}
      <group position={[3.15, 0.12, 2.3]}>
        <mesh position={[0, 0.32, 0]} material={goldMat}>
          <cylinderGeometry args={[0.35, 0.42, 0.64, 10]} />
        </mesh>
        {[
          { y: 1.25, r: 1.15, h: 1.55 },
          { y: 2.35, r: 0.86, h: 1.35 },
          { y: 3.3, r: 0.56, h: 1.1 },
        ].map((tier, ti) => (
          <mesh key={ti} position={[0, tier.y, 0]} material={prismMat}>
            <coneGeometry args={[tier.r, tier.h, 8]} />
          </mesh>
        ))}
        <mesh position={[0, 4.05, 0]} material={glowWarmMat}>
          <octahedronGeometry args={[0.28, 0]} />
        </mesh>
      </group>

      {/* 6. 舞厅半空漂浮的晶莹切面冰钻微粒 */}
      <group ref={diamondMotesRef} position={[0, 5.2, 0]}>
        {Array.from({ length: 16 }).map((_, mi) => {
          const a = (mi / 16) * Math.PI * 2;
          const r = 2.2 + (mi % 3) * 0.85;
          const y = ((mi % 4) - 1.5) * 1.15;
          return (
            <mesh key={mi} position={[Math.cos(a) * r, y, Math.sin(a) * r]} material={prismMat}>
              <octahedronGeometry args={[0.16, 0]} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
};

export const CRYSTAL_PALACE_POS: [number, number, number] = [-32, 0, -68];
export const CRYSTAL_PALACE_ROT_Y = 0.34;

/**
 * 真实光学雕刻水晶质感「极光暖金冰晶宫」（物理清漆 Clearcoat + IOR 1.31 真冰折射 + 虹彩薄膜干涉 Iridescence
 * + 512px Voronoi 晶面/冰裂法线与粗糙度贴图 + 垂挂折射冰凌 + 外凸晶体棱柱 + 零穿模可走入 360° 冰晶舞厅！）
 */
export const IceCrystalPalace = ({
  position = CRYSTAL_PALACE_POS,
  rotationY = CRYSTAL_PALACE_ROT_Y,
  isInside = false,
  onEnterPalace,
}: {
  position?: [number, number, number];
  rotationY?: number;
  isInside?: boolean;
  onEnterPalace?: () => void;
}) => {
  const icePBR = useMemo(() => createCarvedIceCrystalPBR(2, 2), []);
  const floorIcePBR = useMemo(() => createCarvedIceCrystalPBR(3, 3), []);
  const roseTex = useMemo(() => createStainedGlassRoseTexture(), []);

  // 1. 雕刻冰川主体材质：真实物理 Clearcoat + 虹彩薄膜干涉 + Voronoi 晶面凹凸法线 + 抛光/霜纹粗糙度贴图！
  const iceMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        map: icePBR.map,
        normalMap: icePBR.normalMap,
        normalScale: new THREE.Vector2(1.85, 1.85),
        roughnessMap: icePBR.roughnessMap,
        emissiveMap: icePBR.emissiveMap,
        emissive: new THREE.Color('#6ec8ff'),
        emissiveIntensity: 0.42,
        color: new THREE.Color('#b8e4ff'),
        roughness: 0.78,
        metalness: 0.14,
        ior: 1.31, // 真实冰晶折射率
        reflectivity: 0.98,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        iridescence: 0.72,
        iridescenceIOR: 1.36,
        iridescenceThicknessRange: [180, 460],
        specularIntensity: 1.0,
        specularColor: new THREE.Color('#ffffff'),
        envMapIntensity: 2.55,
        transparent: true,
        opacity: 0.8,
        side: THREE.DoubleSide,
      }),
    [icePBR]
  );

  // 2. 刀削高透钻切棱面水晶材质（flatShading 让每一面晶体棱角直接反射锐利镜面高光与彩虹虹彩！）
  const prismIceMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        map: icePBR.map,
        normalMap: icePBR.normalMap,
        normalScale: new THREE.Vector2(1.25, 1.25),
        emissiveMap: icePBR.emissiveMap,
        emissive: new THREE.Color('#78d4ff'),
        emissiveIntensity: 0.24,
        color: new THREE.Color('#cceeff'),
        roughness: 0.08,
        metalness: 0.16,
        ior: 1.33,
        reflectivity: 0.96,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        iridescence: 0.85,
        iridescenceIOR: 1.38,
        iridescenceThicknessRange: [200, 500],
        specularIntensity: 0.95,
        specularColor: new THREE.Color('#ffffff'),
        envMapIntensity: 2.25,
        flatShading: true,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
      }),
    [icePBR]
  );

  // 3. 舞厅镜面冰裂大理石地板材质
  const floorIceMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        map: floorIcePBR.map,
        normalMap: floorIcePBR.normalMap,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughnessMap: floorIcePBR.roughnessMap,
        color: new THREE.Color('#a4d4f8'),
        roughness: 0.35,
        metalness: 0.25,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        iridescence: 0.45,
        envMapIntensity: 2.4,
      }),
    [floorIcePBR]
  );

  // 4. 高级香槟白金金属镶边（清冷贵气，衬托冰晶通透感）
  const goldMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#f6e4ba',
        emissive: '#946e2a',
        emissiveIntensity: 0.25,
        metalness: 0.92,
        roughness: 0.16,
        clearcoat: 0.7,
        clearcoatRoughness: 0.08,
        envMapIntensity: 2.2,
      }),
    []
  );

  const glowWarmMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#fff5d8',
        emissive: '#ffbd4a',
        emissiveIntensity: 2.2,
        roughness: 0.18,
        toneMapped: false,
      }),
    []
  );

  // 严格平顶无交叉哥特拱门几何体
  const mainArchGeo = useMemo(() => buildFlatTopGothicArchGeometry(12.4, 15.4, 7.6, 11.4, 1.15), []);
  const sideArchGeo = useMemo(() => buildFlatTopGothicArchGeometry(5.6, 11.2, 3.4, 7.8, 1.05), []);

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={(e) => {
        if (!onEnterPalace || isInside) return;
        e.stopPropagation();
        onEnterPalace();
      }}
      onPointerOver={() => {
        if (onEnterPalace && !isInside) document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* 1. 双层雕刻冰川基台（32.4m × 16.4m）+ 白金镶边 + 基座四角天然水晶簇！ */}
      <mesh position={[0, 0.5, 0]} material={iceMat} receiveShadow>
        <boxGeometry args={[32.4, 1.0, 16.4]} />
      </mesh>
      <mesh position={[0, 1.04, 0]} material={goldMat}>
        <boxGeometry args={[32.6, 0.12, 16.6]} />
      </mesh>
      <mesh position={[0, 1.44, -0.2]} material={iceMat} receiveShadow>
        <boxGeometry args={[26.2, 0.72, 13.0]} />
      </mesh>
      {/* 基座外缘 4 组天然斜生刀削冰晶簇 */}
      {[
        [-14.8, 1.05, 6.8],
        [14.8, 1.05, 6.8],
        [-14.8, 1.05, -6.8],
        [14.8, 1.05, -6.8],
      ].map(([cx, cy, cz], idx) => (
        <group key={idx} position={[cx, cy, cz]}>
          <mesh position={[0, 1.3, 0]} rotation={[0.14, idx * 0.7, -0.16]} material={prismIceMat}>
            <coneGeometry args={[0.72, 2.8, 6]} />
          </mesh>
          <mesh position={[0.52, 0.85, 0.35]} rotation={[-0.22, idx, 0.28]} material={prismIceMat}>
            <coneGeometry args={[0.48, 1.9, 6]} />
          </mesh>
          <mesh position={[-0.48, 0.75, -0.25]} rotation={[0.25, idx, -0.26]} material={prismIceMat}>
            <coneGeometry args={[0.42, 1.65, 6]} />
          </mesh>
        </group>
      ))}

      {/* 面向冰湖的冰晶仪仗台阶 */}
      {[0, 1, 2, 3].map((step) => (
        <mesh
          key={step}
          position={[0, 0.2 + step * 0.35, 11.2 - step * 0.88]}
          material={iceMat}
          receiveShadow
        >
          <boxGeometry args={[9.8 - step * 0.65, 0.35, 0.88]} />
        </mesh>
      ))}
      {[-4.6, 4.6].map((rx, i) => (
        <group key={i} position={[rx, 1.15, 9.8]}>
          <mesh position={[0, 0.55, 0]} material={goldMat}>
            <cylinderGeometry args={[0.14, 0.18, 1.5, 8]} />
          </mesh>
          <mesh position={[0, 1.45, 0]} material={glowWarmMat}>
            <octahedronGeometry args={[0.3, 0]} />
          </mesh>
        </group>
      ))}

      {/* 2. 中央雕刻冰晶主殿（零穿模中空可步入 + 檐口垂挂水晶冰凌 + 4 根外凸水晶棱柱！） */}
      <group position={[0, 1.8, 0]}>
        <mesh geometry={mainArchGeo} position={[0, 0, 5.4]} material={iceMat} />
        <mesh geometry={mainArchGeo} position={[0, 0, -5.4]} material={iceMat} />
        <mesh position={[-5.72, 7.7, 0]} material={iceMat}>
          <boxGeometry args={[0.96, 15.4, 9.6]} />
        </mesh>
        <mesh position={[5.72, 7.7, 0]} material={iceMat}>
          <boxGeometry args={[0.96, 15.4, 9.6]} />
        </mesh>
        {/* 主殿四角外凸切面水晶扶壁棱柱 */}
        {[-6.15, 6.15].map((fx) =>
          [-5.85, 5.85].map((fz) => (
            <mesh key={`${fx}-${fz}`} position={[fx, 7.8, fz]} material={prismIceMat}>
              <cylinderGeometry args={[0.42, 0.56, 15.6, 6]} />
            </mesh>
          ))
        )}
        {/* 主殿正面高光焦点：哥特彩绘玫瑰窗 + 白金框 */}
        <group position={[0, 13.4, 6.18]}>
          <mesh>
            <circleGeometry args={[1.65, 32]} />
            <meshStandardMaterial
              map={roseTex}
              emissiveMap={roseTex}
              emissive="#ffdfa0"
              emissiveIntensity={1.55}
              transparent
              toneMapped={false}
            />
          </mesh>
          <mesh material={goldMat}>
            <torusGeometry args={[1.7, 0.14, 10, 32]} />
          </mesh>
        </group>

        {/* 主殿顶平檐白金女儿墙 + 檐下整排垂挂折射冰凌 + 刀削主尖塔 */}
        <mesh position={[0, 15.62, 0]} material={goldMat}>
          <boxGeometry args={[12.8, 0.44, 12.2]} />
        </mesh>
        <HangingIcicleRow width={11.8} count={15} position={[0, 15.4, 6.08]} prismMat={prismIceMat} />
        <HangingIcicleRow width={11.8} count={15} position={[0, 15.4, -6.08]} prismMat={prismIceMat} />
        {[-5.4, -3.6, -1.8, 0, 1.8, 3.6, 5.4].map((mx, mi) => (
          <mesh key={mi} position={[mx, 16.2, 5.85]} material={prismIceMat}>
            <coneGeometry args={[0.38, 0.92, 6]} />
          </mesh>
        ))}
        <GildedCrystalSpire
          position={[0, 15.84, 0]}
          radius={2.75}
          bodyHeight={6.6}
          spireHeight={11.0}
          iceMat={iceMat}
          prismMat={prismIceMat}
          goldMat={goldMat}
          glowWarmMat={glowWarmMat}
        />

        {/* 可走入 360° 极光冰晶舞厅内部 */}
        <CrystalPalaceBallroomInterior
          iceMat={iceMat}
          prismMat={prismIceMat}
          floorIceMat={floorIceMat}
          goldMat={goldMat}
          glowWarmMat={glowWarmMat}
          roseTex={roseTex}
        />

        <GoldenCrystalChandelier position={[0, 13.4, 0.4]} scale={1.12} prismMat={prismIceMat} />
        <PalaceFestiveWreath position={[-4.8, 10.6, 6.12]} scale={0.95} />
        <PalaceFestiveWreath position={[4.8, 10.6, 6.12]} scale={0.95} />
      </group>

      {/* 3. 左右对称雕刻水晶侧翼拱廊（平檐零穿模 + 垂挂折射冰凌） */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 9.0, 1.8, 0]}>
          <mesh geometry={sideArchGeo} position={[0, 0, 3.2]} material={iceMat} />
          <mesh geometry={sideArchGeo} position={[0, 0, -3.2]} material={iceMat} />
          <mesh position={[0, 4.4, -2.35]}>
            <planeGeometry args={[3.4, 7.6]} />
            <meshStandardMaterial
              color="#ffe4ad"
              emissive="#ffa93d"
              emissiveIntensity={1.0}
              roughness={0.35}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh position={[0, 11.4, 0]} material={goldMat}>
            <boxGeometry args={[5.8, 0.36, 7.6]} />
          </mesh>
          <HangingIcicleRow width={5.2} count={8} position={[0, 11.2, 3.75]} prismMat={prismIceMat} />
          <GildedCrystalSpire
            position={[0, 11.58, 0]}
            radius={1.6}
            bodyHeight={5.4}
            spireHeight={7.8}
            iceMat={iceMat}
            prismMat={prismIceMat}
            goldMat={goldMat}
            glowWarmMat={glowWarmMat}
          />
          <GoldenCrystalChandelier position={[0, 8.2, 0.2]} scale={0.62} prismMat={prismIceMat} />
          <PalaceFestiveWreath position={[0, 9.6, 3.85]} scale={0.72} />
        </group>
      ))}

      {/* 4. 最外侧独立刀削冰晶角楼塔（x = ±14.4，与侧翼净距 0.86m 零穿插！） */}
      {[-1, 1].map((side) => (
        <GildedCrystalSpire
          key={side}
          position={[side * 14.4, 1.05, 0.4]}
          radius={1.55}
          bodyHeight={10.2}
          spireHeight={8.5}
          iceMat={iceMat}
          prismMat={prismIceMat}
          goldMat={goldMat}
          glowWarmMat={glowWarmMat}
        />
      ))}

      {/* 5. 檐口暖金节日串灯 */}
      {[-11.2, -9.6, -8.0, -5.2, -3.4, -1.7, 0, 1.7, 3.4, 5.2, 8.0, 9.6, 11.2].map((lx, idx) => (
        <mesh
          key={idx}
          position={[lx, Math.abs(lx) < 6 ? 17.15 : 13.0, Math.abs(lx) < 6 ? 6.15 : 3.92]}
          material={glowWarmMat}
        >
          <sphereGeometry args={[0.16, 6, 6]} />
        </mesh>
      ))}

      {/* 6. 冰雕精简双点打光（冷银月光侧光勾勒冰晶切面 + 舞厅暖金内透光，进入舞厅时再按需补一盏柔光） */}
      <pointLight position={[0, 9.5, 3.8]} color="#ffbe68" intensity={isInside ? 96 : 115} distance={48} decay={1.55} />
      <pointLight position={[-10, 20.0, 14.0]} color="#b8eaff" intensity={155} distance={66} decay={1.45} />
      {isInside && (
        <pointLight position={[0, 7.2, -1.8]} color="#ffd594" intensity={46} distance={26} decay={1.6} />
      )}
    </group>
  );
};
