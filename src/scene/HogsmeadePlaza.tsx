import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  createWetCobblestonePBR,
  createSnowPBR,
  createPlasterWallPBR,
  createMasonryStonePBR,
  createTimberWoodPBR,
  createCozyShopWindowTexture,
  createSweetShopWindowTexture,
  createSoftSmokeTexture,
  createGiftWrapTextures,
  type PBRTextureSet,
} from './pbrTextures';
import { VictorianStreetlamp, getPathCenterX, PATH_END_Z, PATH_START_Z } from './LuminousPathway';
import { RealisticPineForest, type PineInstance } from './RealisticPineForest';
import { BespokeHogsmeadeShop, type HogsmeadeShopSpec } from './HogsmeadeCottages';
import { VillageLife } from './VillageLife';
import { ChristmasTownExpansion } from './ChristmasTownExpansion';
import { ChristmasChurch } from './ChristmasChurch';
import { SweetPotatoCart } from './SweetPotatoCart';
import {
  InteractiveShopInteriors,
  type InteriorInteractionCallbacks,
} from './InteractiveShopInteriors';
import { InteractiveProps } from './InteractiveProps';
import { StorybookDensity } from './StorybookDensity';
import { StoryLandmarks, type StoryLandmarksProps } from './StoryLandmarks';
import type { CharacterId } from './CuteCharacters';
import type { ShopId } from './interactionState';

/**
 * 童话绘本级雪地细节与节日氛围组件（复刻插画灵魂）：
 * - 入口松枝彩灯迎宾拱门 + 巨型红丝绒蝴蝶结 + 双金铃铛
 * - 路缘起伏雕塑积雪堆（snowdrifts）+ 晶莹雪地微闪粒子
 * - 暖光覆雪木栅栏 + 右前梦幻樱花粉彩灯迷你圣诞树
 */
const StorybookSnowAndDecor = ({ snowPBR }: { snowPBR: PBRTextureSet }) => {
  // 沿广场外圈与小路两侧起伏的柔软积雪堆坐标
  const snowdrifts = useMemo(() => {
    const arr: { pos: [number, number, number]; scale: [number, number, number]; rot: number }[] = [];
    // 广场石圈外侧 24 处自然雪堆
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 + 0.12;
      // 让出正南入口小路与正北冰湖步道
      if (Math.abs(Math.cos(a)) < 0.34) continue;
      const r = 22.8 + (i % 3) * 1.4;
      arr.push({
        pos: [Math.cos(a) * r, -0.04, Math.sin(a) * r],
        scale: [2.4 + (i % 4) * 0.7, 0.38 + (i % 3) * 0.18, 1.8 + ((i * 3) % 3) * 0.5],
        rot: a + 0.4,
      });
    }
    // 鹅卵石森林入口小路两旁厚实雪坡（仅位于 z>=45 森林段，彻底避开商业街与店铺！）
    for (let z = 45; z <= 68; z += 6.5) {
      const cx = getPathCenterX(z);
      arr.push({ pos: [cx - 4.8, -0.02, z], scale: [2.2, 0.42, 3.2], rot: 0.15 });
      arr.push({ pos: [cx + 4.8, -0.02, z + 2.2], scale: [2.3, 0.45, 3.0], rot: -0.18 });
    }
    return arr;
  }, []);

  // 雪地晶莹微闪星点（让地面雪层在路灯下有真实霜晶闪烁！）
  const { sparkleGeo, sparkleMat } = useMemo(() => {
    const count = 420;
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    let s = 4219;
    const rand = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
    for (let i = 0; i < count; i++) {
      const a = rand() * Math.PI * 2;
      const r = 9.5 + rand() * 34;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = 0.11 + rand() * 0.08;
      pos[i * 3 + 2] = Math.sin(a) * r;
      seed[i] = rand() * 6.28;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 } },
      vertexShader: `
        uniform float uTime;
        attribute float aSeed;
        varying float vTwinkle;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = clamp(24.0 / max(4.0, -mv.z), 1.5, 5.5);
          gl_Position = projectionMatrix * mv;
          float w = 0.5 + 0.5 * sin(uTime * 2.6 + aSeed * 3.0);
          vTwinkle = w * w * w;
        }
      `,
      fragmentShader: `
        varying float vTwinkle;
        void main() {
          float d = distance(gl_PointCoord, vec2(0.5));
          if (d > 0.5) discard;
          float a = smoothstep(0.5, 0.05, d) * vTwinkle * 0.72;
          gl_FragColor = vec4(0.92, 0.96, 1.0, a);
        }
      `,
    });
    return { sparkleGeo: geo, sparkleMat: mat };
  }, []);

  useFrame((state) => {
    sparkleMat.uniforms.uTime.value = state.clock.elapsedTime;
  });

  // 入口松枝彩灯迎宾拱门节点
  const archBulbs = useMemo(() => {
    const pts: [number, number, number][] = [];
    for (let i = 0; i <= 16; i++) {
      const a = (i / 16) * Math.PI;
      pts.push([Math.cos(a) * 4.55, 3.15 + Math.sin(a) * 2.55, 0.25]);
    }
    return pts;
  }, []);

  return (
    <group>
      {/* 1. 雕塑感柔和积雪堆 */}
      {snowdrifts.map((d, idx) => (
        <mesh key={idx} position={d.pos} rotation={[0, d.rot, 0]} scale={d.scale} receiveShadow>
          <sphereGeometry args={[1, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
          <meshStandardMaterial
            map={snowPBR.map}
            normalMap={snowPBR.normalMap}
            color="#e2eeff"
            roughness={0.86}
            metalness={0.04}
          />
        </mesh>
      ))}

      {/* 2. 雪地霜晶微闪星点 */}
      <points geometry={sparkleGeo} material={sparkleMat} />

      {/* 3. 广场入口常青松枝彩灯迎宾拱门 + 巨型红丝绒蝴蝶结 + 双金铃铛 */}
      <group position={[0, 0, 21.6]}>
        {[-4.55, 4.55].map((px, i) => (
          <group key={i} position={[px, 0, 0]}>
            {/* 红白糖果条纹风木柱 */}
            <mesh position={[0, 1.65, 0]} castShadow>
              <cylinderGeometry args={[0.24, 0.28, 3.3, 12]} />
              <meshStandardMaterial color="#8f1e26" roughness={0.62} />
            </mesh>
            {[0.55, 1.35, 2.15, 2.9].map((ry, j) => (
              <mesh key={j} position={[0, ry, 0]}>
                <cylinderGeometry args={[0.26, 0.26, 0.24, 12]} />
                <meshStandardMaterial color="#f5ede0" roughness={0.75} />
              </mesh>
            ))}
            {/* 柱顶暖金大灯球 */}
            <mesh position={[0, 3.45, 0]}>
              <sphereGeometry args={[0.3, 10, 10]} />
              <meshStandardMaterial color="#fff3cc" emissive="#ffb940" emissiveIntensity={2.6} toneMapped={false} />
            </mesh>
          </group>
        ))}
        {/* 常青松枝拱形花环 */}
        <mesh position={[0, 3.15, 0]} scale={[1, 0.56, 1]}>
          <torusGeometry args={[4.55, 0.36, 10, 36, Math.PI]} />
          <meshStandardMaterial color="#154d2b" roughness={0.9} />
        </mesh>
        {/* 拱顶巨型红丝绒蝴蝶结 + 发光双金铃铛 */}
        <group position={[0, 5.75, 0.36]}>
          <mesh position={[-0.65, 0.12, 0]} rotation={[0, 0, 0.32]}>
            <boxGeometry args={[1.05, 0.58, 0.24]} />
            <meshStandardMaterial color="#cf1b2c" roughness={0.45} />
          </mesh>
          <mesh position={[0.65, 0.12, 0]} rotation={[0, 0, -0.32]}>
            <boxGeometry args={[1.05, 0.58, 0.24]} />
            <meshStandardMaterial color="#cf1b2c" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.08, 0.08]}>
            <sphereGeometry args={[0.28, 10, 10]} />
            <meshStandardMaterial color="#a81220" roughness={0.45} />
          </mesh>
          {[-0.36, 0.36].map((bx, bi) => (
            <mesh key={bi} position={[bx, -0.52, 0.05]} rotation={[0, 0, bi === 0 ? 0.2 : -0.2]}>
              <coneGeometry args={[0.28, 0.48, 12]} />
              <meshStandardMaterial
                color="#ffe07a"
                emissive="#ffae2e"
                emissiveIntensity={1.6}
                metalness={0.78}
                roughness={0.22}
                toneMapped={false}
              />
            </mesh>
          ))}
        </group>
        {/* 拱门彩色节日暖灯串 */}
        {archBulbs.map((pt, i) => (
          <mesh key={i} position={pt}>
            <sphereGeometry args={[0.11, 6, 6]} />
            <meshStandardMaterial
              color={i % 3 === 0 ? '#ff8ba7' : '#fff2c4'}
              emissive={i % 3 === 0 ? '#ff4e7a' : '#ffbb3b'}
              emissiveIntensity={2.8}
              toneMapped={false}
            />
          </mesh>
        ))}
      </group>

      {/* 4. 广场入口两侧覆雪节日木栅栏（复刻参考图前景暖灯栅栏） */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 9.8, 0, 20.6]} rotation={[0, -side * 0.24, 0]}>
          {[-4.0, -2.0, 0, 2.0, 4.0].map((px, i) => (
            <group key={i} position={[px, 0, 0]}>
              <mesh position={[0, 0.55, 0]} castShadow>
                <boxGeometry args={[0.18, 1.1, 0.18]} />
                <meshStandardMaterial color="#5c3622" roughness={0.86} />
              </mesh>
              <mesh position={[0, 1.14, 0]}>
                <sphereGeometry args={[0.12, 8, 8]} />
                <meshStandardMaterial color="#fff3cc" emissive="#ffb940" emissiveIntensity={2.2} toneMapped={false} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 0.72, 0]}>
            <boxGeometry args={[8.2, 0.14, 0.1]} />
            <meshStandardMaterial color="#6e4128" roughness={0.86} />
          </mesh>
          <mesh position={[0, 0.83, 0]}>
            <boxGeometry args={[8.15, 0.1, 0.16]} />
            <meshStandardMaterial color="#e6f0ff" roughness={0.85} />
          </mesh>
        </group>
      ))}

      {/* 5. 梦幻樱花粉迷你彩灯圣诞树（致敬参考图右下角粉色发光圣诞树！） */}
      <group position={[12.8, 0.08, 15.8]}>
        <mesh position={[0, 0.35, 0]}>
          <cylinderGeometry args={[0.24, 0.3, 0.7, 8]} />
          <meshStandardMaterial color="#4a2c1c" roughness={0.88} />
        </mesh>
        {[
          { y: 1.25, r: 1.45, h: 1.75 },
          { y: 2.35, r: 1.12, h: 1.5 },
          { y: 3.3, r: 0.78, h: 1.25 },
        ].map((tier, idx) => (
          <mesh key={idx} position={[0, tier.y, 0]} castShadow>
            <coneGeometry args={[tier.r, tier.h, 12]} />
            <meshStandardMaterial
              color="#ffb4cf"
              emissive="#ff6da4"
              emissiveIntensity={0.42}
              roughness={0.78}
            />
          </mesh>
        ))}
        {/* 粉树螺旋暖金珍珠灯串 */}
        {Array.from({ length: 18 }).map((_, i) => {
          const t = i / 17;
          const a = t * Math.PI * 6;
          const r = 1.38 * (1 - t * 0.72);
          const y = 0.75 + t * 2.95;
          return (
            <mesh key={i} position={[Math.cos(a) * r, y, Math.sin(a) * r]}>
              <sphereGeometry args={[0.075, 6, 6]} />
              <meshStandardMaterial color="#fff6d4" emissive="#ffc757" emissiveIntensity={2.8} toneMapped={false} />
            </mesh>
          );
        })}
        <mesh position={[0, 4.08, 0]}>
          <octahedronGeometry args={[0.28, 0]} />
          <meshStandardMaterial color="#fff6d6" emissive="#ffd15c" emissiveIntensity={3.0} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
};

