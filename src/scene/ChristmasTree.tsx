import { useMemo, useRef, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  createSnowyPineBranchTexture,
  createTimberWoodPBR,
  createBokehGlowTexture,
} from './pbrTextures';

export type TreeThemeId = 'emerald' | 'frost' | 'gilded' | 'sakura' | 'aurora';

export interface TreeThemeSpec {
  id: TreeThemeId;
  name: string;
  dotColor: string;
  canopyTint: string;
  coreColor: string;
  ribbonColor: string;
  ribbonEmissive: string;
  baubleA: string;
  baubleAEmissive: string;
  baubleB: string;
  baubleBEmissive: string;
  baubleC: string;
  baubleCEmissive: string;
  lightA: [number, number, number];
  lightB: [number, number, number];
  starColor: string;
  starEmissive: string;
  haloColor: [number, number, number];
  pointLightColor: string;
}

export const TREE_THEMES: TreeThemeSpec[] = [
  {
    id: 'emerald',
    name: '经典翡翠',
    dotColor: '#2ea865',
    canopyTint: '#d8e5ee',
    coreColor: '#0b2619',
    ribbonColor: '#9e121e',
    ribbonEmissive: '#3d0509',
    baubleA: '#e8b84b',
    baubleAEmissive: '#5c3908',
    baubleB: '#9e1422',
    baubleBEmissive: '#3b050a',
    baubleC: '#f7e2b5',
    baubleCEmissive: '#8a6220',
    lightA: [1.0, 0.74, 0.28],
    lightB: [1.0, 0.94, 0.74],
    starColor: '#ffe494',
    starEmissive: '#ffbb3b',
    haloColor: [1.0, 0.85, 0.46],
    pointLightColor: '#ffb955',
  },
  {
    id: 'frost',
    name: '冰晶银霜',
    dotColor: '#8cd8ff',
    canopyTint: '#c8e4ff',
    coreColor: '#122944',
    ribbonColor: '#4884c8',
    ribbonEmissive: '#14335c',
    baubleA: '#d6f0ff',
    baubleAEmissive: '#3b6a94',
    baubleB: '#66b4f0',
    baubleBEmissive: '#1b4a78',
    baubleC: '#e8e2ff',
    baubleCEmissive: '#524b8c',
    lightA: [0.58, 0.88, 1.0],
    lightB: [0.95, 0.98, 1.0],
    starColor: '#e4f6ff',
    starEmissive: '#78d2ff',
    haloColor: [0.64, 0.90, 1.0],
    pointLightColor: '#8cd2ff',
  },
  {
    id: 'gilded',
    name: '鎏金华彩',
    dotColor: '#f5c451',
    canopyTint: '#f2e0bd',
    coreColor: '#2b2010',
    ribbonColor: '#d99e32',
    ribbonEmissive: '#593806',
    baubleA: '#ffcf54',
    baubleAEmissive: '#784e08',
    baubleB: '#fff0c4',
    baubleBEmissive: '#7a5c22',
    baubleC: '#d67828',
    baubleCEmissive: '#5e2b08',
    lightA: [1.0, 0.82, 0.34],
    lightB: [1.0, 0.96, 0.80],
    starColor: '#fff0b2',
    starEmissive: '#ffbe32',
    haloColor: [1.0, 0.88, 0.48],
    pointLightColor: '#ffc85c',
  },
  {
    id: 'sakura',
    name: '樱粉甜心',
    dotColor: '#ff9ec2',
    canopyTint: '#f5d6e4',
    coreColor: '#3d1b2c',
    ribbonColor: '#e86694',
    ribbonEmissive: '#5e1732',
    baubleA: '#ffb2cc',
    baubleAEmissive: '#782c46',
    baubleB: '#ffe2ec',
    baubleBEmissive: '#7a4558',
    baubleC: '#f7c89e',
    baubleCEmissive: '#704422',
    lightA: [1.0, 0.66, 0.82],
    lightB: [1.0, 0.92, 0.96],
    starColor: '#ffe0ee',
    starEmissive: '#ff8eb8',
    haloColor: [1.0, 0.72, 0.86],
    pointLightColor: '#ff9cc4',
  },
  {
    id: 'aurora',
    name: '极光幻彩',
    dotColor: '#56e6c4',
    canopyTint: '#bce8e2',
    coreColor: '#0e2832',
    ribbonColor: '#7c56e8',
    ribbonEmissive: '#2c1766',
    baubleA: '#48e6c0',
    baubleAEmissive: '#125c4c',
    baubleB: '#9e68ff',
    baubleBEmissive: '#3b1d70',
    baubleC: '#ffd978',
    baubleCEmissive: '#6e4e14',
    lightA: [0.34, 0.96, 0.82],
    lightB: [0.76, 0.56, 1.0],
    starColor: '#d8fff4',
    starEmissive: '#54f0cc',
    haloColor: [0.46, 0.96, 0.86],
    pointLightColor: '#66ebd0',
  },
];

