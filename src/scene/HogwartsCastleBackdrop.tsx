import { useMemo, useRef, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createMasonryStonePBR, createSoftSmokeTexture } from './pbrTextures';

export const CASTLE_WORLD_POS: [number, number, number] = [0, 15.8, -132];

/**
 * 确定性 2D 值噪声与 Ridged Multifractal 山脊分形函数（借鉴 GitHub CK42BB/procedural-landscapes-threejs 思路）
 */
function hash2(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function noise2(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function ridgedFbm(x: number, y: number): number {
  let sum = 0;
  let amp = 0.56;
  let freq = 1.0;
  let weight = 1.0;
  for (let o = 0; o < 4; o++) {
    let n = 1.0 - Math.abs(noise2(x * freq, y * freq) * 2.0 - 1.0);
    n = n * n * weight;
    weight = Math.min(1.0, Math.max(0.25, n * 1.4));
    sum += n * amp;
    freq *= 2.08;
    amp *= 0.48;
  }
  return sum;
}

/**
 * 构建 360° 阿尔卑斯山脊分形雪山环（Ridged Multifractal 立体峭壁山脊 + 柔和山谷过渡，细节丰富零锯齿穿模！）
 */
function buildAlpineValleyRingGeometry(): THREE.BufferGeometry {
  const segAng = 180;
  const segRad = 36;
  const innerR = 86;
  const outerR = 236;

  const positions: number[] = [];
  const indices: number[] = [];

  for (let ir = 0; ir <= segRad; ir++) {
    const rt = ir / segRad;
    const r = THREE.MathUtils.lerp(innerR, outerR, rt);
    const ridgeProfile = Math.sin(rt * Math.PI * 0.9);
    const smoothLift = ridgeProfile * ridgeProfile;

    for (let ia = 0; ia <= segAng; ia++) {
      const a = (ia / segAng) * Math.PI * 2;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r - 18;

      // 北侧（城堡背后）山脉雄伟耸立，东西南环抱柔和起伏
      const northBoost = 0.62 + 0.64 * Math.max(0, -Math.sin(a));
      const ridge = ridgedFbm(x * 0.017 + 3.1, z * 0.017 - 1.7);
      const broadPeak = 0.5 + 0.5 * Math.sin(a * 6.0 + 0.5) * 0.5 + 0.5 * Math.cos(a * 11.0 - rt * 2.4) * 0.5;
      const peakH = (15 + ridge * 38 + broadPeak * 14) * northBoost;

      const y = rt < 0.05 ? -0.35 : smoothLift * peakH - 0.35 * (1 - rt);
      positions.push(x, y, z);
    }
  }

  const stride = segAng + 1;
  for (let ir = 0; ir < segRad; ir++) {
    for (let ia = 0; ia < segAng; ia++) {
      const a = ir * stride + ia;
      const b = a + 1;
      const c = (ir + 1) * stride + ia;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * 构建城堡下方带立体花岗岩坡脊与平顶台地的覆雪城堡山丘
 */
function buildCastleSnowHillGeometry(): THREE.BufferGeometry {
  const segAng = 84;
  const segRad = 26;
  const maxR = 56;
  const plateauH = 16.2;

  const positions: number[] = [];
  const indices: number[] = [];

  for (let ir = 0; ir <= segRad; ir++) {
    const rt = ir / segRad;
    const r = rt * maxR;
    const slopeT = THREE.MathUtils.smoothstep(rt, 0.42, 1.0);
    const baseH = plateauH * (1 - slopeT * slopeT * (3 - 2 * slopeT));

    for (let ia = 0; ia <= segAng; ia++) {
      const a = (ia / segAng) * Math.PI * 2;
      const x = Math.cos(a) * r * 1.2;
      const z = Math.sin(a) * r * 0.84;
      const crag = (ridgedFbm(x * 0.065 + 2.0, z * 0.065) - 0.45) * 3.2 * Math.sin(slopeT * Math.PI);
      const y = Math.max(-0.4, baseH + crag - slopeT * 0.4);
      positions.push(x, y, z);
    }
  }

  const stride = segAng + 1;
  for (let ir = 0; ir < segRad; ir++) {
    for (let ia = 0; ia < segAng; ia++) {
      const a = ir * stride + ia;
      const b = a + 1;
      const c = (ir + 1) * stride + ia;
      const d = c + 1;
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * 城堡山麓与阿尔卑斯山腰 InstancedMesh 覆雪松林带（赋予雪山真实海拔层次与森林线细节！）
 */
const MountainSlopePines = () => {
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const foliageRef = useRef<THREE.InstancedMesh>(null);
  const snowCapRef = useRef<THREE.InstancedMesh>(null);

  const trees = useMemo(() => {
    const list: { x: number; y: number; z: number; s: number }[] = [];
    let seed = 88912;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    // 1. 城堡雪丘左右与前坡覆雪冷杉（避开正中高架桥 x∈[-8,8] 和西侧缆车道 x∈[-16,-8]）
    for (let i = 0; i < 95; i++) {
      const a = (i / 95) * Math.PI * 2 + (rand() - 0.5) * 0.08;
      const rt = 0.54 + rand() * 0.4;
      const r = rt * 54;
      const x = Math.cos(a) * r * 1.18;
      const z = Math.sin(a) * r * 0.82 - 132;
      if (z > -126 && x > -16 && x < 9) continue;
      const slopeT = THREE.MathUtils.smoothstep(rt, 0.42, 1.0);
      const y = Math.max(0.2, 15.8 * (1 - slopeT * slopeT * (3 - 2 * slopeT)));
      list.push({ x, y, z, s: 1.0 + rand() * 0.9 });
    }
    // 2. 远山环麓森林线松树
    for (let j = 0; j < 140; j++) {
      const a = (j / 140) * Math.PI * 2;
      const r = 96 + rand() * 24;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r - 18;
      const rt = (r - 86) / 150;
      const y = Math.max(0.5, rt * 18);
      list.push({ x, y, z, s: 1.5 + rand() * 1.3 });
    }
    return list;
  }, []);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    trees.forEach((t, i) => {
      dummy.position.set(t.x, t.y + 0.9 * t.s, t.z);
      dummy.scale.set(t.s, t.s, t.s);
      dummy.updateMatrix();
      trunkRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, t.y + 3.2 * t.s, t.z);
      dummy.updateMatrix();
      foliageRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, t.y + 4.15 * t.s, t.z);
      dummy.scale.set(t.s * 0.72, t.s * 0.65, t.s * 0.72);
      dummy.updateMatrix();
      snowCapRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (trunkRef.current) trunkRef.current.instanceMatrix.needsUpdate = true;
    if (foliageRef.current) foliageRef.current.instanceMatrix.needsUpdate = true;
    if (snowCapRef.current) snowCapRef.current.instanceMatrix.needsUpdate = true;
  }, [trees]);

  return (
    <group>
      <instancedMesh ref={trunkRef} args={[undefined, undefined, trees.length]}>
        <cylinderGeometry args={[0.16, 0.24, 1.8, 5]} />
        <meshStandardMaterial color="#3c2618" roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={foliageRef} args={[undefined, undefined, trees.length]}>
        <coneGeometry args={[1.45, 4.4, 7]} />
        <meshStandardMaterial color="#15352d" roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={snowCapRef} args={[undefined, undefined, trees.length]}>
        <coneGeometry args={[1.4, 3.2, 7]} />
        <meshStandardMaterial color="#cfe0f6" roughness={0.86} />
      </instancedMesh>
    </group>
  );
};

/**
 * 程序化绘制城堡大礼堂彩绘玻璃玫瑰窗贴图
 */
function createCastleRoseTex(): THREE.CanvasTexture {
  const s = 512;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  const cx = s / 2;
  const cy = s / 2;
  const r = s * 0.46;
  const bg = ctx.createRadialGradient(cx, cy, 8, cx, cy, r);
  bg.addColorStop(0, '#fff7cc');
  bg.addColorStop(0.35, '#ffb248');
  bg.addColorStop(0.68, '#b82442');
  bg.addColorStop(1, '#1c3272');
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = bg;
  ctx.fill();

  const cols = ['#ffd866', '#ff6488', '#52c8ff', '#ff9848', '#b97aff', '#58e2a6'];
  for (let i = 0; i < 16; i++) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((i / 16) * Math.PI * 2);
    ctx.beginPath();
    ctx.moveTo(0, -28);
    ctx.quadraticCurveTo(22, -r * 0.56, 0, -r * 0.92);
    ctx.quadraticCurveTo(-22, -r * 0.56, 0, -28);
    ctx.fillStyle = cols[i % cols.length];
    ctx.globalAlpha = 0.86;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#201812';
    ctx.stroke();
    ctx.restore();
  }
  [0.97, 0.72, 0.42].forEach((f, idx) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r * f, 0, Math.PI * 2);
    ctx.lineWidth = idx === 0 ? 10 : 5;
    ctx.strokeStyle = '#f2cc6e';
    ctx.stroke();
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 精致石砌哥特童话尖塔（粗石 PBR + 悬挑小角塔/锯齿垛口 + 飘扬红金城堡旗帜 + 石框暖窗 + 深宝蓝覆雪尖顶）
 */
const FairyTaleSpire = ({
  position,
  radius,
  bodyHeight,
  roofHeight,
  wallMat,
  roofMat,
  snowMat,
  goldMat,
  windowMat,
  withBanner = false,
}: {
  position: [number, number, number];
  radius: number;
  bodyHeight: number;
  roofHeight: number;
  wallMat: THREE.MeshStandardMaterial;
  roofMat: THREE.MeshStandardMaterial;
  snowMat: THREE.MeshStandardMaterial;
  goldMat: THREE.MeshStandardMaterial;
  windowMat: THREE.MeshStandardMaterial;
  withBanner?: boolean;
}) => (
  <group position={position}>
    <mesh position={[0, 0.35, 0]} material={goldMat}>
      <cylinderGeometry args={[radius * 1.06, radius * 1.14, 0.7, 20]} />
    </mesh>
    <mesh position={[0, 0.7 + bodyHeight * 0.5, 0]} material={wallMat} castShadow>
      <cylinderGeometry args={[radius * 0.94, radius * 1.04, bodyHeight, 20]} />
    </mesh>
    <mesh position={[0, 0.7 + bodyHeight * 0.55, 0]} rotation={[Math.PI / 2, 0, 0]} material={goldMat}>
      <torusGeometry args={[radius * 0.99, 0.14, 8, 24]} />
    </mesh>
    {/* 挑台与 8 块石砌垛口（Machicolations & Crenellations） */}
    <mesh position={[0, 0.7 + bodyHeight, 0]} material={wallMat}>
      <cylinderGeometry args={[radius * 1.18, radius * 0.96, 1.15, 20]} />
    </mesh>
    {Array.from({ length: 8 }).map((_, i) => {
      const a = (i / 8) * Math.PI * 2;
      return (
        <group key={i} position={[Math.cos(a) * radius * 1.16, 0.7 + bodyHeight + 0.45, Math.sin(a) * radius * 1.16]}>
          <mesh rotation={[0, -a, 0]} material={wallMat}>
            <boxGeometry args={[0.35, 0.72, radius * 0.36]} />
          </mesh>
          <mesh position={[0, -0.2, 0.08]} material={windowMat}>
            <sphereGeometry args={[0.15, 6, 6]} />
          </mesh>
        </group>
      );
    })}
    {/* 深宝蓝尖顶 + 屋顶小老虎窗 + 白雪披肩 */}
    <mesh position={[0, 0.7 + bodyHeight + 0.6 + roofHeight * 0.5, 0]} material={roofMat}>
      <coneGeometry args={[radius * 1.22, roofHeight, 20]} />
    </mesh>
    <mesh position={[0, 0.7 + bodyHeight + 0.6 + roofHeight * 0.74, 0]} material={snowMat}>
      <coneGeometry args={[radius * 0.68, roofHeight * 0.52, 20]} />
    </mesh>
    {/* 塔尖旗杆、八面金星与红金皇家飘旗 */}
    <mesh position={[0, 0.7 + bodyHeight + 0.6 + roofHeight + 1.4, 0]} material={goldMat}>
      <cylinderGeometry args={[0.05, 0.13, 2.8, 8]} />
    </mesh>
    <mesh position={[0, 0.7 + bodyHeight + 0.6 + roofHeight + 2.85, 0]} material={windowMat}>
      <octahedronGeometry args={[0.48, 0]} />
    </mesh>
    {withBanner && (
      <mesh position={[0.95, 0.7 + bodyHeight + 0.6 + roofHeight + 1.9, 0]} rotation={[0, 0.15, -0.06]}>
        <boxGeometry args={[1.75, 0.72, 0.06]} />
        <meshStandardMaterial color="#b81a2a" roughness={0.62} />
      </mesh>
    )}
    {/* 石框哥特暖金拱窗 */}
    {[0, -0.62, 0.62].map((ang, idx) => (
      <group
        key={idx}
        position={[Math.sin(ang) * radius * 1.0, 0.7 + bodyHeight * 0.74, Math.cos(ang) * radius * 1.0]}
        rotation={[0, ang, 0]}
      >
        <mesh position={[0, 0, -0.02]} material={goldMat}>
          <boxGeometry args={[radius * 0.44, radius * 0.9, 0.06]} />
        </mesh>
        <mesh position={[0, 0, 0.02]} material={windowMat}>
          <planeGeometry args={[radius * 0.34, radius * 0.76]} />
        </mesh>
        <mesh position={[0, radius * 0.38, 0.02]} material={windowMat}>
          <circleGeometry args={[radius * 0.17, 12, 0, Math.PI]} />
        </mesh>
      </group>
    ))}
  </group>
);

/**
 * 借鉴 GitHub CruiseSL/hogwarts-paper-great-hall 与哥特教堂肋架拱顶的「可进入 360° 城堡圣诞大礼堂室内」！
 * 坐落于城堡主礼堂内部（世界坐标 [0, 17.42, -132]，长 15.8m × 深 13.6m × 高 10.6m）
 * - 6 道哥特肋架拱券 + 魔法星夜穹顶 + 48 支漂浮摇曳魔法蜡烛
 * - 4 张圣诞盛宴长桌（金杯、烛台、烤餐、迷你树）+ 悬垂四学院红金/蓝银/绿银/金黑旗帜
 * - 北端高台熊熊 3D 石砌大壁炉 + 室内皇家大圣诞树 + 丝绒座椅 + 双面透光巨幅彩绘玫瑰花窗！
 */
const CastleGreatHallInterior = ({
  wallMat,
  goldMat,
  windowMat,
  roseTex,
  isInside,
}: {
  wallMat: THREE.MeshStandardMaterial;
  goldMat: THREE.MeshStandardMaterial;
  windowMat: THREE.MeshStandardMaterial;
  roseTex: THREE.CanvasTexture;
  isInside: boolean;
}) => {
  const waxRef = useRef<THREE.InstancedMesh>(null);
  const flameRef = useRef<THREE.InstancedMesh>(null);
  const fireRef = useRef<THREE.PointLight>(null);

  const candles = useMemo(() => {
    const arr: { x: number; y: number; z: number; phase: number }[] = [];
    for (let i = 0; i < 48; i++) {
      const col = i % 6;
      const row = Math.floor(i / 6);
      arr.push({
        x: -5.4 + col * 2.16 + (row % 2) * 0.45,
        y: 6.2 + (i % 3) * 0.9,
        z: -4.8 + row * 1.38,
        phase: i * 0.72,
      });
    }
    return arr;
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (fireRef.current) {
      fireRef.current.intensity = (isInside ? 62 : 28) * (0.86 + Math.sin(t * 11.2) * 0.14);
    }
    if (!waxRef.current || !flameRef.current) return;
    candles.forEach((c, i) => {
      const y = c.y + Math.sin(t * 1.2 + c.phase) * 0.25;
      dummy.position.set(c.x, y, c.z);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      waxRef.current!.setMatrixAt(i, dummy.matrix);

      dummy.position.set(c.x, y + 0.46, c.z);
      dummy.scale.set(1, 0.85 + Math.sin(t * 8.4 + c.phase) * 0.2, 1);
      dummy.updateMatrix();
      flameRef.current!.setMatrixAt(i, dummy.matrix);
    });
    waxRef.current.instanceMatrix.needsUpdate = true;
    flameRef.current.instanceMatrix.needsUpdate = true;
  });

  const bannerColors = ['#9c1a28', '#1a4c8a', '#195e3a', '#c99422'];

  return (
    <group>
      {/* 1. 棋盘格抛光暖石大厅地板 + 中央红金皇家地毯 */}
      <mesh position={[0, 0.08, 0]} receiveShadow>
        <boxGeometry args={[15.6, 0.16, 13.4]} />
        <meshStandardMaterial color="#484244" roughness={0.45} metalness={0.18} />
      </mesh>
      <mesh position={[0, 0.18, 0.4]}>
        <boxGeometry args={[2.6, 0.04, 11.4]} />
        <meshStandardMaterial color="#961a28" roughness={0.88} />
      </mesh>
      {[-1.34, 1.34].map((gx, i) => (
        <mesh key={i} position={[gx, 0.185, 0.4]}>
          <boxGeometry args={[0.1, 0.045, 11.4]} />
          <meshStandardMaterial color="#f0c862" metalness={0.82} roughness={0.22} />
        </mesh>
      ))}

      {/* 2. 魔法夜空星光穹顶 + 5 道哥特石砌肋架拱券与束柱廊柱 */}
      <mesh position={[0, 9.95, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[15.6, 13.4]} />
        <meshBasicMaterial color="#0b1534" side={THREE.DoubleSide} />
      </mesh>
      {[-4.6, -2.3, 0, 2.3, 4.6].map((rz, ri) => (
        <group key={ri} position={[0, 0, rz]}>
          {/* 左右束柱石廊柱 */}
          {[-7.2, 7.2].map((px, pi) => (
            <group key={pi} position={[px, 0, 0]}>
              <mesh position={[0, 4.8, 0]} material={wallMat}>
                <cylinderGeometry args={[0.38, 0.44, 9.4, 10]} />
              </mesh>
              <mesh position={[0, 9.5, 0]} material={goldMat}>
                <cylinderGeometry args={[0.52, 0.38, 0.42, 10]} />
              </mesh>
              {/* 悬垂学院圣诞红金/蓝银/绿银/金黑锦旗 */}
              <mesh position={[px < 0 ? 0.9 : -0.9, 6.9, 0]}>
                <boxGeometry args={[0.85, 2.6, 0.06]} />
                <meshStandardMaterial color={bannerColors[(ri + pi) % 4]} roughness={0.78} />
              </mesh>
            </group>
          ))}
          {/* 跨顶哥特拱券肋架 */}
          <mesh position={[0, 9.4, 0]} material={wallMat}>
            <boxGeometry args={[14.8, 0.42, 0.38]} />
          </mesh>
        </group>
      ))}

      {/* 3. 48 支魔法漂浮蜡烛（霍格沃茨大礼堂灵魂！） */}
      <instancedMesh ref={waxRef} args={[undefined, undefined, candles.length]}>
        <cylinderGeometry args={[0.06, 0.07, 0.72, 6]} />
        <meshStandardMaterial color="#fff4d8" emissive="#ffd882" emissiveIntensity={0.7} />
      </instancedMesh>
      <instancedMesh ref={flameRef} args={[undefined, undefined, candles.length]}>
        <coneGeometry args={[0.09, 0.3, 6]} />
        <meshStandardMaterial color="#fff8cc" emissive="#ffbe3c" emissiveIntensity={3.0} toneMapped={false} />
      </instancedMesh>

      {/* 4. 4 张长条橡木圣诞盛宴长桌（摆满金色高脚杯、三叉烛台、圣诞烤餐与迷你树） */}
      {[-5.2, -2.55, 2.55, 5.2].map((tx, ti) => (
        <group key={ti} position={[tx, 0.16, 0.8]}>
          {/* 橡木桌面 + 双排长凳 */}
          <mesh position={[0, 0.92, 0]} castShadow>
            <boxGeometry args={[1.38, 0.1, 8.2]} />
            <meshStandardMaterial color="#5c361e" roughness={0.72} />
          </mesh>
          {[-3.2, 0, 3.2].map((lz, li) => (
            <mesh key={li} position={[0, 0.45, lz]}>
              <boxGeometry args={[1.0, 0.9, 0.18]} />
              <meshStandardMaterial color="#462814" roughness={0.8} />
            </mesh>
          ))}
          {[-0.95, 0.95].map((bx, bi) => (
            <mesh key={bi} position={[bx, 0.48, 0]}>
              <boxGeometry args={[0.36, 0.08, 8.0]} />
              <meshStandardMaterial color="#683d22" roughness={0.76} />
            </mesh>
          ))}
          {/* 桌上 4 组金烛台、金杯与圣诞烤盘 */}
          {[-2.8, -0.9, 1.0, 2.9].map((fz, fi) => (
            <group key={fi} position={[0, 0.98, fz]}>
              <mesh position={[0, 0.24, 0]} material={goldMat}>
                <cylinderGeometry args={[0.04, 0.12, 0.48, 8]} />
              </mesh>
              <mesh position={[0, 0.54, 0]} material={windowMat}>
                <sphereGeometry args={[0.09, 8, 8]} />
              </mesh>
              {[-0.36, 0.36].map((gx, gi) => (
                <mesh key={gi} position={[gx, 0.12, 0.22]} material={goldMat}>
                  <cylinderGeometry args={[0.08, 0.05, 0.2, 8]} />
                </mesh>
              ))}
            </group>
          ))}
        </group>
      ))}

      {/* 5. 北端皇家石砌高台 + 熊熊炭火 3D 圣诞大壁炉 + 室内皇家圣诞树 + 双面巨幅彩绘玫瑰花窗！ */}
      <group position={[0, 0.16, -5.1]}>
        <mesh position={[0, 0.28, 0]} material={wallMat}>
          <boxGeometry args={[12.8, 0.56, 3.0]} />
        </mesh>
        {/* 雕花石砌圣诞大壁炉 */}
        <group position={[0, 0.56, -0.8]}>
          <mesh position={[-1.4, 1.35, 0]} material={wallMat}>
            <boxGeometry args={[0.85, 2.7, 1.2]} />
          </mesh>
          <mesh position={[1.4, 1.35, 0]} material={wallMat}>
            <boxGeometry args={[0.85, 2.7, 1.2]} />
          </mesh>
          <mesh position={[0, 2.85, 0.08]} material={wallMat}>
            <boxGeometry args={[4.1, 0.46, 1.4]} />
          </mesh>
          {/* 壁炉挂袜子与常青松枝花环 */}
          {[-1.1, -0.4, 0.4, 1.1].map((sx, si) => (
            <mesh key={si} position={[sx, 2.38, 0.74]}>
              <boxGeometry args={[0.24, 0.46, 0.08]} />
              <meshStandardMaterial color={si % 2 === 0 ? '#c91c2b' : '#1b6b3e'} roughness={0.8} />
            </mesh>
          ))}
          {/* 熊熊跳动的木柴与暖橙火焰 */}
          <mesh position={[0, 0.55, 0]}>
            <dodecahedronGeometry args={[0.68, 0]} />
            <meshStandardMaterial color="#ff9e2e" emissive="#ff5810" emissiveIntensity={3.4} toneMapped={false} />
          </mesh>
          <pointLight ref={fireRef} position={[0, 1.4, 1.2]} color="#ff9d42" intensity={isInside ? 62 : 28} distance={26} decay={1.6} />
        </group>

        {/* 高台左右双棵室内皇家圣诞树 */}
        {[-4.4, 4.4].map((rx, ri) => (
          <group key={ri} position={[rx, 0.56, 0.1]}>
            <mesh position={[0, 0.35, 0]} material={goldMat}>
              <cylinderGeometry args={[0.45, 0.52, 0.7, 10]} />
            </mesh>
            {[
              { y: 1.5, r: 1.45, h: 2.0 },
              { y: 2.8, r: 1.1, h: 1.7 },
              { y: 3.9, r: 0.72, h: 1.4 },
            ].map((t, ti) => (
              <mesh key={ti} position={[0, t.y, 0]}>
                <coneGeometry args={[t.r, t.h, 12]} />
                <meshStandardMaterial color="#155430" roughness={0.85} />
              </mesh>
            ))}
            <mesh position={[0, 4.85, 0]} material={windowMat}>
              <octahedronGeometry args={[0.34, 0]} />
            </mesh>
          </group>
        ))}

        {/* 北墙巨幅双面透光彩绘玻璃玫瑰花窗 + 厅内柔和体积光柱 */}
        <group position={[0, 6.0, -1.35]}>
          <mesh>
            <circleGeometry args={[2.45, 36]} />
            <meshStandardMaterial
              map={roseTex}
              emissiveMap={roseTex}
              emissive="#ffe2a4"
              emissiveIntensity={1.65}
              transparent
              side={THREE.DoubleSide}
              toneMapped={false}
            />
          </mesh>
          <mesh material={goldMat}>
            <torusGeometry args={[2.52, 0.16, 10, 36]} />
          </mesh>
          <mesh position={[0, -2.0, 4.2]} rotation={[-1.12, 0, 0]}>
            <cylinderGeometry args={[1.9, 4.4, 9.6, 20, 1, true]} />
            <meshBasicMaterial
              color="#ffd280"
              transparent
              opacity={0.08}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      </group>

      {/* 大厅暖金主氛围灯 */}
      <pointLight position={[0, 7.6, 1.2]} color="#ffd28a" intensity={isInside ? 120 : 40} distance={34} decay={1.5} />
    </group>
  );
};

/**
 * 柔和流动的冬夜山腰星雾
 */
const SoftValleyMist = () => {
  const mistTex = useMemo(() => createSoftSmokeTexture(), []);
  const groupRef = useRef<THREE.Group>(null);

  const cards = useMemo(
    () => [
      { pos: [-26, 13, 22] as [number, number, number], scale: [56, 16, 1] as [number, number, number], speed: 0.18, amp: 4.0, op: 0.12 },
      { pos: [24, 14, 22] as [number, number, number], scale: [56, 16, 1] as [number, number, number], speed: 0.15, amp: 4.5, op: 0.11 },
      { pos: [0, 11, 28] as [number, number, number], scale: [74, 14, 1] as [number, number, number], speed: 0.12, amp: 3.5, op: 0.11 },
    ],
    []
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (!groupRef.current) return;
    groupRef.current.children.forEach((child, idx) => {
      const cfg = cards[idx];
      child.position.x = cfg.pos[0] + Math.sin(t * cfg.speed + idx * 2.0) * cfg.amp;
    });
  });

  return (
    <group ref={groupRef}>
      {cards.map((m, idx) => (
        <mesh key={idx} position={m.pos} scale={m.scale}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial map={mistTex} color="#7ea3e0" transparent opacity={m.op} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
};

/**
 * 阿尔卑斯岩层雪山 + 石砌多拱高架桥精细新哥特圣诞城堡 + 可步入 360° 霍格沃茨风大礼堂室内！
 */
export const HogwartsCastleBackdrop = ({
  isInsideCastle = false,
  onEnterCastle,
}: {
  isInsideCastle?: boolean;
  onEnterCastle?: () => void;
}) => {
  const valleyRingGeo = useMemo(() => buildAlpineValleyRingGeometry(), []);
  const castleHillGeo = useMemo(() => buildCastleSnowHillGeometry(), []);
  const stonePBR = useMemo(() => createMasonryStonePBR(4, 4), []);
  const roseTex = useMemo(() => createCastleRoseTex(), []);

  // 借鉴 GitHub procedural-landscapes-threejs 的三平面岩层 + 坡度厚雪着色器（峭壁花岗岩纹 + 缓坡厚雪闪晶，零 pow(<=0)！）
  const alpineSnowMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uSnowLight: { value: new THREE.Color('#d2e2fa') },
          uSnowShadow: { value: new THREE.Color('#3b568a') },
          uRockDark: { value: new THREE.Color('#232c42') },
          uRockLight: { value: new THREE.Color('#4a5876') },
          uDeepPine: { value: new THREE.Color('#162846') },
          uHorizonMist: { value: new THREE.Color('#121d3a') },
          uWarmBounce: { value: new THREE.Color('#ffb96a') },
          uMoonDir: { value: new THREE.Vector3(-0.35, 0.78, -0.52).normalize() },
        },
        vertexShader: `
          varying vec3 vNormal;
          varying vec3 vWorldPos;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            vNormal = normalize(mat3(modelMatrix) * normal);
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          uniform vec3 uSnowLight;
          uniform vec3 uSnowShadow;
          uniform vec3 uRockDark;
          uniform vec3 uRockLight;
          uniform vec3 uDeepPine;
          uniform vec3 uHorizonMist;
          uniform vec3 uWarmBounce;
          uniform vec3 uMoonDir;
          varying vec3 vNormal;
          varying vec3 vWorldPos;

          float hash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
          }
          float noise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
              mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
              f.y
            );
          }

          void main() {
            vec3 N = normalize(vNormal);
            vec3 V = normalize(cameraPosition - vWorldPos);
            float ndl = 0.5 + 0.5 * dot(N, uMoonDir);

            // 世界空间岩石层理纹理（陡峭山崖显露清晰阿尔卑斯花岗岩纹理！）
            float strata = noise(vec2(vWorldPos.x * 0.09 + vWorldPos.z * 0.09, vWorldPos.y * 0.36));
            float crag = noise(vWorldPos.xz * 0.16 + vWorldPos.y * 0.12);
            vec3 rockCol = mix(uRockDark, uRockLight, strata * 0.65 + crag * 0.35) * (0.65 + 0.45 * ndl);

            // 坡度 + 海拔决定积雪厚度（崖面陡峭处留白岩，缓坡与山脊覆盖蓬松厚雪）
            float snowFactor = smoothstep(0.56, 0.84, N.y + (crag - 0.5) * 0.16 + smoothstep(26.0, 52.0, vWorldPos.y) * 0.18);
            vec3 snowCol = mix(uSnowShadow, uSnowLight, ndl * 0.82 + 0.18);
            vec3 alpine = mix(rockCol, snowCol, snowFactor);

            // 山麓暗松林带过渡
            float treeLine = 1.0 - smoothstep(4.0, 18.0, vWorldPos.y);
            vec3 base = mix(alpine, mix(uDeepPine, snowCol, 0.35), treeLine * 0.52);

            float townWarm = exp(-max(0.0, vWorldPos.y) * 0.11) * 0.22;
            float rim = pow(max(1.0 - max(dot(N, V), 0.0), 1e-4), 2.8) * smoothstep(10.0, 42.0, vWorldPos.y);
            vec3 lit = base + uWarmBounce * townWarm + vec3(0.68, 0.84, 1.0) * rim * 0.26;

            float dist = length(cameraPosition - vWorldPos);
            float df = dist * 0.0022;
            float fog = clamp(1.0 - exp(-(df * df)), 0.0, 0.58);
            vec3 col = mix(lit, uHorizonMist, fog);
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    []
  );

  // 城堡真实粗石砌筑 PBR 材质（彻底告别纯色塑料块！）
  const wallMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: stonePBR.map,
        normalMap: stonePBR.normalMap,
        roughnessMap: stonePBR.roughnessMap,
        color: '#dfd5c8',
        roughness: 0.88,
        metalness: 0.05,
        side: THREE.DoubleSide,
      }),
    [stonePBR]
  );
  const terraceMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: stonePBR.map,
        normalMap: stonePBR.normalMap,
        color: '#aeb6c8',
        roughness: 0.9,
      }),
    [stonePBR]
  );
  const roofMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#1b3466', roughness: 0.7, metalness: 0.16 }),
    []
  );
  const snowMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#e6f0ff', roughness: 0.84 }),
    []
  );
  const goldMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#f4ce74',
        emissive: '#946218',
        emissiveIntensity: 0.4,
        metalness: 0.84,
        roughness: 0.22,
      }),
    []
  );
  const windowMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#fff4d4',
        emissive: '#ffbe48',
        emissiveIntensity: 2.35,
        toneMapped: false,
      }),
    []
  );

  // 中央圣诞大礼堂优雅人字屋顶（w = 16.4, d = 14.2，中空包覆可进入室内大礼堂！）
  const centralRoofGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-7.6, 0);
    s.lineTo(7.6, 0);
    s.lineTo(0, 6.8);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 16.6, bevelEnabled: false });
    g.rotateY(Math.PI / 2);
    g.translate(-8.3, 0, 0);
    return g;
  }, []);

  return (
    <group>
      {/* 1. 360° 阿尔卑斯岩层雪山谷 + 山腰覆雪冷杉林带 */}
      <mesh geometry={valleyRingGeo} material={alpineSnowMat} receiveShadow />
      <MountainSlopePines />

      {/* 2. 北岸精细哥特童话圣诞城堡 & 覆雪花岗岩城堡山丘 */}
      <group
        position={[0, 0, -132]}
        onClick={(e) => {
          if (!onEnterCastle || isInsideCastle) return;
          e.stopPropagation();
          onEnterCastle();
        }}
        onPointerOver={() => {
          if (onEnterCastle && !isInsideCastle) document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        <mesh geometry={castleHillGeo} material={alpineSnowMat} receiveShadow />

        {/* 跨山坡多拱石砌高架桥与灯火盘山石阶（直通城堡正门与缆车山顶露台！） */}
        <group position={[0, 0, 22]}>
          {/* 倾斜桥面 + 左右锯齿石护栏 + 4 根跨谷高大石桥墩 + 8 盏桥头暖灯 */}
          <mesh position={[0, 9.2, 8]} rotation={[0.42, 0, 0]} material={terraceMat}>
            <boxGeometry args={[6.4, 0.9, 30]} />
          </mesh>
          {[-3.0, 3.0].map((bx, bi) => (
            <mesh key={bi} position={[bx, 10.1, 8]} rotation={[0.42, 0, 0]} material={wallMat}>
              <boxGeometry args={[0.52, 1.15, 30]} />
            </mesh>
          ))}
          {[0, 6.5, 13.0, 19.5].map((pz, pi) => {
            const pierH = 13.5 - pi * 2.9;
            return (
              <group key={pi} position={[0, 0, pz]}>
                {[-2.4, 2.4].map((px, xi) => (
                  <mesh key={xi} position={[px, pierH * 0.5, 0]} material={terraceMat}>
                    <boxGeometry args={[1.35, pierH, 1.45]} />
                  </mesh>
                ))}
                {/* 桥头暖灯 */}
                {[-3.0, 3.0].map((lx, xi) => (
                  <mesh key={xi} position={[lx, pierH + 2.2, 0]} material={windowMat}>
                    <sphereGeometry args={[0.26, 8, 8]} />
                  </mesh>
                ))}
              </group>
            );
          })}
        </group>

        {/* 全新精细哥特城堡主体（坐落于 y = 15.8） */}
        <group position={[0, 15.8, 0]}>
          {/* A. 阶梯石砌城堡露台 + 垛口护墙 */}
          <mesh position={[0, -0.9, 0]} material={terraceMat}>
            <cylinderGeometry args={[25.5, 28.5, 3.6, 32]} />
          </mesh>
          <mesh position={[0, 0.95, 0]} material={snowMat}>
            <cylinderGeometry args={[25.7, 25.7, 0.22, 32]} />
          </mesh>
          <mesh position={[0, 1.35, 0]} material={goldMat}>
            <cylinderGeometry args={[23.2, 24.2, 0.55, 24]} />
          </mesh>

          {/* B. 中央中空大礼堂（内部即为可走入 360° 霍格沃茨风圣诞大礼堂！） */}
          <group position={[0, 1.62, 0]}>
            {/* 四面外墙（中空构筑，保留正面宏伟拱形大门洞与两侧彩绘尖窗） */}
            <mesh position={[0, 5.2, -6.9]} material={wallMat}>
              <boxGeometry args={[16.4, 10.4, 0.5]} />
            </mesh>
            <mesh position={[-8.0, 5.2, 0]} material={wallMat}>
              <boxGeometry args={[0.5, 10.4, 14.2]} />
            </mesh>
            <mesh position={[8.0, 5.2, 0]} material={wallMat}>
              <boxGeometry args={[0.5, 10.4, 14.2]} />
            </mesh>
            {/* 正面左右墙与门楣（留出中央宽 4.2m、高 5.8m 城堡大门洞） */}
            <mesh position={[-5.1, 5.2, 6.9]} material={wallMat}>
              <boxGeometry args={[6.2, 10.4, 0.5]} />
            </mesh>
            <mesh position={[5.1, 5.2, 6.9]} material={wallMat}>
              <boxGeometry args={[6.2, 10.4, 0.5]} />
            </mesh>
            <mesh position={[0, 8.1, 6.9]} material={wallMat}>
              <boxGeometry args={[4.4, 4.6, 0.5]} />
            </mesh>

            {/* 飞扶壁（Flying Buttresses）支撑两侧外墙，极强哥特建筑感！ */}
            {[-4.2, 0, 4.2].map((bz, bi) =>
              [-1, 1].map((side) => (
                <group key={`${bi}-${side}`} position={[side * 8.45, 0, bz]}>
                  <mesh position={[0, 4.2, 0]} material={terraceMat}>
                    <boxGeometry args={[0.9, 8.4, 0.9]} />
                  </mesh>
                  <mesh position={[side * -0.4, 8.6, 0]} rotation={[0, 0, side * 0.45]} material={terraceMat}>
                    <boxGeometry args={[1.6, 0.55, 0.65]} />
                  </mesh>
                </group>
              ))
            )}

            {/* 正门吊闸拱门框 + 哥特彩窗 + 巨型圣诞花环与正面玫瑰窗 */}
            <mesh position={[0, 8.1, 7.22]}>
              <circleGeometry args={[1.45, 28]} />
              <meshStandardMaterial
                map={roseTex}
                emissiveMap={roseTex}
                emissive="#ffe0a0"
                emissiveIntensity={1.5}
                transparent
                toneMapped={false}
              />
            </mesh>
            <mesh position={[0, 8.1, 7.22]} material={goldMat}>
              <torusGeometry args={[1.5, 0.14, 8, 28]} />
            </mesh>
            {[-5.6, -3.4, 3.4, 5.6].map((wx, i) => (
              <group key={i} position={[wx, 5.2, 7.2]}>
                <mesh material={windowMat}>
                  <planeGeometry args={[1.25, 4.2]} />
                </mesh>
                <mesh position={[0, 2.1, 0]} material={windowMat}>
                  <circleGeometry args={[0.625, 16, 0, Math.PI]} />
                </mesh>
              </group>
            ))}

            {/* 礼堂深宝蓝尖坡屋顶 + 屋脊积雪 + 屋顶老虎窗 + 最高主尖塔 */}
            <mesh geometry={centralRoofGeo} position={[0, 10.4, 0]} material={roofMat} />
            <mesh position={[0, 17.15, 0]} material={snowMat}>
              <boxGeometry args={[16.2, 0.45, 0.85]} />
            </mesh>
            {/* 屋檐暖金灯串 */}
            {[-7.4, -5.6, -3.8, -2.0, 0, 2.0, 3.8, 5.6, 7.4].map((lx, i) => (
              <mesh key={i} position={[lx, 10.2, 7.25]} material={windowMat}>
                <sphereGeometry args={[0.22, 6, 6]} />
              </mesh>
            ))}
            <FairyTaleSpire
              position={[0, 15.6, 0]}
              radius={2.75}
              bodyHeight={14.5}
              roofHeight={11.8}
              wallMat={wallMat}
              roofMat={roofMat}
              snowMat={snowMat}
              goldMat={goldMat}
              windowMat={windowMat}
              withBanner={true}
            />

            {/* 可进入的 360° 霍格沃茨风圣诞大礼堂室内（仅进入城堡时挂载，室外完全剔除 ~180 个室内网格、48 支蜡烛与 2 盏室内光源，极大提升帧率！） */}
            {isInsideCastle && (
              <CastleGreatHallInterior
                wallMat={wallMat}
                goldMat={goldMat}
                windowMat={windowMat}
                roseTex={roseTex}
                isInside={isInsideCastle}
              />
            )}
          </group>

          {/* C. 左右对称粗石垛口回廊翼楼（精准对接 x = ±12.8） */}
          {[-1, 1].map((side) => (
            <group key={side} position={[side * 12.8, 1.62, -0.4]}>
              <mesh position={[0, 3.9, 0]} material={wallMat}>
                <boxGeometry args={[9.2, 7.8, 7.2]} />
              </mesh>
              {/* 锯齿城墙垛口 */}
              {[-3.6, -2.2, -0.8, 0.8, 2.2, 3.6].map((mx, mi) => (
                <mesh key={mi} position={[mx, 8.2, 3.5]} material={wallMat}>
                  <boxGeometry args={[0.76, 0.85, 0.45]} />
                </mesh>
              ))}
              <mesh position={[0, 8.9, 0]} material={roofMat}>
                <boxGeometry args={[9.4, 2.2, 7.5]} />
              </mesh>
              <mesh position={[0, 10.1, 0]} material={snowMat}>
                <boxGeometry args={[9.5, 0.32, 7.6]} />
              </mesh>
              {[-2.6, 0, 2.6].map((wx, wi) => (
                <mesh key={wi} position={[wx, 4.1, 3.66]} material={windowMat}>
                  <planeGeometry args={[1.1, 3.1]} />
                </mesh>
              ))}
              {[-3.6, -1.8, 0, 1.8, 3.6].map((lx, li) => (
                <mesh key={li} position={[lx, 7.65, 3.74]} material={windowMat}>
                  <sphereGeometry args={[0.18, 6, 6]} />
                </mesh>
              ))}
            </group>
          ))}

          {/* D. 4 座精准不穿墙对称哥特粗石高塔（带皇家红金飘旗） */}
          <FairyTaleSpire
            position={[-9.8, 1.62, 7.4]}
            radius={2.15}
            bodyHeight={14.5}
            roofHeight={10.5}
            wallMat={wallMat}
            roofMat={roofMat}
            snowMat={snowMat}
            goldMat={goldMat}
            windowMat={windowMat}
            withBanner={true}
          />
          <FairyTaleSpire
            position={[9.8, 1.62, 7.4]}
            radius={2.15}
            bodyHeight={14.5}
            roofHeight={10.5}
            wallMat={wallMat}
            roofMat={roofMat}
            snowMat={snowMat}
            goldMat={goldMat}
            windowMat={windowMat}
            withBanner={true}
          />
          <FairyTaleSpire
            position={[-19.6, 1.62, -0.4]}
            radius={2.5}
            bodyHeight={17.2}
            roofHeight={12.0}
            wallMat={wallMat}
            roofMat={roofMat}
            snowMat={snowMat}
            goldMat={goldMat}
            windowMat={windowMat}
            withBanner={true}
          />
          <FairyTaleSpire
            position={[19.6, 1.62, -0.4]}
            radius={2.5}
            bodyHeight={17.2}
            roofHeight={12.0}
            wallMat={wallMat}
            roofMat={roofMat}
            snowMat={snowMat}
            goldMat={goldMat}
            windowMat={windowMat}
            withBanner={true}
          />
        </group>

        <SoftValleyMist />
        <pointLight position={[0, 34, 22]} color="#ffd596" intensity={215} distance={105} decay={1.45} />
      </group>
    </group>
  );
};