/**
 * 实时飘升、随风摇曳的烟囱炊烟粒子系统
 */
const ChimneySmokeSystem = ({ origins }: { origins: [number, number, number][] }) => {
  const smokeTex = useMemo(() => createSoftSmokeTexture(), []);
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const puffsPerChimney = 16;
  const { positions, seeds } = useMemo(() => {
    const total = origins.length * puffsPerChimney;
    const pos = new Float32Array(total * 3);
    const seedArr = new Float32Array(total * 3);
    let idx = 0;
    origins.forEach(([ox, oy, oz], cIdx) => {
      for (let i = 0; i < puffsPerChimney; i++) {
        pos[idx * 3] = ox;
        pos[idx * 3 + 1] = oy;
        pos[idx * 3 + 2] = oz;
        seedArr[idx * 3] = i / puffsPerChimney;
        seedArr[idx * 3 + 1] = 0.75 + ((cIdx * 7 + i * 13) % 10) * 0.05;
        seedArr[idx * 3 + 2] = cIdx * 1.7 + i * 0.9;
        idx++;
      }
    });
    return { positions: pos, seeds: seedArr };
  }, [origins]);

  const smokeMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uMap: { value: smokeTex },
        },
        vertexShader: `
          uniform float uTime;
          attribute vec3 aSeed;
          varying float vAlpha;
          void main() {
            float life = fract(aSeed.x + uTime * 0.085 * aSeed.y);
            vec3 p = position;
            p.y += life * 9.5;
            p.x += life * 2.2 + sin(uTime * 0.8 + aSeed.z + life * 4.0) * (0.35 + life * 0.9);
            p.z += life * 0.8 + cos(uTime * 0.65 + aSeed.z) * (0.25 + life * 0.6);

            vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
            float size = mix(1.4, 5.2, pow(max(life, 1e-4), 0.75));
            gl_PointSize = clamp((size * 220.0) / max(5.0, -mvPosition.z), 6.0, 120.0);
            gl_Position = projectionMatrix * mvPosition;

            float fadeIn = smoothstep(0.0, 0.14, life);
            float fadeOut = 1.0 - smoothstep(0.45, 1.0, life);
            vAlpha = fadeIn * fadeOut * 0.28;
          }
        `,
        fragmentShader: `
          uniform sampler2D uMap;
          varying float vAlpha;
          void main() {
            vec4 tex = texture2D(uMap, gl_PointCoord);
            if (tex.a < 0.02) discard;
            gl_FragColor = vec4(vec3(0.68, 0.77, 0.92), tex.a * vAlpha);
          }
        `,
      }),
    [smokeTex]
  );

  useFrame((state) => {
    if (matRef.current) {
      matRef.current.uniforms.uTime.value = state.clock.elapsedTime;
    }
  });

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-aSeed" args={[seeds, 3]} />
      </bufferGeometry>
      <primitive object={smokeMaterial} ref={matRef} attach="material" />
    </points>
  );
};