const TREE_HEIGHT = 21.8;
const BASE_RADIUS = 6.75;

/**
 * 给定树冠归一化高度 hNorm ∈ [0, 1]，返回仿真苏格兰冷杉的自然优雅外轮廓半径
 */
function getCanopyRadius(hNorm: number): number {
  const clamped = THREE.MathUtils.clamp(hNorm, 0, 1);
  // 下摆略丰满、中上部挺拔收尖的真实巨型冷杉曲线
  return BASE_RADIUS * Math.pow(1 - clamped, 0.86) + 0.25 * (1 - clamped);
}

/**
 * 构建 18 层交错自然重力下垂的巨型覆雪苏格兰冷杉树冠几何体（AAA Bent Normals，无硬折缝）
 */
function buildHeroChristmasTreeCanopy(): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let vertexOffset = 0;

  let seed = 20261225;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const pushCurvedBough = (
    yBase: number,
    angleY: number,
    length: number,
    width: number,
    droop: number,
    lift: number,
    roll: number
  ) => {
    const segLen = 4;
    const segWid = 2;
    const cosA = Math.cos(angleY);
    const sinA = Math.sin(angleY);

    for (let il = 0; il <= segLen; il++) {
      const v = il / segLen;
      const dist = 0.22 + v * length;
      // 前半段略挺、外梢受积雪压弯自然下垂并轻微翘梢
      const yCurve = yBase + lift * v - droop * Math.pow(v, 1.85) + Math.pow(v, 3.2) * droop * 0.16;

      for (let iw = 0; iw <= segWid; iw++) {
        const u = iw / segWid;
        const envelope = 0.45 + 0.55 * Math.sin(Math.min(1, v * 1.15) * Math.PI * 0.85);
        const lateral = (u - 0.5) * width * envelope;
        const archY = -Math.abs(u - 0.5) * 0.32 + lateral * Math.sin(roll);

        const lx = dist;
        const ly = yCurve + archY;
        const lz = lateral * Math.cos(roll);

        const wx = lx * cosA - lz * sinA;
        const wz = lx * sinA + lz * cosA;
        const wy = ly;

        positions.push(wx, wy, wz);

        // 球面外展 Bent Normal，让暖金串灯与冷蓝月光柔和包裹整棵树
        const nx = wx * 0.78;
        const ny = (wy - 5.0) * 0.22 + 2.4;
        const nz = wz * 0.78;
        const nLen = Math.hypot(nx, ny, nz) || 1;
        normals.push(nx / nLen, ny / nLen, nz / nLen);

        uvs.push(u, v);
      }
    }

    const rowStride = segWid + 1;
    for (let il = 0; il < segLen; il++) {
      for (let iw = 0; iw < segWid; iw++) {
        const a = vertexOffset + il * rowStride + iw;
        const b = a + 1;
        const c = a + rowStride;
        const d = c + 1;
        indices.push(a, c, b);
        indices.push(b, c, d);
      }
    }
    vertexOffset += (segLen + 1) * (segWid + 1);
  };

  // 18 层丰满交错枝轮（自 y=1.35 攀升至 y=20.4）
  const numTiers = 18;
  for (let t = 0; t < numTiers; t++) {
    const hNorm = t / (numTiers - 1);
    const yTier = 1.45 + hNorm * (TREE_HEIGHT - 2.65);
    const maxR = getCanopyRadius(hNorm);
    const boughCount = Math.max(6, Math.round(16 - hNorm * 10));
    const phase = t * 0.73;

    for (let i = 0; i < boughCount; i++) {
      const a = phase + (i / boughCount) * Math.PI * 2 + (rand() - 0.5) * 0.18;
      const len = maxR * (0.9 + rand() * 0.2);
      const wid = Math.max(0.95, len * 0.74);
      const droop = 0.25 + (1 - hNorm) * 1.35;
      const lift = 0.25 + hNorm * 0.35;
      const roll = (rand() - 0.5) * 0.28;
      const yJitter = (rand() - 0.5) * 0.36;
      pushCurvedBough(yTier + yJitter, a, len, wid, droop, lift, roll);
    }
  }

  // 树顶 5 片垂直交叉覆雪尖梢松枝
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI;
    const cosA = Math.cos(a);
    const sinA = Math.sin(a);
    const w = 1.15;
    const y0 = TREE_HEIGHT - 2.6;
    const y1 = TREE_HEIGHT + 0.45;

    const verts: [number, number, number, number, number][] = [
      [-w * cosA, y0, -w * sinA, 0, 0],
      [w * cosA, y0, w * sinA, 1, 0],
      [-w * cosA, y1, -w * sinA, 0, 1],
      [w * cosA, y1, w * sinA, 1, 1],
    ];
    verts.forEach(([vx, vy, vz, u, v]) => {
      positions.push(vx, vy, vz);
      normals.push(0, 1, 0);
      uvs.push(u, v);
    });
    indices.push(vertexOffset, vertexOffset + 1, vertexOffset + 2);
    indices.push(vertexOffset + 1, vertexOffset + 3, vertexOffset + 2);
    vertexOffset += 4;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/**
 * 构建沿树冠螺旋优雅垂坠的 3D 深红丝绒缎带（带自然花环式波浪垂弧与金边宽度）
 */
