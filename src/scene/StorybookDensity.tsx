import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  createGiftWrapTextures,
  createSnowPBR,
  createTimberWoodPBR,
} from './pbrTextures';
import { CuteCharacterFigure, type CharacterId } from './CuteCharacters';
import { INTERIOR_SHOP_SPOTS } from './interactionState';

let cachedTangerineGlowTex: THREE.CanvasTexture | null = null;
function getTangerineGlowTexture(): THREE.CanvasTexture {
  if (cachedTangerineGlowTex) return cachedTangerineGlowTex;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 124);
  grad.addColorStop(0, 'rgba(255, 168, 56, 0.92)');
  grad.addColorStop(0.38, 'rgba(255, 134, 38, 0.48)');
  grad.addColorStop(0.72, 'rgba(240, 102, 26, 0.14)');
  grad.addColorStop(1, 'rgba(240, 102, 26, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedTangerineGlowTex = tex;
  return tex;
}

/**
 * 立体雕塑级红丝绒大蝴蝶结（双耳圆弧环 + 中心结 + 飘垂双缎带）
 */
const SculptedVelvetBow = ({
  position,
  scale = 1,
  color = '#d41b2c',
}: {
  position: [number, number, number];
  scale?: number;
  color?: string;
}) => (
  <group position={position} scale={[scale, scale, scale]}>
    {/* 左右立体环耳 */}
    <mesh position={[-0.24, 0.04, 0]} rotation={[0, 0.28, 0.22]} scale={[1.15, 0.72, 0.55]}>
      <torusGeometry args={[0.2, 0.075, 8, 16]} />
      <meshStandardMaterial color={color} emissive="#5e0810" emissiveIntensity={0.28} roughness={0.55} />
    </mesh>
    <mesh position={[0.24, 0.04, 0]} rotation={[0, -0.28, -0.22]} scale={[1.15, 0.72, 0.55]}>
      <torusGeometry args={[0.2, 0.075, 8, 16]} />
      <meshStandardMaterial color={color} emissive="#5e0810" emissiveIntensity={0.28} roughness={0.55} />
    </mesh>
    {/* 中心丝绒结 */}
    <mesh>
      <sphereGeometry args={[0.11, 10, 10]} />
      <meshStandardMaterial color={color} emissive="#6c0a12" emissiveIntensity={0.3} roughness={0.5} />
    </mesh>
    {/* 双条下垂缎带 */}
    <mesh position={[-0.14, -0.32, 0.02]} rotation={[0, 0, -0.22]}>
      <boxGeometry args={[0.12, 0.52, 0.04]} />
      <meshStandardMaterial color={color} roughness={0.58} />
    </mesh>
    <mesh position={[0.14, -0.32, 0.02]} rotation={[0, 0, 0.22]}>
      <boxGeometry args={[0.12, 0.52, 0.04]} />
      <meshStandardMaterial color={color} roughness={0.58} />
    </mesh>
  </group>
);

/**
 * 精致绑带圣诞礼盒堆（使用节日印花贴图 + 十字金缎带 + 顶部蝶结）
 */