/**
 * 凌空垂挂在霍格莫德广场与小路入口上空的圣诞暖金彩灯拱串（Overhead Festoon String Lights）
 */
const OverheadFestoonLights = () => {
  const strands = useMemo(() => {
    const pairs: { a: [number, number, number]; b: [number, number, number]; sag: number; bulbs: number }[] = [
      // 高空迎宾彩灯拱（跨接左右前排店铺二楼屋檐，高挂于广场上方不遮挡地面人物与火盆！）
      { a: [-16.2, 8.6, 15.8], b: [16.2, 8.6, 15.8], sag: 1.8, bulbs: 17 },
      // 左侧店铺前高空串灯
      { a: [-16.5, 8.2, 15.0], b: [-21.5, 8.2, 4.5], sag: 1.35, bulbs: 12 },
      // 右侧店铺前高空串灯
      { a: [16.5, 8.2, 15.0], b: [21.5, 8.2, 4.5], sag: 1.35, bulbs: 12 },
      // 后左侧连灯
      { a: [-21.5, 8.0, 4.5], b: [-19.5, 7.6, -7.5], sag: 1.4, bulbs: 12 },
      // 后右侧连灯
      { a: [21.5, 8.0, 4.5], b: [19.5, 7.6, -7.5], sag: 1.4, bulbs: 12 },
      // 远侧拱灯（轻巧连接外扩后的北侧商铺，彻底打开通向镜面冰湖的 44m 宽视野走廊！）
      { a: [-19.5, 7.6, -7.5], b: [-23.2, 7.6, -18.2], sag: 1.2, bulbs: 11 },
      { a: [19.5, 7.6, -7.5], b: [23.2, 7.6, -18.2], sag: 1.2, bulbs: 11 },
    ];

    return pairs.map(({ a, b, sag, bulbs }) => {
      const p0 = new THREE.Vector3(...a);
      const p2 = new THREE.Vector3(...b);
      const mid = p0.clone().lerp(p2, 0.5);
      mid.y -= sag;
      const curve = new THREE.QuadraticBezierCurve3(p0, mid, p2);
      const wireGeo = new THREE.TubeGeometry(curve, 20, 0.024, 5, false);
      const bulbPoints: THREE.Vector3[] = [];
      for (let i = 1; i <= bulbs; i++) {
        bulbPoints.push(curve.getPoint(i / (bulbs + 1)));
      }
      return { wireGeo, bulbPoints };
    });
  }, []);

  return (
    <group>
      {strands.map((s, sIdx) => (
        <group key={sIdx}>
          {/* 细黑灯线 */}
          <mesh geometry={s.wireGeo}>
            <meshStandardMaterial color="#161920" roughness={0.8} />
          </mesh>
          {/* 垂坠暖金与点缀深红的节日大圆灯 */}
          {s.bulbPoints.map((pt, bIdx) => {
            const isRedAccent = bIdx % 5 === 2;
            return (
              <mesh key={bIdx} position={[pt.x, pt.y - 0.1, pt.z]}>
                <sphereGeometry args={[0.11, 7, 7]} />
                <meshStandardMaterial
                  color={isRedAccent ? '#ff8b7b' : '#fff2c8'}
                  emissive={isRedAccent ? '#ff3b30' : '#ffb43b'}
                  emissiveIntensity={isRedAccent ? 2.4 : 3.0}
                  toneMapped={false}
                />
              </mesh>
            );
          })}
        </group>
      ))}
    </group>
  );
};

/**
 * 环绕中央圣诞树精雕底座匀速运行的「3D 圣诞蒸汽小火车」（双轨枕木 + 红金蒸汽机车头 + 实时白烟 + 3 节发光礼盒车厢）
 * 点击即可鸣响复古蒸汽汽笛，并触发 22m 圣诞树自下而上螺旋星光波浪！
 */