function buildVelvetRibbonGeometry(
  startAngle: number,
  turns: number,
  width: number,
  radialOffset: number
): THREE.BufferGeometry {
  const steps = 150;
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps; // 0 = 底部, 1 = 树顶
    const hNorm = 0.06 + t * 0.85;
    const angle = startAngle + t * Math.PI * 2 * turns;
    // 花环悬链垂弧：在松枝间自然下垂
    const scallop = Math.abs(Math.sin(t * turns * Math.PI * 5)) * (0.48 * (1 - hNorm * 0.65));
    const yCenter = 1.2 + hNorm * (TREE_HEIGHT - 1.9) - scallop;
    const r = getCanopyRadius(hNorm) * 0.94 + radialOffset + Math.sin(t * 28) * 0.08;

    const halfW = width * (1 - hNorm * 0.52) * 0.5;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);

    // 缎带上沿与下沿贴合树冠斜率微倾
    const rTop = Math.max(0.15, r - halfW * 0.28);
    const rBot = r + halfW * 0.28;

    positions.push(cosA * rTop, yCenter + halfW, sinA * rTop);
    positions.push(cosA * rBot, yCenter - halfW, sinA * rBot);

    const nx = cosA;
    const ny = 0.34;
    const nz = sinA;
    const nLen = Math.hypot(nx, ny, nz) || 1;
    normals.push(nx / nLen, ny / nLen, nz / nLen);
    normals.push(nx / nLen, ny / nLen, nz / nLen);

    uvs.push(t * 16, 1);
    uvs.push(t * 16, 0);

    if (i < steps) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2);
      indices.push(base + 1, base + 3, base + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/**
 * 精致玻璃圣诞挂球群（支持 5 种圣诞树主题实时换装）
 */
const HeroTreeBaubles = ({ spec }: { spec: TreeThemeSpec }) => {
  const goldRef = useRef<THREE.InstancedMesh>(null);
  const redRef = useRef<THREE.InstancedMesh>(null);
  const champRef = useRef<THREE.InstancedMesh>(null);

  const { goldList, redList, champList } = useMemo(() => {
    let seed = 918273;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const g: { pos: [number, number, number]; s: number }[] = [];
    const r: { pos: [number, number, number]; s: number }[] = [];
    const c: { pos: [number, number, number]; s: number }[] = [];

    const total = 276;
    for (let i = 0; i < total; i++) {
      // 按面积加权采样高度，底部球更密、顶部稀疏精致
      const hNorm = 1 - Math.sqrt(1 - rand() * 0.94);
      const y = 1.65 + hNorm * (TREE_HEIGHT - 3.1);
      const angle = rand() * Math.PI * 2;
      const radius = getCanopyRadius(hNorm) * (0.86 + rand() * 0.16);
      const s = (0.24 + rand() * 0.18) * (1 - hNorm * 0.35);
      const entry = { pos: [Math.cos(angle) * radius, y, Math.sin(angle) * radius] as [number, number, number], s };

      const bucket = i % 3;
      if (bucket === 0) g.push(entry);
      else if (bucket === 1) r.push(entry);
      else c.push(entry);
    }

    return { goldList: g, redList: r, champList: c };
  }, []);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const fill = (mesh: THREE.InstancedMesh | null, list: { pos: [number, number, number]; s: number }[]) => {
      if (!mesh) return;
      list.forEach((item, i) => {
        dummy.position.set(item.pos[0], item.pos[1], item.pos[2]);
        dummy.scale.set(item.s, item.s, item.s);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    };
    fill(goldRef.current, goldList);
    fill(redRef.current, redList);
    fill(champRef.current, champList);
  }, [goldList, redList, champList]);

  return (
    <group>
      <instancedMesh ref={goldRef} args={[undefined, undefined, goldList.length]} castShadow>
        <sphereGeometry args={[1, 14, 14]} />
        <meshStandardMaterial
          color={spec.baubleA}
          metalness={0.86}
          roughness={0.18}
          emissive={spec.baubleAEmissive}
          emissiveIntensity={0.32}
        />
      </instancedMesh>
      <instancedMesh ref={redRef} args={[undefined, undefined, redList.length]} castShadow>
        <sphereGeometry args={[1, 14, 14]} />
        <meshStandardMaterial
          color={spec.baubleB}
          metalness={0.65}
          roughness={0.16}
          emissive={spec.baubleBEmissive}
          emissiveIntensity={0.28}
        />
      </instancedMesh>
      <instancedMesh ref={champRef} args={[undefined, undefined, champList.length]}>
        <sphereGeometry args={[1, 12, 12]} />
        <meshStandardMaterial
          color={spec.baubleC}
          metalness={0.82}
          roughness={0.14}
          emissive={spec.baubleCEmissive}
          emissiveIntensity={0.35}
        />
      </instancedMesh>
    </group>
  );
};

/**
 * 2,600 颗 Alpha 安全焦外圣诞灯串 + 魔法爆发星尘旋涡（随树装实时换色）
 */
const HeroFairyLightsAndMagic = ({ magicActive, spec }: { magicActive: boolean; spec: TreeThemeSpec }) => {
  const bokehTex = useMemo(() => createBokehGlowTexture(), []);
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const progressRef = useRef(0);

  const { positions, burstPositions, attrs } = useMemo(() => {
    let seed = 4455667;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const count = 2600;
    const pos = new Float32Array(count * 3);
    const burst = new Float32Array(count * 3);
    const attr = new Float32Array(count * 4); // x: size, y: freq, z: phase, w: isSwirlMote (0/1)

    const wraps = 16;
    for (let i = 0; i < count; i++) {
      const frac = i / count;
      const hNorm = Math.pow(frac, 0.86) * 0.96;
      const angle = frac * Math.PI * 2 * wraps + (rand() - 0.5) * 0.42;
      const sag = Math.sin(angle * 7) * 0.24;
      const y = 1.35 + hNorm * (TREE_HEIGHT - 2.1) + sag + (rand() - 0.5) * 0.35;
      const r = getCanopyRadius(hNorm) * (0.82 + rand() * 0.23);

      const bx = Math.cos(angle) * r;
      const bz = Math.sin(angle) * r;
      pos[i * 3] = bx;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = bz;

      // 约 38% 化作环绕广场翩跹飞舞的魔法星尘，其余 62% 稳稳留在冷杉枝头温暖闪烁
      const isSwirl = i % 5 < 2 ? 1 : 0;
      if (isSwirl) {
        const swirlR = 8.5 + rand() * 14.5;
        const swirlAngle = angle + (rand() - 0.5) * 1.4;
        burst[i * 3] = Math.cos(swirlAngle) * swirlR;
        burst[i * 3 + 1] = 2.0 + rand() * 21.0;
        burst[i * 3 + 2] = Math.sin(swirlAngle) * swirlR;
      } else {
        burst[i * 3] = bx;
        burst[i * 3 + 1] = y;
        burst[i * 3 + 2] = bz;
      }

      attr[i * 4] = 0.62 + rand() * 0.85;
      attr[i * 4 + 1] = 1.2 + rand() * 2.8;
      attr[i * 4 + 2] = rand() * Math.PI * 2;
      attr[i * 4 + 3] = isSwirl;
    }

    return { positions: pos, burstPositions: burst, attrs: attr };
  }, []);

  const fairyMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        // Alpha 零写入加色混合：绝不会在半浮点后处理中出现黑心或脏边！
        blending: THREE.CustomBlending,
        blendEquation: THREE.AddEquation,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneFactor,
        blendEquationAlpha: THREE.AddEquation,
        blendSrcAlpha: THREE.ZeroFactor,
        blendDstAlpha: THREE.OneFactor,
        toneMapped: false,
        uniforms: {
          uTime: { value: 0 },
          uMagic: { value: 0 },
          uMap: { value: bokehTex },
          uColorA: { value: new THREE.Vector3(...spec.lightA) },
          uColorB: { value: new THREE.Vector3(...spec.lightB) },
        },
        vertexShader: `
          uniform float uTime;
          uniform float uMagic;
          attribute vec3 aBurstPos;
          attribute vec4 aAttr;
          varying float vTwinkle;
          varying float vWarm;
          varying float vMagicFlag;

          void main() {
            float m = smoothstep(0.0, 1.0, uMagic);
            vec3 p = mix(position, aBurstPos, m);

            if (aAttr.w > 0.5 && m > 0.001) {
              float spin = uTime * (0.45 + 0.15 * fract(aAttr.z)) * m;
              float cs = cos(spin);
              float sn = sin(spin);
              p.xz = mat2(cs, -sn, sn, cs) * p.xz;
              p.y += sin(uTime * 1.6 + aAttr.z) * 0.75 * m;
            }

            vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
            float twinkle = 0.72 + 0.28 * sin(uTime * aAttr.y + aAttr.z);
            vTwinkle = twinkle;
            vWarm = fract(aAttr.z * 0.71);
            vMagicFlag = aAttr.w * m;

            float dist = max(5.0, -mvPosition.z);
            float sizeBoost = 1.0 + vMagicFlag * 0.48;
            gl_PointSize = clamp((132.0 * aAttr.x * sizeBoost * (0.9 + 0.15 * twinkle)) / dist, 2.8, 30.0);
            gl_Position = projectionMatrix * mvPosition;
          }
        `,
        fragmentShader: `
          uniform sampler2D uMap;
          uniform vec3 uColorA;
          uniform vec3 uColorB;
          varying float vTwinkle;
          varying float vWarm;
          varying float vMagicFlag;

          void main() {
            vec4 tex = texture2D(uMap, gl_PointCoord);
            if (tex.a < 0.01) discard;
            vec3 goldTint = mix(uColorA, uColorB, vWarm);
            vec3 magicTint = mix(goldTint, vec3(0.74, 0.94, 1.0), vMagicFlag * 0.35);
            float strength = tex.a * (0.76 + 0.28 * vTwinkle);
            vec3 finalColor = clamp(tex.rgb * magicTint * strength * 1.08, 0.0, 1.48);
            gl_FragColor = vec4(finalColor, 0.0);
          }
        `,
      }),
    [bokehTex]
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    progressRef.current = THREE.MathUtils.damp(progressRef.current, magicActive ? 1 : 0, 2.2, dt);
    if (matRef.current) {
      matRef.current.uniforms.uTime.value = state.clock.elapsedTime;
      matRef.current.uniforms.uMagic.value = progressRef.current;
      matRef.current.uniforms.uColorA.value.lerp(new THREE.Vector3(...spec.lightA), 0.12);
      matRef.current.uniforms.uColorB.value.lerp(new THREE.Vector3(...spec.lightB), 0.12);
    }
  });

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-aBurstPos" args={[burstPositions, 3]} />
        <bufferAttribute attach="attributes-aAttr" args={[attrs, 4]} />
      </bufferGeometry>
      <primitive object={fairyMat} ref={matRef} attach="material" />
    </points>
  );
};