const OverflowingGiftPile = ({
  position,
  rotationY = 0,
  giftTextures,
}: {
  position: [number, number, number];
  rotationY?: number;
  giftTextures: THREE.Texture[];
}) => {
  const boxes = [
    { pos: [0, 0.34, 0] as [number, number, number], size: [0.76, 0.68, 0.72] as [number, number, number], rot: 0.14, tex: 0 },
    { pos: [0.68, 0.24, 0.24] as [number, number, number], size: [0.54, 0.48, 0.52] as [number, number, number], rot: -0.35, tex: 1 },
    { pos: [-0.62, 0.26, 0.28] as [number, number, number], size: [0.58, 0.52, 0.54] as [number, number, number], rot: 0.42, tex: 2 },
    { pos: [0.06, 0.88, -0.04] as [number, number, number], size: [0.44, 0.4, 0.44] as [number, number, number], rot: -0.28, tex: 3 },
  ];
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {boxes.map((b, i) => (
        <group key={i} position={b.pos} rotation={[0, b.rot, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={b.size} />
            <meshStandardMaterial
              map={giftTextures[b.tex % giftTextures.length]}
              roughness={0.52}
              metalness={0.08}
            />
          </mesh>
          {/* 十字鎏金丝带 */}
          <mesh>
            <boxGeometry args={[b.size[0] + 0.025, b.size[1] + 0.025, 0.085]} />
            <meshStandardMaterial color="#f5ce66" metalness={0.78} roughness={0.26} />
          </mesh>
          <mesh>
            <boxGeometry args={[0.085, b.size[1] + 0.025, b.size[2] + 0.025]} />
            <meshStandardMaterial color="#f5ce66" metalness={0.78} roughness={0.26} />
          </mesh>
          <mesh position={[0, b.size[1] * 0.5 + 0.06, 0]}>
            <torusGeometry args={[0.09, 0.032, 6, 12]} />
            <meshStandardMaterial color="#ffd874" metalness={0.82} roughness={0.22} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/**
 * 随微风轻晃的彩色发光气球束（牵在逛街小伙伴手里，瞬间拉出绘本节庆氛围！）
 */
const FloatingBalloonCluster = ({
  position,
  phase = 0,
}: {
  position: [number, number, number];
  phase?: number;
}) => {
  const clusterRef = useRef<THREE.Group>(null);
  const balloons = [
    { pos: [-0.22, 1.55, 0.05] as [number, number, number], color: '#ff4d6d', em: '#9e1932' },
    { pos: [0.22, 1.72, -0.06] as [number, number, number], color: '#ffd166', em: '#a87412' },
    { pos: [0.0, 1.88, 0.14] as [number, number, number], color: '#4cc9f0', em: '#1a688a' },
  ];

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (clusterRef.current) {
      clusterRef.current.rotation.z = Math.sin(t * 1.9 + phase) * 0.11;
      clusterRef.current.rotation.x = Math.cos(t * 1.5 + phase) * 0.07;
    }
  });

  return (
    <group position={position}>
      <group ref={clusterRef}>
        {balloons.map((b, i) => (
          <group key={i}>
            {/* 细气球绳 */}
            <mesh position={[b.pos[0] * 0.5, b.pos[1] * 0.5, b.pos[2] * 0.5]} rotation={[0, 0, -b.pos[0] * 0.65]}>
              <cylinderGeometry args={[0.008, 0.008, b.pos[1], 4]} />
              <meshBasicMaterial color="#e8edf8" transparent opacity={0.7} />
            </mesh>
            {/* 饱满圆润清漆高光气球 */}
            <mesh position={b.pos} scale={[0.92, 1.12, 0.92]}>
              <sphereGeometry args={[0.24, 14, 12]} />
              <meshStandardMaterial
                color={b.color}
                emissive={b.em}
                emissiveIntensity={0.62}
                roughness={0.14}
                metalness={0.08}
              />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
};

/**
 * 广场与商业街二楼满缠松枝花环的观景木阳台（小伙伴在二楼挥手仰望漫天烟花！）
 */
const FestiveBalconyScene = ({
  position,
  rotationY,
  charA,
  charB,
  timberPBR,
  snowPBR,
  phase,
}: {
  position: [number, number, number];
  rotationY: number;
  charA: CharacterId;
  charB?: CharacterId;
  timberPBR: ReturnType<typeof createTimberWoodPBR>;
  snowPBR: ReturnType<typeof createSnowPBR>;
  phase: number;
}) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    {/* 实木挑出阳台底板 + 雕花斜托架 */}
    <mesh position={[0, 0, 0]} castShadow receiveShadow>
      <boxGeometry args={[3.8, 0.22, 1.45]} />
      <meshStandardMaterial map={timberPBR.map} normalMap={timberPBR.normalMap} color="#58341e" roughness={0.82} />
    </mesh>
    {[-1.4, 0, 1.4].map((bx, i) => (
      <mesh key={i} position={[bx, -0.32, -0.3]} rotation={[0.6, 0, 0]}>
        <boxGeometry args={[0.18, 0.72, 0.18]} />
        <meshStandardMaterial map={timberPBR.map} color="#462816" roughness={0.84} />
      </mesh>
    ))}
    {/* 栏杆扶手 + 密集缠绕厚松枝花环 + 奶油顶雪 + 暖黄灯珠 */}
    <mesh position={[0, 0.72, 0.66]}>
      <boxGeometry args={[3.85, 0.12, 0.12]} />
      <meshStandardMaterial map={timberPBR.map} color="#58341e" roughness={0.82} />
    </mesh>
    {[-1.75, -1.05, -0.35, 0.35, 1.05, 1.75].map((px, pi) => (
      <mesh key={pi} position={[px, 0.38, 0.66]}>
        <boxGeometry args={[0.1, 0.68, 0.1]} />
        <meshStandardMaterial color="#6e4327" roughness={0.84} />
      </mesh>
    ))}
    {/* 厚松枝花环波浪垂挂 */}
    {[-1.2, 0, 1.2].map((gx, gi) => (
      <mesh key={gi} position={[gx, 0.56, 0.78]} rotation={[0, 0, Math.PI]}>
        <torusGeometry args={[0.58, 0.16, 7, 14, Math.PI]} />
        <meshStandardMaterial color="#18522e" roughness={0.86} />
      </mesh>
    ))}
    <mesh position={[0, 0.84, 0.66]} scale={[1.0, 0.45, 0.65]}>
      <boxGeometry args={[3.8, 0.24, 0.28]} />
      <meshStandardMaterial map={snowPBR.map} color="#e8f3ff" roughness={0.85} />
    </mesh>
    <SculptedVelvetBow position={[0, 0.7, 0.92]} scale={0.72} />
    {Array.from({ length: 9 }).map((_, li) => (
      <mesh key={li} position={[-1.6 + li * 0.4, 0.52 + Math.sin(li * 1.1) * 0.12, 0.92]}>
        <sphereGeometry args={[0.075, 6, 6]} />
        <meshStandardMaterial
          color="#fff4c4"
          emissive="#ffae32"
          emissiveIntensity={3.1}
          toneMapped={false}
        />
      </mesh>
    ))}
    {/* 二楼阳台挥手看烟花的小伙伴！ */}
    <group position={[charB ? -0.52 : 0, 0.12, 0.05]}>
      <CuteCharacterFigure characterId={charA} action="wave" phase={phase} scale={0.82} />
    </group>
    {charB && (
      <group position={[0.54, 0.12, 0.05]}>
        <CuteCharacterFigure characterId={charB} action="lookUp" phase={phase + 1.4} scale={0.82} />
      </group>
    )}
  </group>
);

/**
 * 绘本级「满满当当」溢出感装饰 + 奶油圆润厚雪 + 橘金雪地溢光 + 扎堆生活小剧场
 * （全程 0 新增 pointLight，InstancedMesh 奶油雪团 + 柔和 Additive 橘金溢光，高帧率拉满绘本密度！）
 */
export const StorybookDensity = ({
  onTalkNpc,
}: {
  onTalkNpc?: (charId: CharacterId) => void;
}) => {
  const snowPBR = useMemo(() => createSnowPBR(4), []);
  const timberPBR = useMemo(() => createTimberWoodPBR(2, 2), []);
  const giftTextures = useMemo(() => createGiftWrapTextures(), []);
  const glowTex = useMemo(() => getTangerineGlowTexture(), []);
  const snowDriftRef = useRef<THREE.InstancedMesh>(null);

  // 84 团圆润奶油状厚雪墩（柔和包裹广场石环、商店墙脚、路缘与拱桥边，彻底软化生硬几何直角！）
  const creamyDrifts = useMemo(() => {
    const arr: { pos: [number, number, number]; scale: [number, number, number]; rot: number }[] = [];
    // 1. 广场外环柔和奶油雪边（28 团）
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      // 让开南北主干道口
      if (Math.abs(Math.sin(a)) > 0.82 && Math.abs(Math.cos(a)) < 0.35) continue;
      const r = 21.8 + ((i * 7) % 3) * 0.45;
      arr.push({
        pos: [Math.cos(a) * r, 0.16, Math.sin(a) * r],
        scale: [1.45 + (i % 3) * 0.42, 0.46 + (i % 2) * 0.18, 1.15 + ((i + 1) % 3) * 0.3],
        rot: a,
      });
    }
    // 2. 4 栋透明玻璃街铺门角与墙脚奶油雪堆（24 团）
    INTERIOR_SHOP_SPOTS.forEach((s, si) => {
      [-3.8, -2.5, 2.5, 3.8, -4.1, 4.1].forEach((ox, oi) => {
        const oz = oi < 4 ? 3.25 : 0.4;
        arr.push({
          pos: [s.pos[0] + ox, 0.14, s.pos[2] + oz],
          scale: [0.95 + ((si + oi) % 3) * 0.25, 0.38 + (oi % 2) * 0.14, 0.85],
          rot: (si + oi) * 0.7,
        });
      });
    });
    // 3. 滨湖大道与霍格莫德店铺门角奶油雪团（32 团）
    const extraSpots: [number, number][] = [
      [-16.5, 19.5], [16.5, 19.5], [-21.5, 11.2], [21.5, 11.2],
      [-21.2, -3.5], [21.2, -3.5], [-19.5, -16.8], [19.5, -16.8],
      [-10.2, 23.8], [10.2, 23.8], [-8.8, 30.2], [8.8, 30.2],
      [-31.2, 29.8], [31.2, 29.8], [-22.5, -26.5], [22.5, -26.5],
      [6.2, -26.2], [17.4, -26.2], [-6.8, -28.0], [6.8, -28.0],
    ];
    extraSpots.forEach(([x, z], idx) => {
      arr.push({
        pos: [x, 0.16, z],
        scale: [1.35 + (idx % 3) * 0.35, 0.44 + (idx % 2) * 0.18, 1.15],
        rot: idx * 0.9,
      });
    });
    return arr;
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    creamyDrifts.forEach((d, i) => {
      dummy.position.set(d.pos[0], d.pos[1], d.pos[2]);
      dummy.rotation.set(0, d.rot, 0);
      dummy.scale.set(d.scale[0], d.scale[1], d.scale[2]);
      dummy.updateMatrix();
      snowDriftRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (snowDriftRef.current) snowDriftRef.current.instanceMatrix.needsUpdate = true;
  }, [creamyDrifts]);

  // 橘金色滚烫门窗/人群溢光染雪位置（把冷蓝紫雪地和旁边的人都染暖！）
  const tangerineSpills: { pos: [number, number, number]; size: number; opacity: number }[] = useMemo(
    () => [
      // 4 栋精品小店门前浓烈橘金染雪
      ...INTERIOR_SHOP_SPOTS.map((s) => ({
        pos: [s.pos[0], 0.115, s.pos[2] + 4.3] as [number, number, number],
        size: 8.4,
        opacity: 0.34,
      })),
      // 烤红薯车、黄油啤酒车与两座火盆橘金溢光
      { pos: [12.0, 0.115, 10.6], size: 7.4, opacity: 0.38 },
      { pos: [-10.6, 0.115, 6.0], size: 7.6, opacity: 0.36 },
      { pos: [11.4, 0.115, 7.2], size: 6.4, opacity: 0.32 },
      { pos: [-13.2, 0.115, -5.2], size: 6.4, opacity: 0.32 },
      // 霍格莫德左右 6 栋暖窗店铺门前雪地染黄
      { pos: [-16.6, 0.115, 15.6], size: 7.8, opacity: 0.3 },
      { pos: [16.6, 0.115, 15.6], size: 7.8, opacity: 0.3 },
      { pos: [-22.4, 0.115, 4.6], size: 7.2, opacity: 0.28 },
      { pos: [22.4, 0.115, 4.6], size: 7.2, opacity: 0.28 },
      { pos: [-21.0, 0.115, -8.2], size: 7.0, opacity: 0.26 },
      { pos: [21.0, 0.115, -8.2], size: 7.0, opacity: 0.26 },
      // 滨湖热饮市集 & 主树前合影群脚下暖光
      { pos: [-13.2, 0.115, -18.8], size: 7.4, opacity: 0.32 },
      { pos: [13.2, 0.115, -18.8], size: 7.4, opacity: 0.32 },
      { pos: [0.5, 0.115, 10.6], size: 9.8, opacity: 0.26 },
    ],
    []
  );

  // 盲盒店 / 礼品屋门口扎堆围观橱窗 + 拿彩色气球逛街的小伙伴小剧场
  const bustlingGroups = useMemo(
    () => [
      // 盲盒店（x=-25.2, z=27.2）门前扎堆围观橱窗的 3 位小伙伴
      { pos: [-26.7, 0.08, 31.4] as [number, number, number], rotY: Math.PI + 0.35, charId: 'chiikawa' as CharacterId, action: 'wave' as const, balloon: true, phase: 0.3 },
      { pos: [-25.6, 0.08, 31.8] as [number, number, number], rotY: Math.PI - 0.15, charId: 'hachiware' as CharacterId, action: 'chat' as const, balloon: false, phase: 1.4 },
      { pos: [-24.4, 0.08, 31.5] as [number, number, number], rotY: Math.PI - 0.42, charId: 'usagi' as CharacterId, action: 'wave' as const, balloon: false, phase: 2.5 },
      // 服装屋（x=-12.2, z=27.2）门口指指点点的 2 位小伙伴 + 气球
      { pos: [-13.4, 0.08, 31.6] as [number, number, number], rotY: Math.PI + 0.25, charId: 'lumei' as CharacterId, action: 'chat' as const, balloon: true, phase: 0.9 },
      { pos: [-12.3, 0.08, 31.8] as [number, number, number], rotY: Math.PI - 0.22, charId: 'korilakkuma' as CharacterId, action: 'chat' as const, balloon: false, phase: 2.1 },
      // 烘焙屋（x=12.2, z=27.2）橱窗前嘴馋的 2 位小伙伴
      { pos: [11.2, 0.08, 31.5] as [number, number, number], rotY: Math.PI + 0.2, charId: 'tonkatsu' as CharacterId, action: 'rubHands' as const, balloon: false, phase: 1.7 },
      { pos: [12.4, 0.08, 31.7] as [number, number, number], rotY: Math.PI - 0.28, charId: 'shirokuma' as CharacterId, action: 'rubHands' as const, balloon: true, phase: 3.1 },
      // 广场前牵彩色气球逛街的小伙伴
      { pos: [-6.4, 0.08, 13.8] as [number, number, number], rotY: 0.45, charId: 'penguin' as CharacterId, action: 'wave' as const, balloon: true, phase: 1.1 },
      { pos: [7.6, 0.08, 13.9] as [number, number, number], rotY: -0.5, charId: 'neko' as CharacterId, action: 'chat' as const, balloon: true, phase: 2.6 },
    ],
    []
  );

  return (
    <group>
      {/* 1. 84 团圆润奶油厚雪软轮廓（InstancedMesh 零负担） */}
      <instancedMesh ref={snowDriftRef} args={[undefined, undefined, creamyDrifts.length]} receiveShadow>
        <sphereGeometry args={[1, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
        <meshStandardMaterial
          map={snowPBR.map}
          normalMap={snowPBR.normalMap}
          color="#e5efff"
          roughness={0.84}
        />
      </instancedMesh>

      {/* 2. 滚烫橘金溢光染雪贴片（冷蓝紫阴影 × 橘金灯火核心对比！） */}
      {tangerineSpills.map((sp, idx) => (
        <mesh key={idx} position={sp.pos} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[sp.size, sp.size]} />
          <meshBasicMaterial
            map={glowTex}
            transparent
            opacity={sp.opacity}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      ))}

      {/* 3. 4 栋精品街铺“满满当当”门框松枝花环拱 + 大红蝴蝶结 + 门角圣诞礼盒山！ */}
      {INTERIOR_SHOP_SPOTS.map((shop, si) => (
        <group key={shop.id} position={shop.pos} rotation={[0, shop.rotY, 0]}>
          {/* 门口厚松枝花环拱框 */}
          <mesh position={[0, 3.45, 3.32]}>
            <torusGeometry args={[1.05, 0.18, 7, 18, Math.PI]} />
            <meshStandardMaterial color="#17522c" roughness={0.86} />
          </mesh>
          <SculptedVelvetBow position={[0, 4.46, 3.46]} scale={0.95} />
          {/* 门前左右窗台下方堆叠礼盒山 */}
          <OverflowingGiftPile position={[-2.95, 0.06, 3.55]} rotationY={0.25} giftTextures={giftTextures} />
          <OverflowingGiftPile position={[2.95, 0.06, 3.55]} rotationY={-0.3} giftTextures={giftTextures} />
          {/* 窗台花环与暖黄小灯珠 */}
          {[-2.26, 2.26].map((wx, wi) => (
            <group key={wi} position={[wx, 0.72, 3.32]}>
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.13, 0.13, 2.55, 8]} />
                <meshStandardMaterial color="#195930" roughness={0.86} />
              </mesh>
              {[-0.9, -0.45, 0, 0.45, 0.9].map((lx, li) => (
                <mesh key={li} position={[lx, 0.06, 0.14]}>
                  <sphereGeometry args={[0.068, 6, 6]} />
                  <meshStandardMaterial
                    color={li % 2 === 0 ? '#fff2bc' : '#ff6b81'}
                    emissive={li % 2 === 0 ? '#ffab2e' : '#ff3355'}
                    emissiveIntensity={2.9}
                    toneMapped={false}
                  />
                </mesh>
              ))}
            </group>
          ))}
          {/* 礼盒点缀小彩灯 */}
          {si % 2 === 0 && <SculptedVelvetBow position={[-3.6, 3.55, 3.35]} scale={0.58} color="#c9182b" />}
        </group>
      ))}

      {/* 4. 广场左右 4 处二楼花环观景木阳台（小伙伴在二楼挥手看烟花！） */}
      <FestiveBalconyScene
        position={[-16.4, 4.35, 14.8]}
        rotationY={Math.PI * 0.28}
        charA="lulu"
        charB="lumei"
        timberPBR={timberPBR}
        snowPBR={snowPBR}
        phase={0.5}
      />
      <FestiveBalconyScene
        position={[16.4, 4.35, 14.8]}
        rotationY={-Math.PI * 0.28}
        charA="chiikawa"
        charB="hachiware"
        timberPBR={timberPBR}
        snowPBR={snowPBR}
        phase={1.8}
      />
      <FestiveBalconyScene
        position={[-22.2, 4.5, 4.2]}
        rotationY={Math.PI * 0.36}
        charA="rilakkuma"
        timberPBR={timberPBR}
        snowPBR={snowPBR}
        phase={2.9}
      />
      <FestiveBalconyScene
        position={[22.2, 4.5, 4.2]}
        rotationY={-Math.PI * 0.36}
        charA="usagi"
        timberPBR={timberPBR}
        snowPBR={snowPBR}
        phase={3.7}
      />

      {/* 5. 礼品店门口扎堆围观群 + 牵彩色气球逛街的小伙伴 */}
      {bustlingGroups.map((g, i) => (
        <group
          key={i}
          position={g.pos}
          rotation={[0, g.rotY, 0]}
          onClick={(e) => {
            if (!onTalkNpc) return;
            e.stopPropagation();
            onTalkNpc(g.charId);
          }}
          onPointerOver={() => {
            if (onTalkNpc) document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            document.body.style.cursor = 'auto';
          }}
        >
          <CuteCharacterFigure characterId={g.charId} action={g.action} phase={g.phase} scale={0.98} />
          {g.balloon && <FloatingBalloonCluster position={[0.42, 0.72, 0.16]} phase={g.phase} />}
        </group>
      ))}
    </group>
  );
};