const ChristmasTreeTrain = ({ onClickTrain }: { onClickTrain?: () => void }) => {
  const trainRef = useRef<THREE.Group>(null);
  const steamRef = useRef<THREE.Group>(null);
  const trackR = 9.05;

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (trainRef.current) {
      trainRef.current.rotation.y = -t * 0.24;
    }
    if (steamRef.current) {
      steamRef.current.children.forEach((child, idx) => {
        const life = (t * 0.95 + idx * 0.2) % 1;
        child.position.set(0, 1.38 + life * 1.35, -0.35 - life * 1.15);
        child.scale.setScalar(0.35 + life * 0.85);
        const mat = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
        mat.opacity = Math.sin(life * Math.PI) * 0.55;
      });
    }
  });

  // 48 根环形实木轨枕
  const sleepers = useMemo(
    () => Array.from({ length: 48 }, (_, i) => (i / 48) * Math.PI * 2),
    []
  );

  return (
    <group position={[0, 0.08, 0]}>
      {/* 真实双钢轨 + 48 根木轨枕 */}
      {[trackR - 0.22, trackR + 0.22].map((rr, i) => (
        <mesh key={i} position={[0, 0.07, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[rr, 0.032, 6, 84]} />
          <meshStandardMaterial color="#b8c4d4" metalness={0.86} roughness={0.26} />
        </mesh>
      ))}
      {sleepers.map((a, i) => (
        <mesh
          key={i}
          position={[Math.cos(a) * trackR, 0.03, Math.sin(a) * trackR]}
          rotation={[0, -a, 0]}
        >
          <boxGeometry args={[0.72, 0.055, 0.14]} />
          <meshStandardMaterial color="#4a2c18" roughness={0.88} />
        </mesh>
      ))}

      {/* 旋转运行的圣诞蒸汽小火车编组（1 机车头 + 3 节圣诞礼盒与暖窗观光车厢） */}
      <group
        ref={trainRef}
        onClick={(e) => {
          if (!onClickTrain) return;
          e.stopPropagation();
          onClickTrain();
        }}
        onPointerOver={() => {
          if (onClickTrain) document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        {/* 机车头（位于 angle = 0 切线前行方向 +Z） */}
        <group position={[trackR, 0.1, 0]}>
          {/* 底盘与 4 枚鎏金动轮 */}
          <mesh position={[0, 0.22, 0]} castShadow>
            <boxGeometry args={[0.64, 0.18, 1.75]} />
            <meshStandardMaterial color="#1f232c" metalness={0.7} roughness={0.4} />
          </mesh>
          {[-0.35, 0.35].map((wx) =>
            [-0.55, 0, 0.55].map((wz) => (
              <mesh key={`${wx}-${wz}`} position={[wx, 0.18, wz]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.17, 0.17, 0.06, 12]} />
                <meshStandardMaterial color="#f0c452" metalness={0.85} roughness={0.22} />
              </mesh>
            ))
          )}
          {/* 深红鎏金圆柱锅炉 + 烟囱 + 驾驶室 */}
          <mesh position={[0, 0.62, 0.22]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.29, 0.29, 1.08, 14]} />
            <meshStandardMaterial color="#b81a28" roughness={0.38} metalness={0.25} />
          </mesh>
          <mesh position={[0, 0.62, 0.78]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.25, 0.28, 0.12, 14]} />
            <meshStandardMaterial color="#1d222c" metalness={0.8} roughness={0.35} />
          </mesh>
          {/* 前照暖金探照大灯 + 柔和冬夜体积光束锥（法则 4 体积光束！） */}
          <mesh position={[0, 0.74, 0.85]}>
            <sphereGeometry args={[0.11, 10, 10]} />
            <meshStandardMaterial color="#fff8d6" emissive="#ffd25a" emissiveIntensity={3.6} toneMapped={false} />
          </mesh>
          <mesh position={[0, 0.68, 2.25]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.68, 0.1, 2.75, 14, 1, true]} />
            <meshBasicMaterial
              color="#ffd682"
              transparent
              opacity={0.14}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
          {/* 喇叭形黑金烟囱 */}
          <mesh position={[0, 1.06, 0.45]}>
            <cylinderGeometry args={[0.14, 0.08, 0.44, 10]} />
            <meshStandardMaterial color="#1b202a" metalness={0.8} roughness={0.32} />
          </mesh>
          {/* 后部绿金驾驶室与暖窗 */}
          <mesh position={[0, 0.74, -0.52]} castShadow>
            <boxGeometry args={[0.68, 0.86, 0.66]} />
            <meshStandardMaterial color="#185c36" roughness={0.5} />
          </mesh>
          <mesh position={[0, 1.2, -0.52]}>
            <boxGeometry args={[0.78, 0.08, 0.78]} />
            <meshStandardMaterial color="#f0c862" metalness={0.82} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.82, -0.52]}>
            <boxGeometry args={[0.7, 0.34, 0.42]} />
            <meshStandardMaterial color="#fff4cc" emissive="#ffbe44" emissiveIntensity={2.2} toneMapped={false} />
          </mesh>
          {/* 持续冒出的 5 团蓬松小白蒸汽 */}
          <group ref={steamRef} position={[0, 0, 0.8]}>
            {[0, 1, 2, 3, 4].map((si) => (
              <mesh key={si}>
                <sphereGeometry args={[0.15, 8, 8]} />
                <meshBasicMaterial color="#eef6ff" transparent opacity={0.45} depthWrite={false} />
              </mesh>
            ))}
          </group>
        </group>

        {/* 3 节尾随暖光观光 & 礼盒车厢（沿弧长等距错开角度） */}
        {[
          { ang: -0.22, color: '#1b5e38', gift: '#e02438' },
          { ang: -0.43, color: '#a81c2c', gift: '#f4c450' },
          { ang: -0.64, color: '#214272', gift: '#ff8cb4' },
        ].map((car, ci) => (
          <group key={ci} rotation={[0, car.ang, 0]}>
            <group position={[trackR, 0.1, 0]}>
              <mesh position={[0, 0.22, 0]}>
                <boxGeometry args={[0.62, 0.14, 1.48]} />
                <meshStandardMaterial color="#1d222c" metalness={0.7} roughness={0.4} />
              </mesh>
              <mesh position={[0, 0.6, 0]} castShadow>
                <boxGeometry args={[0.66, 0.68, 1.38]} />
                <meshStandardMaterial color={car.color} roughness={0.5} />
              </mesh>
              {/* 暖光观光窗 + 车顶积雪礼盒 */}
              <mesh position={[0, 0.66, 0]}>
                <boxGeometry args={[0.68, 0.32, 0.96]} />
                <meshStandardMaterial color="#fff4ce" emissive="#ffbe44" emissiveIntensity={1.9} toneMapped={false} />
              </mesh>
              <mesh position={[0, 1.06, 0]}>
                <boxGeometry args={[0.42, 0.34, 0.42]} />
                <meshStandardMaterial color={car.gift} roughness={0.45} />
              </mesh>
              <mesh position={[0, 1.06, 0]}>
                <boxGeometry args={[0.44, 0.36, 0.1]} />
                <meshStandardMaterial color="#ffe07d" metalness={0.75} roughness={0.25} />
              </mesh>
              {[-0.34, 0.34].map((wx) =>
                [-0.44, 0.44].map((wz) => (
                  <mesh key={`${wx}-${wz}`} position={[wx, 0.16, wz]} rotation={[0, 0, Math.PI / 2]}>
                    <cylinderGeometry args={[0.14, 0.14, 0.06, 10]} />
                    <meshStandardMaterial color="#f0c452" metalness={0.85} roughness={0.22} />
                  </mesh>
                ))
              )}
            </group>
          </group>
        ))}
      </group>
    </group>
  );
};

/**
 * 精雕中央八角形石砌圣诞树花坛底座（8 根雕花石壁柱 + 鎏金镂空护栏 + 立体丝带结礼盒 + 巨型拐杖糖 + 4 位胡桃夹子卫兵 + 环树蒸汽小火车！）
 */
