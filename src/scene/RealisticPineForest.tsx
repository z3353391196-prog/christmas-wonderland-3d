import { useMemo, useRef, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  createSnowyPineBranchTexture,
  createTimberWoodPBR,
  createBokehGlowTexture,
} from './pbrTextures';

export interface PineInstance {
  x: number;
  y?: number;
  z: number;
  scale: number;
  rotY: number;
  lit?: boolean;
  tiltX?: number;
  tiltZ?: number;
}

/**
 * 构建单棵高精度覆雪冷杉的合并树枝几何体：
 * - 7 层自然下垂弯曲枝轮 + 顶梢交叉冠枝
 * - 使用 AAA 级植被 Bent Normals（法线按树冠球面外展），消除面片生硬明暗接缝
 */
function buildRealisticPineCanopyGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  let vertexOffset = 0;

  const pushCurvedBranch = (
    yBase: number,
    angleY: number,
    length: number,
    width: number,
    droop: number,
    roll: number
  ) => {
    // 3x2 弯曲松枝网格（沿长度方向自然重力下垂，横向微拱）
    const segLen = 3;
    const segWid = 2;
    const cosA = Math.cos(angleY);
    const sinA = Math.sin(angleY);

    for (let il = 0; il <= segLen; il++) {
      const v = il / segLen; // 0 = 枝根靠近树干, 1 = 枝梢外端
      const dist = 0.14 + v * length;
      // 模拟被积雪压弯的自然抛物线下垂
      const yCurve = yBase + 0.35 * v - droop * v * v;

      for (let iw = 0; iw <= segWid; iw++) {
        const u = iw / segWid; // 0..1
        const lateral = (u - 0.5) * width * (0.55 + 0.45 * Math.sin(v * Math.PI));
        // 横向轻微向上卷曲 + 侧倾，避免死板水平
        const archY = -Math.abs(u - 0.5) * 0.24 + lateral * Math.sin(roll);

        const lx = dist;
        const ly = yCurve + archY;
        const lz = lateral * Math.cos(roll);

        // 绕 Y 轴旋转到枝条朝向
        const wx = lx * cosA - lz * sinA;
        const wz = lx * sinA + lz * cosA;
        const wy = ly;

        positions.push(wx, wy, wz);

        // Bent normal：指向树冠外部偏上，获得极其柔顺立体的暖光/月光过渡
        const nx = wx * 0.72;
        const ny = (wy - 3.0) * 0.28 + 1.45;
        const nz = wz * 0.72;
        const nLen = Math.hypot(nx, ny, nz) || 1;
        normals.push(nx / nLen, ny / nLen, nz / nLen);

        // UV 映射：枝根在贴图底部 (v=0 -> uvY=0)，枝梢在贴图顶部 (v=1 -> uvY=1)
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

  // 7 层丰满交错的冷杉枝轮
  const tiers = [
    { y: 1.55, count: 9, len: 3.15, wid: 2.35, droop: 1.05 },
    { y: 2.65, count: 8, len: 2.8, wid: 2.15, droop: 0.92 },
    { y: 3.75, count: 8, len: 2.42, wid: 1.92, droop: 0.78 },
    { y: 4.85, count: 7, len: 2.02, wid: 1.68, droop: 0.65 },
    { y: 5.9, count: 6, len: 1.62, wid: 1.42, droop: 0.5 },
    { y: 6.95, count: 6, len: 1.2, wid: 1.15, droop: 0.35 },
    { y: 7.9, count: 5, len: 0.82, wid: 0.85, droop: 0.18 },
  ];

  tiers.forEach((tier, tIdx) => {
    const phase = tIdx * 0.67;
    for (let i = 0; i < tier.count; i++) {
      const a = phase + (i / tier.count) * Math.PI * 2 + ((i % 2) - 0.5) * 0.16;
      const lenJitter = tier.len * (0.9 + ((i * 37 + tIdx * 17) % 10) * 0.024);
      const roll = ((i % 3) - 1) * 0.16;
      pushCurvedBranch(tier.y + (i % 2) * 0.16, a, lenJitter, tier.wid, tier.droop, roll);
    }
  });

  // 树顶 3 片垂直交叉尖梢松枝
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI;
    const cosA = Math.cos(a);
    const sinA = Math.sin(a);
    const w = 0.72;
    const y0 = 7.7;
    const y1 = 9.55;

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
 * 高清仿真覆雪冷杉林 + 沿真实树枝垂坠的暖金色单反焦外灯海系统
 */
export const RealisticPineForest = ({
  instances,
  lightsPerLitTree = 165,
}: {
  instances: PineInstance[];
  lightsPerLitTree?: number;
}) => {
  const branchTex = useMemo(() => createSnowyPineBranchTexture(), []);
  const barkPBR = useMemo(() => createTimberWoodPBR(1, 4), []);
  const bokehTex = useMemo(() => createBokehGlowTexture(), []);
  const canopyGeo = useMemo(() => buildRealisticPineCanopyGeometry(), []);

  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const canopyRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    instances.forEach((t, i) => {
      const baseY = t.y ?? 0;
      dummy.position.set(t.x, baseY, t.z);
      dummy.rotation.set(t.tiltX ?? 0, t.rotY, t.tiltZ ?? 0);
      dummy.scale.set(t.scale, t.scale, t.scale);
      dummy.updateMatrix();
      trunkRef.current?.setMatrixAt(i, dummy.matrix);
      canopyRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (trunkRef.current) trunkRef.current.instanceMatrix.needsUpdate = true;
    if (canopyRef.current) canopyRef.current.instanceMatrix.needsUpdate = true;
  }, [instances]);

  // 为标记 lit 的近路冷杉沿真实枝轮生成数千颗暖金灯串（使用单反软焦外 Bokeh 纹理彻底消灭黑环）
  const fairyMatRef = useRef<THREE.ShaderMaterial>(null);
  const { fairyPos, fairyAttr } = useMemo(() => {
    const litTrees = instances.filter((t) => t.lit);
    if (litTrees.length === 0) {
      return { fairyPos: new Float32Array(0), fairyAttr: new Float32Array(0) };
    }

    let seed = 880123;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const total = litTrees.length * lightsPerLitTree;
    const pos = new Float32Array(total * 3);
    const attr = new Float32Array(total * 3);

    let idx = 0;
    litTrees.forEach((t) => {
      const baseY = t.y ?? 0;
      // 模拟真实灯串沿树枝一圈圈螺旋垂坠缠绕
      const wraps = 6.5;
      for (let k = 0; k < lightsPerLitTree; k++) {
        const frac = k / lightsPerLitTree;
        const hNorm = Math.pow(frac, 0.85);
        const angle = frac * Math.PI * 2 * wraps + t.rotY + (rand() - 0.5) * 0.45;
        // 悬链线微垂 + 枝梢起伏
        const sag = Math.sin(angle * 7) * 0.22;
        const localY = (1.35 + hNorm * 7.25 + sag + (rand() - 0.5) * 0.45) * t.scale;
        const maxR = (3.18 * (1 - hNorm * 0.82) + 0.24) * t.scale;
        const r = maxR * (0.72 + rand() * 0.34);

        pos[idx * 3] = t.x + Math.cos(angle) * r;
        pos[idx * 3 + 1] = baseY + localY;
        pos[idx * 3 + 2] = t.z + Math.sin(angle) * r;

        attr[idx * 3] = 0.72 + rand() * 0.95; // 点大小系数
        attr[idx * 3 + 1] = 1.1 + rand() * 2.6; // 柔和呼吸频率
        attr[idx * 3 + 2] = rand() * Math.PI * 2; // 相位 & 色温微差
        idx++;
      }
    });

    return { fairyPos: pos, fairyAttr: attr };
  }, [instances, lightsPerLitTree]);

  const fairyMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      // 仅对 RGB 做柔和加法，Alpha 通道零污染，彻底杜绝半浮点缓冲溢出与黑心环伪影！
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
        uMap: { value: bokehTex },
      },
      vertexShader: `
        uniform float uTime;
        attribute vec3 aAttr;
        varying float vAlpha;
        varying float vWarm;
        void main() {
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          float twinkle = 0.72 + 0.28 * sin(uTime * aAttr.y + aAttr.z);
          vAlpha = twinkle;
          vWarm = fract(aAttr.z * 0.53);
          float dist = max(4.0, -mvPosition.z);
          gl_PointSize = clamp((135.0 * aAttr.x * (0.88 + 0.16 * twinkle)) / dist, 3.0, 34.0);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        varying float vAlpha;
        varying float vWarm;
        void main() {
          vec4 tex = texture2D(uMap, gl_PointCoord);
          if (tex.a < 0.01) discard;
          vec3 tint = mix(vec3(1.0, 0.76, 0.32), vec3(1.0, 0.93, 0.72), vWarm);
          float strength = tex.a * (0.78 + 0.26 * vAlpha);
          // 预乘柔和输出且严格上限钳制，确保中心永远暖白实心
          vec3 finalColor = clamp(tex.rgb * tint * strength * 1.18, 0.0, 1.65);
          gl_FragColor = vec4(finalColor, 0.0);
        }
      `,
    });
  }, [bokehTex]);

  useFrame((state) => {
    if (fairyMatRef.current) {
      fairyMatRef.current.uniforms.uTime.value = state.clock.elapsedTime;
    }
  });

  const trunkGeo = useMemo(() => {
    const geo = new THREE.CylinderGeometry(0.11, 0.36, 8.2, 8);
    geo.translate(0, 4.1, 0);
    return geo;
  }, []);

  return (
    <group>
      {/* 真实粗糙树皮树干 */}
      <instancedMesh ref={trunkRef} args={[trunkGeo, undefined, instances.length]} castShadow receiveShadow>
        <meshStandardMaterial
          map={barkPBR.map}
          normalMap={barkPBR.normalMap}
          roughnessMap={barkPBR.roughnessMap}
          roughness={0.94}
        />
      </instancedMesh>

      {/* 多层立体自然下垂覆雪松针树冠 */}
      <instancedMesh ref={canopyRef} args={[canopyGeo, undefined, instances.length]} castShadow receiveShadow>
        <meshStandardMaterial
          map={branchTex}
          alphaTest={0.36}
          side={THREE.DoubleSide}
          roughness={0.86}
          metalness={0.02}
          color="#d2e0ec"
        />
      </instancedMesh>

      {/* 沿树枝缠绕垂坠的暖金色焦外灯海 */}
      {fairyPos.length > 0 && (
        <points>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[fairyPos, 3]} />
            <bufferAttribute attach="attributes-aAttr" args={[fairyAttr, 3]} />
          </bufferGeometry>
          <primitive object={fairyMaterial} ref={fairyMatRef} attach="material" />
        </points>
      )}
    </group>
  );
};