/**
 * 48 支环绕巨型圣诞树悬浮摇曳的霍格沃茨魔法圣诞蜡烛（带 Magic Burst 环绕起舞效果）
 */
const FloatingTreeCandles = ({ magicActive }: { magicActive: boolean }) => {
  const waxRef = useRef<THREE.InstancedMesh>(null);
  const flameRef = useRef<THREE.InstancedMesh>(null);
  const magicLerpRef = useRef(0);

  const candles = useMemo(() => {
    let seed = 73591;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const count = 48;
    return new Array(count).fill(0).map((_, i) => {
      const hNorm = 0.08 + (i / count) * 0.84;
      const y = 2.0 + hNorm * (TREE_HEIGHT - 3.0);
      const angle = i * 2.39996 + rand() * 0.35; // 黄金角均匀分布
      const baseR = getCanopyRadius(hNorm) + 0.55 + rand() * 0.95;
      const burstR = baseR + 4.5 + rand() * 7.5;
      return {
        y,
        angle,
        baseR,
        burstR,
        height: 0.52 + rand() * 0.36,
        phase: rand() * Math.PI * 2,
        speed: 0.9 + rand() * 0.7,
      };
    });
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);
    magicLerpRef.current = THREE.MathUtils.damp(magicLerpRef.current, magicActive ? 1 : 0, 2.0, dt);
    const m = magicLerpRef.current;

    if (!waxRef.current || !flameRef.current) return;

    candles.forEach((c, i) => {
      const r = THREE.MathUtils.lerp(c.baseR, c.burstR, m);
      const ang = c.angle + t * (0.06 + m * 0.38);
      const bob = Math.sin(t * c.speed + c.phase) * (0.28 + m * 0.55);
      const x = Math.cos(ang) * r;
      const z = Math.sin(ang) * r;
      const y = c.y + bob;

      dummy.position.set(x, y, z);
      dummy.rotation.set(0, 0, Math.sin(t * 0.8 + c.phase) * 0.04);
      dummy.scale.set(1, c.height, 1);
      dummy.updateMatrix();
      waxRef.current!.setMatrixAt(i, dummy.matrix);

      const flicker = 0.88 + Math.sin(t * 9.5 + c.phase * 3.1) * 0.16;
      dummy.position.set(x, y + c.height * 0.5 + 0.11, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(0.85, flicker, 0.85);
      dummy.updateMatrix();
      flameRef.current!.setMatrixAt(i, dummy.matrix);
    });

    waxRef.current.instanceMatrix.needsUpdate = true;
    flameRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh ref={waxRef} args={[undefined, undefined, candles.length]}>
        <cylinderGeometry args={[0.055, 0.062, 1.0, 8]} />
        <meshStandardMaterial color="#f8f0dc" roughness={0.65} emissive="#ffdfa0" emissiveIntensity={0.22} />
      </instancedMesh>
      <instancedMesh ref={flameRef} args={[undefined, undefined, candles.length]}>
        <coneGeometry args={[0.065, 0.24, 7]} />
        <meshStandardMaterial
          color="#fff4c4"
          emissive="#ffae32"
          emissiveIntensity={2.6}
          toneMapped={false}
        />
      </instancedMesh>
    </group>
  );
};

/**
 * 精雕立体八芒星树顶金星（自定义纯数学高斯星辉着色器，绝无硬边大圆盘！）
 */
const HeroStarTopper = ({ magicActive, spec }: { magicActive: boolean; spec: TreeThemeSpec }) => {
  const groupRef = useRef<THREE.Group>(null);
  const haloMatRef = useRef<THREE.ShaderMaterial>(null);

  // 构建 3D 刻面立体的八芒圣诞星几何体
  const starGeo = useMemo(() => {
    const positions: number[] = [];
    const normals: number[] = [];
    const pts = 8;
    const depth = 0.42;

    const pushTri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => {
      const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
      positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      normals.push(n.x, n.y, n.z, n.x, n.y, n.z, n.x, n.y, n.z);
    };

    const frontApex = new THREE.Vector3(0, 0, depth);
    const backApex = new THREE.Vector3(0, 0, -depth);

    const ring: THREE.Vector3[] = [];
    for (let i = 0; i < pts * 2; i++) {
      const ang = (i / (pts * 2)) * Math.PI * 2 + Math.PI / 2;
      const isOuter = i % 2 === 0;
      const isCardinal = i % 4 === 0;
      const r = isOuter ? (isCardinal ? 1.82 : 1.28) : 0.44;
      ring.push(new THREE.Vector3(Math.cos(ang) * r, Math.sin(ang) * r, 0));
    }

    for (let i = 0; i < ring.length; i++) {
      const p1 = ring[i];
      const p2 = ring[(i + 1) % ring.length];
      pushTri(frontApex, p1, p2);
      pushTri(backApex, p2, p1);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    return geo;
  }, []);

  // 优雅克制的十字星芒+高斯柔光广告牌着色器（Alpha 零写入 + 严格中心衰减，彻底消灭圆盘硬边）
  const haloMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        blending: THREE.CustomBlending,
        blendEquation: THREE.AddEquation,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneFactor,
        blendEquationAlpha: THREE.AddEquation,
        blendSrcAlpha: THREE.ZeroFactor,
        blendDstAlpha: THREE.OneFactor,
        uniforms: {
          uHaloColor: { value: new THREE.Vector3(...spec.haloColor) },
        },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            vec4 mvCenter = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
            vec2 sc = vec2(
              length(vec3(modelMatrix[0].x, modelMatrix[0].y, modelMatrix[0].z)),
              length(vec3(modelMatrix[1].x, modelMatrix[1].y, modelMatrix[1].z))
            );
            mvCenter.xy += position.xy * sc;
            gl_Position = projectionMatrix * mvCenter;
          }
        `,
        fragmentShader: `
          uniform vec3 uHaloColor;
          varying vec2 vUv;
          void main() {
            vec2 p = vUv * 2.0 - 1.0;
            float r = length(p);
            if (r > 1.0) discard;
            float radial = exp(-r * r * 10.5) * 0.62;
            float rayH = exp(-abs(p.y) * 20.0) * exp(-abs(p.x) * 3.2) * 0.42;
            float rayV = exp(-abs(p.x) * 20.0) * exp(-abs(p.y) * 3.2) * 0.42;
            float fadeEdge = smoothstep(1.0, 0.45, r);
            float intensity = (radial + rayH + rayV) * fadeEdge;
            vec3 col = clamp(uHaloColor * intensity, 0.0, 1.15);
            gl_FragColor = vec4(col, 0.0);
          }
        `,
      }),
    []
  );

  useFrame((state, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * (magicActive ? 1.25 : 0.36);
      const pulse = 1 + Math.sin(state.clock.elapsedTime * 2.2) * 0.04;
      groupRef.current.scale.setScalar(pulse);
    }
    if (haloMatRef.current) {
      haloMatRef.current.uniforms.uHaloColor.value.lerp(new THREE.Vector3(...spec.haloColor), 0.12);
    }
  });

  return (
    <group position={[0, TREE_HEIGHT + 1.15, 0]}>
      <group ref={groupRef}>
        <mesh geometry={starGeo}>
          <meshStandardMaterial
            color={spec.starColor}
            metalness={0.82}
            roughness={0.16}
            emissive={spec.starEmissive}
            emissiveIntensity={1.5}
            toneMapped={false}
          />
        </mesh>
      </group>
      {/* 细腻克制的十字星辉 */}
      <mesh scale={[4.8, 4.8, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={haloMat} ref={haloMatRef} attach="material" />
      </mesh>
    </group>
  );
};

/**
 * 圣诞树树冠新增立体节日挂饰：发光雪花、金色小铃铛与红白拐杖糖（InstancedMesh 零负担）
 */
const HeroFestiveOrnaments = () => {
  const bellRef = useRef<THREE.InstancedMesh>(null);
  const flakeRef = useRef<THREE.InstancedMesh>(null);
  const caneRef = useRef<THREE.InstancedMesh>(null);

  const items = useMemo(() => {
    let s = 314159;
    const rand = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
    const bells: { p: [number, number, number]; ry: number }[] = [];
    const flakes: { p: [number, number, number]; ry: number }[] = [];
    const canes: { p: [number, number, number]; ry: number }[] = [];
    for (let i = 0; i < 108; i++) {
      const hNorm = 0.08 + rand() * 0.78;
      const y = 1.6 + hNorm * (TREE_HEIGHT - 2.6);
      const r = getCanopyRadius(hNorm) * (0.94 + rand() * 0.08);
      const a = rand() * Math.PI * 2;
      const entry = { p: [Math.cos(a) * r, y, Math.sin(a) * r] as [number, number, number], ry: -a };
      if (i % 3 === 0) bells.push(entry);
      else if (i % 3 === 1) flakes.push(entry);
      else canes.push(entry);
    }
    return { bells, flakes, canes };
  }, []);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    items.bells.forEach((it, i) => {
      dummy.position.set(...it.p);
      dummy.rotation.set(0.15, it.ry, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      bellRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (bellRef.current) bellRef.current.instanceMatrix.needsUpdate = true;

    items.flakes.forEach((it, i) => {
      dummy.position.set(...it.p);
      dummy.rotation.set(0, it.ry, Math.PI / 4);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      flakeRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (flakeRef.current) flakeRef.current.instanceMatrix.needsUpdate = true;

    items.canes.forEach((it, i) => {
      dummy.position.set(...it.p);
      dummy.rotation.set(0, it.ry, 0.25);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      caneRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (caneRef.current) caneRef.current.instanceMatrix.needsUpdate = true;
  }, [items]);

  return (
    <group>
      {/* 36 枚发光圣诞金铃铛 */}
      <instancedMesh ref={bellRef} args={[undefined, undefined, items.bells.length]}>
        <coneGeometry args={[0.2, 0.34, 10]} />
        <meshStandardMaterial
          color="#ffe07a"
          emissive="#ffae2e"
          emissiveIntensity={1.25}
          metalness={0.85}
          roughness={0.2}
          toneMapped={false}
        />
      </instancedMesh>
      {/* 36 枚发光冰晶八面雪花挂饰 */}
      <instancedMesh ref={flakeRef} args={[undefined, undefined, items.flakes.length]}>
        <octahedronGeometry args={[0.22, 0]} />
        <meshStandardMaterial
          color="#e8f9ff"
          emissive="#8ee8ff"
          emissiveIntensity={1.6}
          roughness={0.18}
          toneMapped={false}
        />
      </instancedMesh>
      {/* 36 根红白节日糖果拐杖 */}
      <instancedMesh ref={caneRef} args={[undefined, undefined, items.canes.length]}>
        <capsuleGeometry args={[0.065, 0.42, 6, 8]} />
        <meshStandardMaterial color="#e02234" emissive="#660812" emissiveIntensity={0.35} roughness={0.32} />
      </instancedMesh>
    </group>
  );
};

/**
 * 圣诞树螺旋升腾「星光魔法波浪」（点击环树蒸汽小火车或树顶金星即可触发！）
 */
const TreeSpiralLightWave = ({ trigger }: { trigger: number }) => {
  const waveGroupRef = useRef<THREE.Group>(null);
  const progressRef = useRef(2);
  const lastTriggerRef = useRef(trigger);

  useFrame((_, delta) => {
    if (trigger !== lastTriggerRef.current) {
      lastTriggerRef.current = trigger;
      progressRef.current = 0;
    }
    if (!waveGroupRef.current) return;
    if (progressRef.current >= 1.15) {
      waveGroupRef.current.visible = false;
      return;
    }
    waveGroupRef.current.visible = true;
    progressRef.current += Math.min(delta, 0.05) * 0.42;
    const p = progressRef.current;

    waveGroupRef.current.children.forEach((child, idx) => {
      const t = THREE.MathUtils.clamp(p - idx * 0.014, 0, 1);
      const y = 1.0 + t * (TREE_HEIGHT + 0.2);
      const r = getCanopyRadius(t) * 1.04 + 0.35;
      const a = t * Math.PI * 10 + idx * 0.22;
      child.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      const fade = Math.sin(t * Math.PI);
      child.scale.setScalar(Math.max(0.001, fade * (idx < 6 ? 1.5 : 0.9)));
    });
  });

  return (
    <group ref={waveGroupRef} visible={false}>
      {Array.from({ length: 24 }).map((_, i) => (
        <mesh key={i}>
          <octahedronGeometry args={[0.28, 0]} />
          <meshStandardMaterial
            color={i % 2 === 0 ? '#fff6cc' : '#ff98c0'}
            emissive={i % 2 === 0 ? '#ffc442' : '#ff4e92'}
            emissiveIntensity={3.6}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
};

/**
 * 全新高清仿真霍格莫德广场中央巨型雪覆苏格兰冷杉圣诞树：
 * - 18 层自然下垂弯曲覆雪针叶枝轮（AAA Bent Normals）
 * - 3 条螺旋垂坠深红丝绒缎带 + 276 枚主题玻璃挂球 + 108 枚立体金铃/雪花/拐杖糖挂饰
 * - 2,600 颗 Alpha 安全暖金焦外灯串 + Magic Burst 魔法星尘旋涡 + 互动螺旋星光波浪
 * - 48 支霍格沃茨悬浮魔法蜡烛 + 可点击刻面立体八芒金星树顶
 */
export const ChristmasTree = ({
  state,
  theme = 'emerald',
  position = [0, 1.58, 0],
  lightWaveTrigger = 0,
  onTriggerLightWave,
}: {
  state: 'CHAOS' | 'FORMED';
  theme?: TreeThemeId;
  position?: [number, number, number];
  lightWaveTrigger?: number;
  onTriggerLightWave?: () => void;
}) => {
  const spec = useMemo(
    () => TREE_THEMES.find((t) => t.id === theme) ?? TREE_THEMES[0],
    [theme]
  );
  const branchTex = useMemo(() => createSnowyPineBranchTexture(), []);
  const barkPBR = useMemo(() => createTimberWoodPBR(2, 8), []);
  const canopyGeo = useMemo(() => buildHeroChristmasTreeCanopy(), []);

  const ribbons = useMemo(
    () => [
      buildVelvetRibbonGeometry(0, 3.2, 0.62, 0.14),
      buildVelvetRibbonGeometry((Math.PI * 2) / 3, 3.2, 0.56, 0.18),
      buildVelvetRibbonGeometry((Math.PI * 4) / 3, 3.1, 0.52, 0.15),
    ],
    []
  );

  const magicActive = state === 'CHAOS';

  return (
    <group position={position}>
      {/* 1. 扎实深嵌花坛的粗糙树皮巨型主干 */}
      <mesh position={[0, TREE_HEIGHT * 0.46, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.26, 0.95, TREE_HEIGHT * 0.96, 12]} />
        <meshStandardMaterial
          map={barkPBR.map}
          normalMap={barkPBR.normalMap}
          roughnessMap={barkPBR.roughnessMap}
          roughness={0.94}
        />
      </mesh>

      {/* 2. 防透光内芯（随树装换色） */}
      <mesh position={[0, TREE_HEIGHT * 0.48 + 0.6, 0]} receiveShadow>
        <coneGeometry args={[BASE_RADIUS * 0.62, TREE_HEIGHT * 0.9, 18]} />
        <meshStandardMaterial color={spec.coreColor} roughness={0.95} />
      </mesh>

      {/* 3. 18 层高清雪覆冷杉枝轮树冠 */}
      <mesh geometry={canopyGeo} castShadow receiveShadow>
        <meshStandardMaterial
          map={branchTex}
          alphaTest={0.34}
          side={THREE.DoubleSide}
          roughness={0.84}
          metalness={0.02}
          color={spec.canopyTint}
        />
      </mesh>

      {/* 4. 三条螺旋垂坠丝绒缎带 */}
      {ribbons.map((geo, idx) => (
        <mesh key={idx} geometry={geo} castShadow receiveShadow>
          <meshStandardMaterial
            color={spec.ribbonColor}
            roughness={0.48}
            metalness={0.22}
            emissive={spec.ribbonEmissive}
            emissiveIntensity={0.28}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}

      {/* 5. 276 枚主题玻璃挂球 + 108 枚立体金铃/冰晶雪花/拐杖糖 */}
      <HeroTreeBaubles spec={spec} />
      <HeroFestiveOrnaments />

      {/* 6. 2,600 颗主题焦外灯串、魔法星尘旋涡与互动螺旋星光波浪 */}
      <HeroFairyLightsAndMagic magicActive={magicActive} spec={spec} />
      <TreeSpiralLightWave trigger={lightWaveTrigger} />

      {/* 7. 48 支环绕树冠的悬浮魔法圣诞蜡烛 */}
      <FloatingTreeCandles magicActive={magicActive} />

      {/* 8. 刻面立体八芒圣诞星树顶（点击触发螺旋星光波浪！） */}
      <group
        onClick={(e) => {
          if (!onTriggerLightWave) return;
          e.stopPropagation();
          onTriggerLightWave();
        }}
        onPointerOver={() => {
          if (onTriggerLightWave) document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        <HeroStarTopper magicActive={magicActive} spec={spec} />
      </group>
    </group>
  );
};