const CentralTreePedestal = ({
  stonePBR,
  snowPBR,
  onClickTrain,
}: {
  stonePBR: PBRTextureSet;
  snowPBR: PBRTextureSet;
  onClickTrain?: () => void;
}) => {
  const lanterns = useMemo(() => {
    const arr: [number, number, number][] = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      arr.push([Math.cos(a) * 8.15, 0.42, Math.sin(a) * 8.15]);
    }
    return arr;
  }, []);

  const bows = useMemo(() => {
    const arr: { pos: [number, number, number]; rotY: number }[] = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      arr.push({
        pos: [Math.cos(a) * 7.45, 1.15, Math.sin(a) * 7.45],
        rotY: -a + Math.PI / 2,
      });
    }
    return arr;
  }, []);

  const giftWraps = useMemo(() => createGiftWrapTextures(), []);

  const gifts = useMemo(() => {
    const palette = [
      { wrapIdx: 0, ribbon: '#f0c65d' },
      { wrapIdx: 1, ribbon: '#e5b84b' },
      { wrapIdx: 2, ribbon: '#a81c28' },
      { wrapIdx: 0, ribbon: '#f5dc96' },
      { wrapIdx: 1, ribbon: '#f0c65d' },
    ];
    return new Array(20).fill(0).map((_, i) => {
      const a = (i / 20) * Math.PI * 2 + (i % 3) * 0.08;
      const r = 5.2 + (i % 3) * 0.78;
      const w = 0.8 + (i % 4) * 0.24;
      const h = 0.65 + ((i * 3) % 4) * 0.22;
      const d = 0.78 + ((i * 5) % 3) * 0.22;
      const theme = palette[i % palette.length];
      return {
        pos: [Math.cos(a) * r, 1.56 + h * 0.5, Math.sin(a) * r] as [number, number, number],
        size: [w, h, d] as [number, number, number],
        rotY: a + 0.45,
        wrapIdx: theme.wrapIdx,
        ribbon: theme.ribbon,
      };
    });
  }, []);

  const garlandBulbs = useMemo(() => {
    const arr: [number, number, number][] = [];
    const count = 64;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const sag = Math.abs(Math.sin(a * 4)) * 0.34;
      arr.push([Math.cos(a) * 7.52, 1.18 - sag, Math.sin(a) * 7.52]);
    }
    return arr;
  }, []);

  return (
    <group position={[0, 0, 0]}>
      <mesh position={[0, 0.16, 0]} receiveShadow>
        <cylinderGeometry args={[8.25, 8.5, 0.32, 8]} />
        <meshStandardMaterial
          map={stonePBR.map}
          normalMap={stonePBR.normalMap}
          roughnessMap={stonePBR.roughnessMap}
          roughness={0.94}
        />
      </mesh>
      <mesh position={[0, 0.84, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[7.35, 7.65, 1.42, 8]} />
        <meshStandardMaterial
          map={stonePBR.map}
          normalMap={stonePBR.normalMap}
          normalScale={new THREE.Vector2(1.5, 1.5)}
          roughnessMap={stonePBR.roughnessMap}
          roughness={0.92}
        />
      </mesh>
      <mesh position={[0, 1.52, 0]} receiveShadow>
        <cylinderGeometry args={[7.68, 7.58, 0.22, 8]} />
        <meshStandardMaterial map={snowPBR.map} normalMap={snowPBR.normalMap} roughness={0.85} />
      </mesh>

      <mesh position={[0, 1.0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[7.38, 0.26, 10, 56]} />
        <meshStandardMaterial color="#123622" roughness={0.9} />
      </mesh>

      {bows.map((b, i) => (
        <group key={i} position={b.pos} rotation={[0, b.rotY, 0]}>
          <mesh position={[-0.22, 0, 0]} rotation={[0, 0, 0.32]}>
            <boxGeometry args={[0.38, 0.22, 0.12]} />
            <meshStandardMaterial color="#a81822" roughness={0.5} />
          </mesh>
          <mesh position={[0.22, 0, 0]} rotation={[0, 0, -0.32]}>
            <boxGeometry args={[0.38, 0.22, 0.12]} />
            <meshStandardMaterial color="#a81822" roughness={0.5} />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.13, 8, 8]} />
            <meshStandardMaterial color="#c41e2a" roughness={0.45} />
          </mesh>
        </group>
      ))}

      {garlandBulbs.map((p, i) => (
        <mesh key={i} position={p}>
          <sphereGeometry args={[0.075, 6, 6]} />
          <meshStandardMaterial
            color="#fff0c4"
            emissive="#ffae38"
            emissiveIntensity={2.8}
            toneMapped={false}
          />
        </mesh>
      ))}

      {gifts.map((g, i) => (
        <group key={i} position={g.pos} rotation={[0, g.rotY, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={g.size} />
            <meshStandardMaterial
              map={giftWraps[g.wrapIdx]}
              color="#ffffff"
              roughness={0.58}
              metalness={0.08}
            />
          </mesh>
          <mesh>
            <boxGeometry args={[g.size[0] + 0.03, g.size[1] + 0.03, g.size[2] * 0.18]} />
            <meshStandardMaterial color={g.ribbon} roughness={0.35} metalness={0.55} />
          </mesh>
          <mesh>
            <boxGeometry args={[g.size[0] * 0.18, g.size[1] + 0.03, g.size[2] + 0.03]} />
            <meshStandardMaterial color={g.ribbon} roughness={0.35} metalness={0.55} />
          </mesh>
        </group>
      ))}

      {/* 八角精雕石砌壁柱 + 鎏金镂空围栏柱 + 4 位红金胡桃夹子小卫兵 + 巨型拐杖糖 */}
      {Array.from({ length: 8 }).map((_, i) => {
        const a = (i / 8) * Math.PI * 2;
        const px = Math.cos(a) * 7.62;
        const pz = Math.sin(a) * 7.62;
        return (
          <group key={`pil-${i}`} position={[px, 0, pz]} rotation={[0, -a, 0]}>
            <mesh position={[0, 0.9, 0]} castShadow>
              <boxGeometry args={[0.52, 1.56, 0.52]} />
              <meshStandardMaterial map={stonePBR.map} roughness={0.88} />
            </mesh>
            <mesh position={[0, 1.76, 0]}>
              <sphereGeometry args={[0.2, 10, 10]} />
              <meshStandardMaterial color="#f5ce68" metalness={0.85} roughness={0.2} />
            </mesh>
            {/* 隔角站立红金圣诞胡桃夹子小卫兵 */}
            {i % 2 === 0 && (
              <group position={[0.52, 0.34, 0]} rotation={[0, Math.PI / 2, 0]}>
                <mesh position={[0, 0.32, 0]}>
                  <cylinderGeometry args={[0.16, 0.18, 0.58, 10]} />
                  <meshStandardMaterial color="#1f2536" roughness={0.6} />
                </mesh>
                <mesh position={[0, 0.85, 0]}>
                  <cylinderGeometry args={[0.21, 0.19, 0.55, 10]} />
                  <meshStandardMaterial color="#c61c2a" roughness={0.5} />
                </mesh>
                <mesh position={[0, 1.28, 0]}>
                  <sphereGeometry args={[0.17, 10, 10]} />
                  <meshStandardMaterial color="#f8d8be" roughness={0.7} />
                </mesh>
                <mesh position={[0, 1.62, 0]}>
                  <cylinderGeometry args={[0.18, 0.16, 0.42, 10]} />
                  <meshStandardMaterial color="#181b24" roughness={0.5} />
                </mesh>
                <mesh position={[0, 1.48, 0.16]}>
                  <boxGeometry args={[0.2, 0.08, 0.04]} />
                  <meshStandardMaterial color="#f5cc5c" metalness={0.85} roughness={0.22} />
                </mesh>
              </group>
            )}
            {/* 另一组隔角竖立巨型红白拐杖糖 */}
            {i % 2 === 1 && (
              <group position={[0.45, 0.36, 0]} rotation={[0, 0, -0.14]}>
                <mesh position={[0, 0.85, 0]}>
                  <cylinderGeometry args={[0.075, 0.075, 1.6, 10]} />
                  <meshStandardMaterial color="#e02234" roughness={0.35} />
                </mesh>
                {[0.3, 0.7, 1.1, 1.45].map((cy, ci) => (
                  <mesh key={ci} position={[0, cy, 0]}>
                    <cylinderGeometry args={[0.08, 0.08, 0.14, 10]} />
                    <meshStandardMaterial color="#fff8ef" roughness={0.45} />
                  </mesh>
                ))}
                <mesh position={[0.16, 1.65, 0]}>
                  <torusGeometry args={[0.16, 0.072, 8, 14, Math.PI]} />
                  <meshStandardMaterial color="#e02234" roughness={0.35} />
                </mesh>
              </group>
            )}
          </group>
        );
      })}
      {/* 底座顶沿鎏金镂空装饰环 */}
      <mesh position={[0, 1.72, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[7.62, 0.075, 8, 48]} />
        <meshStandardMaterial color="#f2ca66" metalness={0.85} roughness={0.22} />
      </mesh>

      {/* 环绕圣诞树底座运行的 3D 圣诞蒸汽小火车 */}
      <ChristmasTreeTrain onClickTrain={onClickTrain} />

      {lanterns.map((pos, i) => (
        <group key={i} position={pos}>
          <mesh position={[0, -0.26, 0]}>
            <boxGeometry args={[0.48, 0.1, 0.48]} />
            <meshStandardMaterial color="#181c24" metalness={0.85} roughness={0.45} />
          </mesh>
          <mesh>
            <boxGeometry args={[0.34, 0.52, 0.34]} />
            <meshStandardMaterial
              color="#fff0c4"
              emissive="#ffac38"
              emissiveIntensity={2.8}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[0, 0.36, 0]}>
            <coneGeometry args={[0.3, 0.28, 4]} />
            <meshStandardMaterial color="#161a22" metalness={0.85} roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.54, 0]}>
            <torusGeometry args={[0.1, 0.022, 6, 12]} />
            <meshStandardMaterial color="#1d222c" metalness={0.85} roughness={0.45} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/**
 * 霍格莫德冬日魔法广场：
 * - 起伏雪谷地形 + 湿润反光鹅卵石广场
 * - 8 栋形态、建筑原型、配色、招牌与圣诞装饰绝不重样的霍格莫德魔法店铺
 * - 跨越上空的暖金圣诞彩灯拱串
 * - 充满生活气息的 26 位漫步/热聊/烤火居民、黄油啤酒摊、火焰暖炉、雪人与飞翔猫头鹰
 */
export const HogsmeadePlaza = ({
  onOpenShop,
  onTalkNpc,
  onNotify,
  onTriggerTreeMagic,
  interiorCallbacks,
  storyLandmarks,
}: {
  onOpenShop?: (shopId: ShopId) => void;
  onTalkNpc?: (charId: CharacterId) => void;
  onNotify?: (msg: string) => void;
  onTriggerTreeMagic?: () => void;
  interiorCallbacks?: InteriorInteractionCallbacks;
  storyLandmarks?: StoryLandmarksProps;
}) => {
  const snowPBR = useMemo(() => createSnowPBR(34), []);
  const plazaCobblePBR = useMemo(() => createWetCobblestonePBR(13, 13), []);
  const plasterPBR = useMemo(() => createPlasterWallPBR(2, 2), []);
  const stonePBR = useMemo(() => createMasonryStonePBR(3, 2), []);
  const timberPBR = useMemo(() => createTimberWoodPBR(1, 3), []);

  const windowTextures = useMemo(
    () => ({
      cozy0: createCozyShopWindowTexture(0),
      cozy1: createCozyShopWindowTexture(1),
      sweet: createSweetShopWindowTexture(),
    }),
    []
  );

  // 起伏自然的雪谷大地网格（自动为北侧镜面冰湖雕出下沉湖盆，确保绝不穿模冰面！）
  const terrainGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(360, 360, 148, 148);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const zWorld = pos.getZ(i) + 10;

      const distPlaza = Math.hypot(x, zWorld);
      const plazaFlat = THREE.MathUtils.smoothstep(distPlaza, 26, 46);

      // 入口灯影小路平地掩码
      let pathFlat = 1;
      if (zWorld >= PATH_END_Z - 4 && zWorld <= PATH_START_Z + 12) {
        const dx = Math.abs(x - getPathCenterX(zWorld));
        pathFlat = THREE.MathUtils.smoothstep(dx, 6.2, 18);
      }

      // 滨湖冰湖与左右双地标基台平地掩码
      const lakeNorm = Math.hypot(x / 52, (zWorld + 58) / 33);
      const lakeFlat = THREE.MathUtils.smoothstep(lakeNorm, 1.02, 1.34);

      const palacePad = THREE.MathUtils.smoothstep(Math.hypot(x + 26, zWorld + 66), 18, 30);
      const ferrisPad = THREE.MathUtils.smoothstep(Math.hypot(x - 27.5, zWorld + 69), 17, 29);

      // 广场北侧通向湖岸的观景栈道走廊保持平缓
      let northPromenadeFlat = 1;
      if (zWorld >= -34 && zWorld <= -16) {
        northPromenadeFlat = THREE.MathUtils.smoothstep(Math.abs(x), 18, 30);
      }

      const mask = plazaFlat * pathFlat * lakeFlat * palacePad * ferrisPad * northPromenadeFlat;
      const hills =
        (Math.sin(x * 0.045) * Math.cos(zWorld * 0.045) * 2.8 +
          Math.sin(x * 0.11 + zWorld * 0.08) * 0.95 +
          Math.max(0, (distPlaza - 68) * 0.075)) *
        mask;

      // 冰湖水面下方微凹至 y = -0.65（在宫殿和摩天轮岸台处平稳回升至 y=0），防止穿模
      const shoreLift = palacePad * ferrisPad;
      const basinDip = (1 - THREE.MathUtils.smoothstep(lakeNorm, 0.88, 1.05)) * 0.68 * shoreLift;
      pos.setY(i, Math.max(0, hills) - basinDip);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  // 8 栋独一无二的霍格莫德精品魔法店铺（4 种截然不同建筑原型 × 8 种招牌、配色与主题装饰）
  const shops = useMemo<HogsmeadeShopSpec[]>(
    () => [
      // === 广场左侧四家 ===
      {
        id: 'three-broomsticks',
        name: 'THREE BROOMSTICKS',
        subtitle: 'Warm Butterbeer & Hearth',
        archetype: 'TWIN_GABLE_INN',
        position: [-20.0, 0, 17.6],
        rotationY: Math.PI * 0.28,
        width: 9.2,
        depth: 7.6,
        wallHeight: 6.5,
        roofHeight: 6.1,
        wallTint: '#cbbba4',
        accentColor: '#4f1b1d',
        signBg: '#3d1514',
        chimneyTilt: 0.08,
        chimneySide: -1,
        windowKind: 'cozy0',
      },
      {
        id: 'ollivanders',
        name: 'OLLIVANDERS',
        subtitle: 'Makers of Fine Wands',
        archetype: 'CROOKED_TOWER',
        position: [-26.4, 0, 5.4],
        rotationY: Math.PI * 0.36,
        width: 8.8,
        depth: 7.6,
        wallHeight: 7.0,
        roofHeight: 6.6,
        wallTint: '#9fa6b5',
        accentColor: '#25263d',
        signBg: '#191a2e',
        chimneyTilt: -0.07,
        chimneySide: 1,
        windowKind: 'cozy1',
      },
      {
        id: 'owl-post',
        name: 'OWL POST',
        subtitle: 'Wizarding Mail & Parcels',
        archetype: 'OWL_POST_MANOR',
        position: [-24.8, 0, -8.5],
        rotationY: Math.PI * 0.24,
        width: 8.6,
        depth: 7.2,
        wallHeight: 6.4,
        roofHeight: 5.8,
        wallTint: '#b4afa8',
        accentColor: '#5c2224',
        signBg: '#3e1819',
        chimneyTilt: 0.09,
        chimneySide: -1,
        windowKind: 'cozy0',
      },
      {
        id: 'gladrags',
        name: 'GLADRAGS',
        subtitle: 'Fine Wizardwear & Cloaks',
        archetype: 'SWEETSHOP_BAY',
        position: [-27.5, 0, -21.2],
        rotationY: Math.PI * 0.24,
        width: 8.2,
        depth: 6.8,
        wallHeight: 6.0,
        roofHeight: 5.7,
        wallTint: '#c9c4d6',
        accentColor: '#253959',
        signBg: '#182742',
        awningColors: ['#213a63', '#e8d9b5'],
        chimneyTilt: -0.06,
        chimneySide: 1,
        windowKind: 'cozy1',
      },

      // === 广场右侧四家 ===
      {
        id: 'honeydukes',
        name: 'HONEYDUKES',
        subtitle: 'Finest Wizarding Sweets',
        archetype: 'SWEETSHOP_BAY',
        position: [20.0, 0, 17.6],
        rotationY: -Math.PI * 0.28,
        width: 9.0,
        depth: 7.6,
        wallHeight: 6.6,
        roofHeight: 6.2,
        wallTint: '#b6dfd0', // 标志性蜂蜜公爵薄荷奶油绿
        accentColor: '#a62646', // 糖果樱桃红框
        signBg: '#691731',
        awningColors: ['#c22749', '#f7f1df'],
        chimneyTilt: -0.08,
        chimneySide: 1,
        windowKind: 'sweet',
      },
      {
        id: 'zonkos',
        name: "ZONKO'S",
        subtitle: 'Jokes & Tricks Emporium',
        archetype: 'CROOKED_TOWER',
        position: [26.4, 0, 5.4],
        rotationY: -Math.PI * 0.36,
        width: 8.8,
        depth: 7.6,
        wallHeight: 7.1,
        roofHeight: 6.5,
        wallTint: '#cfa398', // 温暖砖红童话外墙
        accentColor: '#7a251d',
        signBg: '#4d1914',
        chimneyTilt: 0.08,
        chimneySide: -1,
        windowKind: 'sweet',
      },
      {
        id: 'puddifoot',
        name: 'MADAM PUDDIFOOT',
        subtitle: 'Holiday Tea & Cakes',
        archetype: 'TWIN_GABLE_INN',
        position: [24.8, 0, -8.5],
        rotationY: -Math.PI * 0.24,
        width: 8.6,
        depth: 7.4,
        wallHeight: 6.3,
        roofHeight: 5.9,
        wallTint: '#e0cfc8', // 温暖奶油粉白
        accentColor: '#78263b',
        signBg: '#4f1828',
        awningColors: ['#8c2a44', '#f5e7d6'],
        chimneyTilt: -0.09,
        chimneySide: 1,
        windowKind: 'cozy0',
      },
      {
        id: 'tomes-scrolls',
        name: 'TOMES & SCROLLS',
        subtitle: 'Rare Books & Charms',
        archetype: 'OWL_POST_MANOR',
        position: [27.5, 0, -21.2],
        rotationY: -Math.PI * 0.24,
        width: 8.2,
        depth: 6.8,
        wallHeight: 6.1,
        roofHeight: 5.6,
        wallTint: '#aeb8bd',
        accentColor: '#1d3c34',
        signBg: '#152e27',
        chimneyTilt: 0.06,
        chimneySide: -1,
        windowKind: 'cozy1',
      },
    ],
    []
  );

  // 计算每家店铺烟囱口世界坐标供动态上升炊烟使用
  const chimneyWorldOrigins = useMemo<[number, number, number][]>(() => {
    return shops.map((c) => {
      const jetty = c.archetype === 'OWL_POST_MANOR' ? 0.2 : 0.48;
      const upperW = c.width + jetty * 1.4;
      const upperD = c.depth + jetty * 1.5;
      const local = new THREE.Vector3(
        c.chimneySide * (upperW * 0.3) - Math.sin(c.chimneyTilt) * 4.2,
        0.92 + c.wallHeight + c.roofHeight * 0.48 + Math.cos(c.chimneyTilt) * 4.2,
        -upperD * 0.12
      );
      local.applyAxisAngle(new THREE.Vector3(0, 1, 0), c.rotationY);
      return [c.position[0] + local.x, c.position[1] + local.y, c.position[2] + local.z];
    });
  }, [shops]);

  // 外围山谷超密覆雪冷杉林（320+ 棵 GPU 合批松树，密集环绕新圣诞小镇、镇道间隙、冰湖岸与山麓，彻底消除空旷感！）
  const outerForest = useMemo<PineInstance[]>(() => {
    let seed = 77719;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const arr: PineInstance[] = [];

    // 1. 镇街间隙与屋旁点缀的暖灯圣诞树（全部精准避开店铺门口、东西巷道 z=-1.5、商业街 z=34 与教堂前广场！）
    const townTreeSpots: [number, number, number][] = [
      [-33.5, 20.5, 1.0], [-33.5, 11.5, 1.0], [-33.5, -14.8, 1.0],
      [33.5, 20.5, 1.0], [33.5, 11.5, 1.0], [33.5, -14.8, 1.0],
      [-46.5, 25.5, 1.15], [-46.5, 11.0, 1.1], [-46.5, -3.5, 1.15], [-46.5, -17.5, 1.1],
      [46.5, 25.5, 1.15], [46.5, 11.0, 1.1], [46.5, -3.5, 1.15], [46.5, -17.5, 1.1],
      [-34.5, 45.5, 1.15], [-19.0, 48.5, 1.1], [19.0, 48.5, 1.1], [34.5, 45.5, 1.15],
      [-50.5, -36.0, 1.2], [49.0, -34.0, 1.2],
    ];
    townTreeSpots.forEach(([x, z, sc], idx) => {
      arr.push({ x, y: 0, z, scale: sc, rotY: idx * 0.9, lit: true });
    });

    // 2. 360° 环绕整座圣诞小镇的外围密林带（r = 56..98m，严格过滤所有道路、店铺与教堂区域）
    for (let i = 0; i < 230; i++) {
      const angle = (i / 230) * Math.PI * 2 + (rand() - 0.5) * 0.04;
      // 保留正南入口小路走廊
      if (Math.sin(angle) > 0.82 && Math.abs(Math.cos(angle)) < 0.16) continue;
      const radius = 56 + rand() * 44;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      // 避开冰湖水面、教堂、冰晶宫与摩天轮
      if (z < -26 && Math.abs(x) < 52) continue;
      if (Math.hypot(x + 39.5, z + 39.5) < 16) continue;
      if (Math.hypot(x + 32, z + 68) < 20) continue;
      if (Math.hypot(x - 27.5, z + 69) < 18) continue;
      arr.push({
        x,
        y: 0,
        z,
        scale: 1.25 + rand() * 1.1,
        rotY: rand() * Math.PI * 2,
        lit: radius < 70 && i % 3 === 0,
      });
    }

    // 3. 冰湖东西远岸与城堡山脚层叠冷杉群（衬托冰晶宫、摩天轮与童话城堡！）
    for (let j = 0; j < 76; j++) {
      const side = j % 2 === 0 ? -1 : 1;
      const x = side * (56 + rand() * 36);
      const z = -34 - rand() * 72;
      arr.push({
        x,
        y: 0,
        z,
        scale: 1.4 + rand() * 1.15,
        rotY: rand() * Math.PI * 2,
        lit: j < 26,
      });
    }

    // 4. 北岸城堡山脚左右护卫林带（柔和衔接湖岸与雪山）
    for (let k = 0; k < 28; k++) {
      const side = k % 2 === 0 ? -1 : 1;
      const x = side * (24 + rand() * 42);
      const z = -94 - rand() * 22;
      arr.push({
        x,
        y: 0,
        z,
        scale: 1.5 + rand() * 1.0,
        rotY: rand() * Math.PI * 2,
        lit: k < 10,
      });
    }
    return arr;
  }, []);

  const plazaLamps: [number, number, number][] = [
    [-14.8, 0, 12.6],
    [14.8, 0, 12.6],
    [-19.2, 0, -2.5],
    [19.2, 0, -2.5],
    [-8.8, 0, -22.8],
    [8.8, 0, -22.8],
  ];

  return (
    <group>
      {/* 起伏自然的冬日积雪山谷大地 */}
      <mesh geometry={terrainGeo} position={[0, 0, 10]} receiveShadow>
        <meshStandardMaterial
          map={snowPBR.map}
          normalMap={snowPBR.normalMap}
          normalScale={new THREE.Vector2(0.95, 0.95)}
          roughnessMap={snowPBR.roughnessMap}
          roughness={0.94}
          metalness={0.02}
        />
      </mesh>

      {/* 湿润覆雪圆形鹅卵石广场 */}
      <mesh position={[0, 0.04, 0]} receiveShadow>
        <cylinderGeometry args={[21.8, 22.1, 0.08, 72]} />
        <meshStandardMaterial
          map={plazaCobblePBR.map}
          normalMap={plazaCobblePBR.normalMap}
          normalScale={new THREE.Vector2(1.5, 1.5)}
          roughnessMap={plazaCobblePBR.roughnessMap}
          roughness={1.0}
          metalness={0.14}
        />
      </mesh>

      {/* 广场北侧直通镜面冰湖的湿润鹅卵石观景漫步道 */}
      <mesh position={[0, 0.045, -24.5]} receiveShadow>
        <boxGeometry args={[17.2, 0.09, 9.6]} />
        <meshStandardMaterial
          map={plazaCobblePBR.map}
          normalMap={plazaCobblePBR.normalMap}
          normalScale={new THREE.Vector2(1.4, 1.4)}
          roughnessMap={plazaCobblePBR.roughnessMap}
          roughness={1.0}
          metalness={0.14}
        />
      </mesh>

      {/* 广场外缘石砌环 */}
      <mesh position={[0, 0.14, 0]} rotation={[Math.PI / 2, 0, 0]} receiveShadow>
        <torusGeometry args={[21.85, 0.38, 10, 80]} />
        <meshStandardMaterial map={stonePBR.map} normalMap={stonePBR.normalMap} roughness={0.9} />
      </mesh>

      {/* 精雕中央八角形石砌花坛底座 + 环树圣诞蒸汽小火车 */}
      <CentralTreePedestal stonePBR={stonePBR} snowPBR={snowPBR} onClickTrain={onTriggerTreeMagic} />

      {/* 8 栋各具特色的霍格莫德精品圣诞魔法店铺 */}
      {shops.map((spec) => (
        <BespokeHogsmeadeShop
          key={spec.id}
          spec={spec}
          plasterPBR={plasterPBR}
          stonePBR={stonePBR}
          timberPBR={timberPBR}
          snowPBR={snowPBR}
          windowTex={windowTextures[spec.windowKind]}
        />
      ))}

      {/* 凌空跨过广场与小路入口的圣诞暖金彩灯拱串 */}
      <OverheadFestoonLights />

      {/* 实时动态飘升的烟囱炊烟 */}
      <ChimneySmokeSystem origins={chimneyWorldOrigins} />

      {/* 绘本级雪地积雪堆、霜晶微闪、入口红丝绒蝴蝶结松枝灯拱、木栅栏与梦幻樱花粉迷你树 */}
      <StorybookSnowAndDecor snowPBR={snowPBR} />

      {/* 霍格莫德鲜活冬日生活气息（26位漫步/热聊/烤火居民、黄油啤酒摊、火盆、长椅、雪人、飞鸮） */}
      <VillageLife onOpenShop={onOpenShop} onTalkNpc={onTalkNpc} />

      {/* 360° 连通圣诞童话城镇扩展区（18 栋彩带彩灯木屋、连通镇道、10 座雪人、28 盏路灯与 22 位新增小镇居民） */}
      <ChristmasTownExpansion onTalkNpc={onTalkNpc} />

      {/* 尖顶石砌哥特圣诞教堂 & 高耸钟楼（含彩绘玫瑰窗、可摆动铜钟震落积雪、6 盏可逐一点亮玻璃烛灯与长椅） */}
      <ChristmasChurch onNotify={onNotify} />

      {/* 3D 炭火烤红薯小推车（带大木轮、发光炭火烤炉、整齐烤红薯与持续上升热气，点击即可买吃烤红薯） */}
      <SweetPotatoCart onInteract={() => onOpenShop?.('sweet-potato-cart')} />

      {/* 4 栋透明落地玻璃、可推门 360° 探索精细 3D 室内的特色小店（盲盒扭蛋馆 / 服装屋 / 烘焙屋 / 花艺馆） */}
      {interiorCallbacks && <InteractiveShopInteriors {...interiorCallbacks} />}

      {/* 环境物理微反馈（14 簇走过晃动掉雪矮灌木）+ 空间呼吸光圈与头顶小图标引导 */}
      <InteractiveProps />

      {/* 绘本级「满满当当」溢出装饰（奶油厚雪 + 松枝花环蝴蝶结礼盒山 + 橘金染雪 + 二楼阳台挥手 & 气球扎堆小剧场！） */}
      <StorybookDensity onTalkNpc={onTalkNpc} />

      {/* 双线叙事小游戏 3D 精雕地标（雪地小红薯菜园 + 冬日红苹果树 + 彩窗星尘魔法台 + 通关双线互通彩蛋！） */}
      {storyLandmarks && <StoryLandmarks {...storyLandmarks} />}

      {/* 广场边缘精雕维多利亚复古路灯 + 暖光地面溢光光斑（法则 1/6：让暖灯与透明玻璃橱窗真正照亮湿石板与雪面！） */}
      {plazaLamps.map((pos, idx) => (
        <group key={idx}>
          <VictorianStreetlamp position={pos} withPointLight={false} />
          <mesh position={[pos[0], 0.1, pos[2]]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[3.6, 20]} />
            <meshBasicMaterial
              color="#ffb44c"
              transparent
              opacity={0.12}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        </group>
      ))}
      {/* 4 栋精品透明玻璃街铺门前橱窗溢光暖斑 */}
      {[-25.2, -12.2, 12.2, 25.2].map((sx, si) => (
        <mesh key={`shop-spill-${si}`} position={[sx, 0.095, 31.8]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[6.8, 3.4]} />
          <meshBasicMaterial
            color="#ffc264"
            transparent
            opacity={0.14}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      ))}

      {/* 外围山谷高清覆雪冷杉林 */}
      <RealisticPineForest instances={outerForest} lightsPerLitTree={95} />
    </group>
  );
};
