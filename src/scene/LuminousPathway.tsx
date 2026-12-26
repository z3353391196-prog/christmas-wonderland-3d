import { useMemo, useRef, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createWetCobblestonePBR, createSnowPBR, createMasonryStonePBR } from './pbrTextures';
import { RealisticPineForest, type PineInstance } from './RealisticPineForest';
import { playerLiveState } from './collisionWorld';
import { audioEngine } from '../utils/audioEngine';

export const PATH_START_Z = 84;
export const PATH_END_Z = 21;
export const PATH_HALF_WIDTH = 3.7;

/**
 * 公共路径中心线函数：z=21 处无缝归零汇入霍格莫德广场正门
 */
export function getPathCenterX(z: number): number {
  const t = Math.max(0, (z - PATH_END_Z) / (PATH_START_Z - PATH_END_Z));
  return Math.sin(t * Math.PI * 1.2) * 3.8;
}

/**
 * 精雕维多利亚复古黑色锻铁路灯（镂空灯笼骨架 + 暖光灯芯 + 柔和体积丁达尔光锥）
 */
export const VictorianStreetlamp = ({
  position,
  withPointLight = false,
}: {
  position: [number, number, number];
  withPointLight?: boolean;
}) => {
  const glassMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const coreMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const spillMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const boostRef = useRef(0);
  const wasNearRef = useRef(false);

  // 电影级柔和体积暖光锥 Shader（边缘菲涅尔柔和淡出 + 走近感应呼吸提亮！）
  const coneMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uColor: { value: new THREE.Color('#ffbd58') },
          uBoost: { value: 0.0 },
        },
        vertexShader: `
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vViewDir;
          void main() {
            vUv = uv;
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vNormal = normalize(mat3(modelMatrix) * normal);
            vViewDir = normalize(cameraPosition - wp.xyz);
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          uniform float uBoost;
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vViewDir;
          void main() {
            float verticalFade = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
            float rim = pow(max(abs(dot(vNormal, vViewDir)), 1e-4), 1.65);
            float alpha = verticalFade * rim * (0.14 + uBoost * 0.16);
            gl_FragColor = vec4(uColor, alpha);
          }
        `,
      }),
    []
  );

  // 探索模式走近路灯（< 11.5m）时自动感应提亮连锁反应（零额外 pointLight，仅动态增强灯芯、光锥与雪地光晕！）
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const dist = playerLiveState.active
      ? Math.hypot(playerLiveState.x - position[0], playerLiveState.z - position[2])
      : 999;
    const isNear = dist < 11.5;
    if (isNear && !wasNearRef.current) {
      audioEngine.playLampSparkle();
    }
    wasNearRef.current = isNear;
    const target = isNear ? 1 : 0;
    boostRef.current = THREE.MathUtils.damp(boostRef.current, target, isNear ? 4.2 : 1.6, dt);
    const b = boostRef.current;
    coneMaterial.uniforms.uBoost.value = b;
    if (glassMatRef.current) {
      glassMatRef.current.emissiveIntensity = 2.25 + b * 1.9;
    }
    if (coreMatRef.current) {
      coreMatRef.current.emissiveIntensity = 5.2 + b * 3.0;
    }
    if (spillMatRef.current) {
      spillMatRef.current.opacity = 0.07 + b * 0.16;
    }
  });

  // 六角镂空铁艺灯笼的 6 根斜立柱
  const cageStruts = useMemo(() => {
    return new Array(6).fill(0).map((_, i) => {
      const a = (i / 6) * Math.PI * 2;
      return {
        x: Math.cos(a) * 0.27,
        z: Math.sin(a) * 0.27,
        rotY: -a,
      };
    });
  }, []);

  return (
    <group position={position}>
      {/* 八角多级铸铁雕花基座 */}
      <mesh position={[0, 0.16, 0]} castShadow>
        <cylinderGeometry args={[0.32, 0.42, 0.32, 8]} />
        <meshStandardMaterial color="#141820" roughness={0.48} metalness={0.82} />
      </mesh>
      <mesh position={[0, 0.56, 0]} castShadow>
        <cylinderGeometry args={[0.20, 0.30, 0.52, 8]} />
        <meshStandardMaterial color="#161b24" roughness={0.45} metalness={0.84} />
      </mesh>
      <mesh position={[0, 0.9, 0]}>
        <torusGeometry args={[0.21, 0.045, 8, 12]} />
        <meshStandardMaterial color="#1b212c" roughness={0.42} metalness={0.85} />
      </mesh>

      {/* 细长复古锻铁灯柱 */}
      <mesh position={[0, 2.75, 0]} castShadow>
        <cylinderGeometry args={[0.075, 0.145, 3.8, 10]} />
        <meshStandardMaterial color="#151a22" roughness={0.44} metalness={0.85} />
      </mesh>
      {/* 柱身装饰箍环 */}
      <mesh position={[0, 2.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.125, 0.032, 8, 12]} />
        <meshStandardMaterial color="#1d2430" roughness={0.4} metalness={0.85} />
      </mesh>

      {/* 经典维多利亚梯架横撑（挂灯梯用） */}
      <mesh position={[0, 4.32, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.032, 0.032, 0.92, 8]} />
        <meshStandardMaterial color="#151a22" roughness={0.44} metalness={0.85} />
      </mesh>
      <mesh position={[-0.46, 4.32, 0]}>
        <sphereGeometry args={[0.055, 8, 8]} />
        <meshStandardMaterial color="#1c222e" roughness={0.4} metalness={0.85} />
      </mesh>
      <mesh position={[0.46, 4.32, 0]}>
        <sphereGeometry args={[0.055, 8, 8]} />
        <meshStandardMaterial color="#1c222e" roughness={0.4} metalness={0.85} />
      </mesh>

      {/* 灯笼底部托盘 */}
      <mesh position={[0, 4.78, 0]}>
        <cylinderGeometry args={[0.28, 0.13, 0.18, 6]} />
        <meshStandardMaterial color="#13171f" roughness={0.42} metalness={0.86} />
      </mesh>

      {/* 内部高亮煤气灯芯 */}
      <mesh position={[0, 5.22, 0]}>
        <sphereGeometry args={[0.11, 12, 12]} />
        <meshStandardMaterial
          ref={coreMatRef}
          color="#fffaf0"
          emissive="#fff2c8"
          emissiveIntensity={5.2}
          toneMapped={false}
        />
      </mesh>

      {/* 温暖琥珀毛玻璃灯罩 */}
      <mesh position={[0, 5.22, 0]}>
        <cylinderGeometry args={[0.31, 0.22, 0.72, 6]} />
        <meshStandardMaterial
          ref={glassMatRef}
          color="#ffe6a8"
          emissive="#ffaa38"
          emissiveIntensity={2.25}
          transparent
          opacity={0.86}
          roughness={0.22}
          toneMapped={false}
        />
      </mesh>

      {/* 6 根实体铁艺灯笼棱骨 */}
      {cageStruts.map((s, idx) => (
        <mesh key={idx} position={[s.x, 5.22, s.z]} rotation={[0, s.rotY, -0.11]}>
          <cylinderGeometry args={[0.018, 0.018, 0.78, 5]} />
          <meshStandardMaterial color="#10141b" roughness={0.4} metalness={0.88} />
        </mesh>
      ))}

      {/* 顶盖、积雪层与哥特小尖针 */}
      <mesh position={[0, 5.74, 0]}>
        <coneGeometry args={[0.42, 0.36, 6]} />
        <meshStandardMaterial color="#12161e" roughness={0.45} metalness={0.86} />
      </mesh>
      <mesh position={[0, 5.83, 0]}>
        <coneGeometry args={[0.32, 0.22, 6]} />
        <meshStandardMaterial color="#dce6f7" roughness={0.82} />
      </mesh>
      <mesh position={[0, 6.06, 0]}>
        <cylinderGeometry args={[0.012, 0.032, 0.34, 6]} />
        <meshStandardMaterial color="#12161e" roughness={0.4} metalness={0.88} />
      </mesh>

      {/* 柔和体积暖光锥（模拟冬夜雾气中的路灯光晕） */}
      <mesh position={[0, 2.75, 0]} material={coneMaterial}>
        <cylinderGeometry args={[0.45, 3.2, 4.8, 18, 1, true]} />
      </mesh>

      {/* 地面暖光雪地溢光（走近感应渐亮，营造步步生灯感） */}
      <mesh position={[0, 0.11, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[3.4, 20]} />
        <meshBasicMaterial
          ref={spillMatRef}
          color="#ffbe5c"
          transparent
          opacity={0.07}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {withPointLight && (
        <pointLight
          position={[0, 5.15, 0]}
          color="#ffba5c"
          intensity={34}
          distance={24}
          decay={1.8}
        />
      )}
    </group>
  );
};

/**
 * 覆雪湿润鹅卵石微弯小路 + 起伏雪埂 + 石砌路缘石 + 真实覆雪冷杉暖金灯海 + 维多利亚路灯
 */
export const LuminousPathway = () => {
  const cobblePBR = useMemo(() => createWetCobblestonePBR(3, 24), []);
  const snowPBR = useMemo(() => createSnowPBR(16), []);
  const curbPBR = useMemo(() => createMasonryStonePBR(1, 1), []);

  // 1. 生成拱形湿润鹅卵石路面与两侧自然隆起的积雪雪埂（带细腻横截面弧度，非扁平纸带）
  const { roadGeometry, leftSnowBankGeo, rightSnowBankGeo } = useMemo(() => {
    const lengthSegs = 80;
    const widthSegs = 10;

    // 鹅卵石路面：中心微微拱起 0.09m，真实排水坡度，更好捕捉路灯镜面反光
    const buildCrownedRoad = () => {
      const positions: number[] = [];
      const uvs: number[] = [];
      const indices: number[] = [];

      for (let iz = 0; iz <= lengthSegs; iz++) {
        const tz = iz / lengthSegs;
        const z = PATH_END_Z + tz * (PATH_START_Z - PATH_END_Z);
        const cx = getPathCenterX(z);

        for (let ix = 0; ix <= widthSegs; ix++) {
          const tx = ix / widthSegs; // 0..1
          const localX = (tx - 0.5) * PATH_HALF_WIDTH * 2;
          const arch = Math.cos((tx - 0.5) * Math.PI) * 0.09;
          positions.push(cx + localX, 0.03 + arch, z);
          uvs.push(tx, tz);
        }
      }

      const stride = widthSegs + 1;
      for (let iz = 0; iz < lengthSegs; iz++) {
        for (let ix = 0; ix < widthSegs; ix++) {
          const a = iz * stride + ix;
          const b = a + 1;
          const c = a + stride;
          const d = c + 1;
          // 保证法线朝 +Y
          indices.push(a, c, b);
          indices.push(b, c, d);
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return geo;
    };

    // 路侧自然起伏蓬松雪埂（z=41 起向南延伸至入口林荫道，彻底让出 z=21..41 精品商业步行街与交叉路口！）
    const buildSnowBank = (side: -1 | 1) => {
      const positions: number[] = [];
      const uvs: number[] = [];
      const indices: number[] = [];
      const wSegs = 6;
      const bankWidth = 5.4;
      const bankStartZ = 41.5;

      for (let iz = 0; iz <= lengthSegs; iz++) {
        const tz = iz / lengthSegs;
        const z = bankStartZ + tz * (PATH_START_Z - bankStartZ);
        const cx = getPathCenterX(z);
        const driftWave = Math.sin(z * 0.34 + side * 1.4) * 0.16 + Math.cos(z * 0.72) * 0.08;
        const entryFade = THREE.MathUtils.smoothstep(z, bankStartZ, bankStartZ + 4.0);

        for (let ix = 0; ix <= wSegs; ix++) {
          const tx = ix / wSegs; // 0 = 紧贴路边, 1 = 外侧融进雪地
          const dist = PATH_HALF_WIDTH - 0.25 + tx * bankWidth;
          // 靠近路缘形成饱满柔软的积雪堆，向外缓缓回落贴合地面
          const profile = Math.sin(tx * Math.PI) * (0.48 + driftWave) * (1 - tx * 0.35) * entryFade;
          const y = Math.max(0.01, profile);
          positions.push(cx + side * dist, y, z);
          uvs.push(tx * 2, tz * 10);
        }
      }

      const stride = wSegs + 1;
      for (let iz = 0; iz < lengthSegs; iz++) {
        for (let ix = 0; ix < wSegs; ix++) {
          const a = iz * stride + ix;
          const b = a + 1;
          const c = a + stride;
          const d = c + 1;
          if (side === 1) {
            indices.push(a, c, b);
            indices.push(b, c, d);
          } else {
            indices.push(a, b, c);
            indices.push(b, d, c);
          }
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return geo;
    };

    return {
      roadGeometry: buildCrownedRoad(),
      leftSnowBankGeo: buildSnowBank(-1),
      rightSnowBankGeo: buildSnowBank(1),
    };
  }, []);

  // 2. 实体错缝古旧石砌路缘石块（在 z=29.5..39.5 南商业横街交叉口留出开阔平顺通道，绝不挡路！）
  const curbBlocks = useMemo(() => {
    const items: { x: number; y: number; z: number; rotY: number; scaleZ: number }[] = [];
    for (let z = PATH_END_Z + 1.0; z <= PATH_START_Z; z += 1.45) {
      if (z >= 29.0 && z <= 39.2) continue;
      const cx = getPathCenterX(z);
      const nextCx = getPathCenterX(z + 0.6);
      const tangentAngle = Math.atan2(nextCx - cx, 0.6);
      for (const side of [-1, 1]) {
        items.push({
          x: cx + side * (PATH_HALF_WIDTH + 0.12),
          y: 0.14,
          z,
          rotY: tangentAngle + ((z * 17) % 10 - 5) * 0.008,
          scaleZ: 0.92 + ((Math.round(z * 10) % 5) * 0.04),
        });
      }
    }
    return items;
  }, []);

  const curbRef = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    curbBlocks.forEach((b, i) => {
      dummy.position.set(b.x, b.y, b.z);
      dummy.rotation.set(0, b.rotY, 0);
      dummy.scale.set(1, 1, b.scaleZ);
      dummy.updateMatrix();
      curbRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (curbRef.current) curbRef.current.instanceMatrix.needsUpdate = true;
  }, [curbBlocks]);

  // 3. 沿南段森林入场小路（z=48..86）构建高清覆雪冷杉 + 暖金灯海拱廊
  //    彻底退出 z=21..47 商业步行街区，确保盲盒店/服装店/烘焙屋/花艺馆门前与南商业大街 100% 视野通透无遮挡！
  const pathwayPines = useMemo<PineInstance[]>(() => {
    let seed = 202604;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const list: PineInstance[] = [];
    // 近路暖金灯海排（仅布置在森林入口段 z=48.5..86）
    for (let z = 48.5; z <= PATH_START_Z + 2; z += 2.8) {
      const cx = getPathCenterX(z);
      for (const side of [-1, 1]) {
        const dist = PATH_HALF_WIDTH + 4.3 + rand() * 1.9;
        list.push({
          x: cx + side * dist,
          y: 0.05,
          z: z + (rand() - 0.5) * 1.1,
          scale: 1.05 + rand() * 0.55,
          rotY: rand() * Math.PI * 2,
          lit: true,
          tiltZ: side * (0.03 + rand() * 0.04),
          tiltX: (rand() - 0.5) * 0.04,
        });
      }
    }

    // 第二排浓密林荫深林（z=49..90）
    for (let z = 49.5; z <= PATH_START_Z + 6; z += 3.6) {
      const cx = getPathCenterX(z);
      for (const side of [-1, 1]) {
        const dist = PATH_HALF_WIDTH + 7.4 + rand() * 7.2;
        list.push({
          x: cx + side * dist,
          y: 0,
          z: z + (rand() - 0.5) * 2.0,
          scale: 1.25 + rand() * 0.78,
          rotY: rand() * Math.PI * 2,
          lit: rand() > 0.55,
        });
      }
    }
    return list;
  }, []);

  // 4. 沿小路交错矗立的精雕维多利亚复古路灯（商业十字路口处避开行车/步行道，精准立于四角）
  const streetlamps = useMemo(() => {
    const items: { pos: [number, number, number]; light: boolean }[] = [
      // 广场入口左右迎宾双灯
      { pos: [-5.3, 0, PATH_END_Z + 0.6], light: true },
      { pos: [5.3, 0, PATH_END_Z + 0.6], light: true },
      // 南商业横街与中央大道交叉口四角礼宾灯
      { pos: [-5.6, 0, 29.8], light: true },
      { pos: [5.6, 0, 29.8], light: true },
    ];
    const zStops = [42, 50, 58, 66, 75];
    zStops.forEach((z, idx) => {
      const side = idx % 2 === 0 ? -1 : 1;
      const cx = getPathCenterX(z);
      items.push({
        pos: [cx + side * (PATH_HALF_WIDTH + 0.92), 0, z],
        light: idx < 4,
      });
    });
    return items;
  }, []);

  return (
    <group>
      {/* 湿润覆雪古旧鹅卵石小路（完整 PBR 法线 + 湿面低粗糙度反射路灯金光） */}
      <mesh geometry={roadGeometry} receiveShadow>
        <meshStandardMaterial
          map={cobblePBR.map}
          normalMap={cobblePBR.normalMap}
          normalScale={new THREE.Vector2(1.45, 1.45)}
          roughnessMap={cobblePBR.roughnessMap}
          roughness={1.0}
          metalness={0.14}
        />
      </mesh>

      {/* 两侧自然起伏的蓬松雪埂 */}
      <mesh geometry={leftSnowBankGeo} receiveShadow>
        <meshStandardMaterial
          map={snowPBR.map}
          normalMap={snowPBR.normalMap}
          normalScale={new THREE.Vector2(0.85, 0.85)}
          roughnessMap={snowPBR.roughnessMap}
          roughness={0.92}
        />
      </mesh>
      <mesh geometry={rightSnowBankGeo} receiveShadow>
        <meshStandardMaterial
          map={snowPBR.map}
          normalMap={snowPBR.normalMap}
          normalScale={new THREE.Vector2(0.85, 0.85)}
          roughnessMap={snowPBR.roughnessMap}
          roughness={0.92}
        />
      </mesh>

      {/* 错缝古旧石砌路缘石块 */}
      <instancedMesh ref={curbRef} args={[undefined, undefined, curbBlocks.length]} castShadow receiveShadow>
        <boxGeometry args={[0.42, 0.28, 1.32]} />
        <meshStandardMaterial
          map={curbPBR.map}
          normalMap={curbPBR.normalMap}
          roughnessMap={curbPBR.roughnessMap}
          roughness={0.9}
        />
      </instancedMesh>

      {/* 两侧高清覆雪冷杉林 + 暖金色单反 Bokeh 灯海 */}
      <RealisticPineForest instances={pathwayPines} lightsPerLitTree={175} />

      {/* 精雕维多利亚复古锻铁路灯（改用自发光灯笼+体积光锥+走近感应连锁点亮，免逐灯动态点光源以保 60fps） */}
      {streetlamps.map((lamp, idx) => (
        <VictorianStreetlamp key={idx} position={lamp.pos} withPointLight={false} />
      ))}

      {/* 前景 S 型暖灯动线圣诞松枝彩灯拱门（2 座斜跨 S 弯道，电影前景自然框住圣诞树与远景城堡！） */}
      {[44.5, 27.2].map((az, ai) => {
        const cx = getPathCenterX(az);
        const tangentYaw = Math.atan2(getPathCenterX(az - 2) - getPathCenterX(az + 2), -4);
        return (
          <group key={`s-arch-${ai}`} position={[cx, 0, az]} rotation={[0, tangentYaw, 0]}>
            {[-4.05, 4.05].map((px, pi) => (
              <group key={pi} position={[px, 0, 0]}>
                <mesh position={[0, 2.5, 0]}>
                  <cylinderGeometry args={[0.18, 0.24, 5.0, 8]} />
                  <meshStandardMaterial color="#422616" roughness={0.86} />
                </mesh>
                <mesh position={[0, 0.35, 0]}>
                  <boxGeometry args={[0.72, 0.7, 0.72]} />
                  <meshStandardMaterial color="#7d8492" roughness={0.9} />
                </mesh>
                <mesh position={[0, 0.75, 0]}>
                  <boxGeometry args={[0.78, 0.12, 0.78]} />
                  <meshStandardMaterial color="#e8f2ff" roughness={0.86} />
                </mesh>
              </group>
            ))}
            {/* 拱形松枝花环与顶雪 */}
            <mesh position={[0, 4.7, 0]}>
              <torusGeometry args={[4.05, 0.34, 8, 28, Math.PI]} />
              <meshStandardMaterial color="#174d2c" roughness={0.88} />
            </mesh>
            <mesh position={[0, 4.92, 0]}>
              <torusGeometry args={[4.06, 0.16, 6, 24, Math.PI]} />
              <meshStandardMaterial color="#eaf3ff" roughness={0.85} />
            </mesh>
            {/* 拱顶红丝绒大蝴蝶结 + 金铃 */}
            <group position={[0, 8.72, 0.28]}>
              <mesh position={[-0.36, 0, 0]} rotation={[0, 0, 0.25]}>
                <boxGeometry args={[0.62, 0.36, 0.14]} />
                <meshStandardMaterial color="#cc1a2b" roughness={0.55} />
              </mesh>
              <mesh position={[0.36, 0, 0]} rotation={[0, 0, -0.25]}>
                <boxGeometry args={[0.62, 0.36, 0.14]} />
                <meshStandardMaterial color="#cc1a2b" roughness={0.55} />
              </mesh>
              <mesh position={[0, -0.35, 0.04]}>
                <coneGeometry args={[0.18, 0.3, 10]} />
                <meshStandardMaterial color="#f5ce66" metalness={0.86} roughness={0.22} />
              </mesh>
            </group>
            {/* 拱门沿线 11 颗暖金与红宝石彩灯 */}
            {Array.from({ length: 11 }).map((_, bi) => {
              const a = (bi / 10) * Math.PI;
              const bx = Math.cos(a) * 4.05;
              const by = 4.7 + Math.sin(a) * 4.05;
              return (
                <mesh key={bi} position={[bx, by, 0.34]}>
                  <sphereGeometry args={[0.12, 6, 6]} />
                  <meshStandardMaterial
                    color={bi % 3 === 0 ? '#ff6c88' : '#fff4c8'}
                    emissive={bi % 3 === 0 ? '#ff3a66' : '#ffbb3c'}
                    emissiveIntensity={2.8}
                    toneMapped={false}
                  />
                </mesh>
              );
            })}
          </group>
        );
      })}
    </group>
  );
};
