import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  createShopSignTexture,
  createStripedAwningTexture,
  createTimberWoodPBR,
  createSoftSmokeTexture,
} from './pbrTextures';
import { getPathCenterX, PATH_END_Z, PATH_START_Z } from './LuminousPathway';
import { CuteCharacterFigure, type CharacterAction, type CharacterId } from './CuteCharacters';
import {
  playerLiveState,
  removeCharacterCollider,
  separateNpcFromCharacters,
  upsertCharacterCollider,
} from './collisionWorld';
import {
  registerInteractableNpc,
  unregisterInteractableNpc,
  type ShopId,
} from './interactionState';

/**
 * 沿暖金灯海小路结伴散步的萌系动画角色群（噜噜&噜妹、Chiikawa三小只、轻松熊&熊妹、角落生物）
 */
const StrollingPathwayVisitors = () => {
  const walkers = useMemo(
    () => [
      { initialZ: 68, offsetX: -1.05, speed: 1.48, charId: 'lulu' as CharacterId, scale: 1.04, phase: 0.2 },
      { initialZ: 67.2, offsetX: -0.15, speed: 1.48, charId: 'lumei' as CharacterId, scale: 1.02, phase: 1.4 },
      { initialZ: 55, offsetX: 1.15, speed: 1.36, charId: 'chiikawa' as CharacterId, scale: 1.0, phase: 2.6 },
      { initialZ: 54.0, offsetX: 0.25, speed: 1.36, charId: 'hachiware' as CharacterId, scale: 1.0, phase: 3.8 },
      { initialZ: 42, offsetX: -0.95, speed: 1.42, charId: 'rilakkuma' as CharacterId, scale: 1.06, phase: 0.9 },
      { initialZ: 41.2, offsetX: -1.85, speed: 1.42, charId: 'korilakkuma' as CharacterId, scale: 1.0, phase: 2.1 },
      { initialZ: 30, offsetX: 1.05, speed: 1.32, charId: 'usagi' as CharacterId, scale: 1.02, phase: 4.2 },
      { initialZ: 28.8, offsetX: 0.12, speed: 1.32, charId: 'shirokuma' as CharacterId, scale: 1.04, phase: 5.1 },
    ],
    []
  );

  const refs = useRef<(THREE.Group | null)[]>([]);
  const zPosRef = useRef<number[]>(walkers.map((w) => w.initialZ));
  const dodgeXRef = useRef<number[]>(walkers.map(() => 0));
  const tmpPos = useRef(new THREE.Vector3());

  useEffect(() => {
    return () => {
      for (let i = 0; i < walkers.length; i++) {
        removeCharacterCollider(`walker-${i}`);
      }
    };
  }, [walkers.length]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    walkers.forEach((w, i) => {
      let z = zPosRef.current[i] - w.speed * dt;
      if (z < PATH_END_Z - 3.5) {
        z = PATH_START_Z - 2;
        dodgeXRef.current[i] = 0;
      }
      zPosRef.current[i] = z;

      const cx = getPathCenterX(z);
      const nextCx = getPathCenterX(z - 1.2);
      const baseX = cx + w.offsetX;
      // 柔和回正横向避让偏移
      dodgeXRef.current[i] = THREE.MathUtils.lerp(dodgeXRef.current[i], 0, Math.min(1, dt * 2.4));

      const radius = 0.56 * w.scale;
      tmpPos.current.set(baseX + dodgeXRef.current[i], 0.09, z);
      separateNpcFromCharacters(`walker-${i}`, tmpPos.current, radius, true);
      // 保持在小路可行走宽度内，同时记录平滑侧让偏移
      tmpPos.current.x = THREE.MathUtils.clamp(tmpPos.current.x, cx - 3.25, cx + 3.25);
      dodgeXRef.current[i] = tmpPos.current.x - baseX;
      zPosRef.current[i] = tmpPos.current.z;

      upsertCharacterCollider(`walker-${i}`, tmpPos.current.x, tmpPos.current.z, radius);

      const grp = refs.current[i];
      if (grp) {
        grp.position.set(tmpPos.current.x, 0.09, tmpPos.current.z);
        // 朝向步行前方（-Z）
        grp.rotation.y = Math.atan2(nextCx - cx, -1.2);
      }
    });
  });

  return (
    <group>
      {walkers.map((w, i) => (
        <group
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          position={[getPathCenterX(w.initialZ) + w.offsetX, 0.09, w.initialZ]}
        >
          <CuteCharacterFigure characterId={w.charId} action="walk" phase={w.phase} scale={w.scale} />
        </group>
      ))}
    </group>
  );
};

/**
 * 热气腾腾的霍格莫德「热黄油啤酒木推车摊」(Hot Butterbeer Cart) + 摊主
 */
const ButterbeerCart = ({
  position,
  rotationY = 0,
  onInteract,
}: {
  position: [number, number, number];
  rotationY?: number;
  onInteract?: () => void;
}) => {
  const timberPBR = useMemo(() => createTimberWoodPBR(2, 2), []);
  const awningTex = useMemo(() => createStripedAwningTexture('#8e1b24', '#f2e4c4'), []);
  const signTex = useMemo(
    () => createShopSignTexture('HOT BUTTERBEER', 'Fresh & Foaming · 2 Sickles', '#4a1c17'),
    []
  );

  const steamRef = useRef<THREE.Group>(null);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (steamRef.current) {
      steamRef.current.children.forEach((c, idx) => {
        const p = (t * 0.45 + idx * 0.33) % 1;
        c.position.y = 1.65 + p * 1.4;
        c.position.x = Math.sin(t * 1.8 + idx) * 0.14;
        const s = 0.5 + p * 0.8;
        c.scale.set(s, s, s);
      });
    }
  });

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={(e) => {
        if (!onInteract) return;
        e.stopPropagation();
        onInteract();
      }}
      onPointerOver={() => {
        if (onInteract) document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* 复古木推车车身 */}
      <mesh position={[0, 0.85, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.4, 1.15, 1.65]} />
        <meshStandardMaterial map={timberPBR.map} normalMap={timberPBR.normalMap} roughness={0.86} />
      </mesh>
      {/* 柜台桌面 */}
      <mesh position={[0, 1.48, 0.08]} castShadow>
        <boxGeometry args={[3.65, 0.14, 1.9]} />
        <meshStandardMaterial color="#422a1b" roughness={0.78} />
      </mesh>
      {/* 两侧大木车轮 */}
      {[-1.78, 1.78].map((wx, i) => (
        <mesh key={i} position={[wx, 0.62, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
          <torusGeometry args={[0.58, 0.075, 8, 18]} />
          <meshStandardMaterial color="#2b1b12" roughness={0.85} />
        </mesh>
      ))}
      {/* 四根棚柱 */}
      {[
        [-1.58, -0.7],
        [1.58, -0.7],
        [-1.58, 0.7],
        [1.58, 0.7],
      ].map(([px, pz], i) => (
        <mesh key={i} position={[px, 2.38, pz]}>
          <cylinderGeometry args={[0.065, 0.07, 1.85, 8]} />
          <meshStandardMaterial color="#2b1b12" roughness={0.85} />
        </mesh>
      ))}
      {/* 红白条纹积雪人字雨棚 */}
      <mesh position={[0, 3.55, 0.45]} rotation={[0.42, 0, 0]} castShadow>
        <boxGeometry args={[3.85, 0.12, 1.35]} />
        <meshStandardMaterial map={awningTex} roughness={0.82} />
      </mesh>
      <mesh position={[0, 3.55, -0.45]} rotation={[-0.42, 0, 0]} castShadow>
        <boxGeometry args={[3.85, 0.12, 1.35]} />
        <meshStandardMaterial map={awningTex} roughness={0.82} />
      </mesh>
      {/* 摊位复古招牌 */}
      <mesh position={[0, 3.25, 1.06]}>
        <planeGeometry args={[2.9, 0.72]} />
        <meshStandardMaterial
          map={signTex}
          emissiveMap={signTex}
          emissive="#ffe2a8"
          emissiveIntensity={0.75}
        />
      </mesh>
      {/* 檐下暖金挂灯 */}
      {[-1.4, -0.7, 0, 0.7, 1.4].map((bx, i) => (
        <mesh key={i} position={[bx, 3.02, 0.94]}>
          <sphereGeometry args={[0.07, 6, 6]} />
          <meshStandardMaterial
            color="#fff0c2"
            emissive="#ffae38"
            emissiveIntensity={3.5}
            toneMapped={false}
          />
        </mesh>
      ))}
      {/* 柜台上的大橡木黄油啤酒桶与冒泡沫的热饮杯 */}
      <mesh position={[-0.95, 1.92, -0.1]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.36, 0.36, 0.95, 12]} />
        <meshStandardMaterial map={timberPBR.map} roughness={0.84} />
      </mesh>
      {[0.2, 0.55, 0.92].map((mx, i) => (
        <group key={i} position={[mx, 1.66, 0.38]}>
          <mesh>
            <cylinderGeometry args={[0.075, 0.065, 0.2, 8]} />
            <meshStandardMaterial color="#b07b38" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.11, 0]}>
            <cylinderGeometry args={[0.072, 0.072, 0.04, 8]} />
            <meshStandardMaterial color="#fff6e0" roughness={0.9} />
          </mesh>
        </group>
      ))}
      {/* 柜台烤肠小炭炉 + 滋滋烤肠串 */}
      <group position={[-0.22, 1.58, 0.36]}>
        <mesh>
          <boxGeometry args={[0.56, 0.14, 0.32]} />
          <meshStandardMaterial color="#2a2420" metalness={0.7} roughness={0.5} />
        </mesh>
        {[-0.16, 0, 0.16].map((sx, si) => (
          <mesh key={si} position={[sx, 0.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <capsuleGeometry args={[0.045, 0.18, 6, 8]} />
            <meshStandardMaterial color="#b8381e" roughness={0.35} />
          </mesh>
        ))}
      </group>
      {/* 袅袅热气 */}
      <group ref={steamRef} position={[0.5, 0, 0.35]}>
        {[0, 1, 2].map((i) => (
          <mesh key={i}>
            <sphereGeometry args={[0.16, 8, 8]} />
            <meshBasicMaterial color="#eef5ff" transparent opacity={0.18} depthWrite={false} />
          </mesh>
        ))}
      </group>
      {/* 摊后热情招手的轻松熊摊主 */}
      <group position={[0.1, 0.22, -1.18]}>
        <CuteCharacterFigure characterId="rilakkuma" action="vendor" phase={1.1} scale={1.08} />
      </group>
    </group>
  );
};

/**
 * 燃烧跃动火焰的复古铸铁暖炉火盆（Glowing Winter Brazier + 实时摇曳火苗 + 上升火星）
 */
const GlowingFireBrazier = ({ position }: { position: [number, number, number] }) => {
  const flameRef = useRef<THREE.Group>(null);
  const sparksRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (flameRef.current) {
      flameRef.current.rotation.y = t * 1.4;
      const flicker = 0.88 + Math.sin(t * 11.5) * 0.12 + Math.cos(t * 7.3) * 0.08;
      flameRef.current.scale.set(1, flicker, 1);
    }
    if (sparksRef.current) {
      sparksRef.current.children.forEach((s, idx) => {
        const life = (t * 0.75 + idx * 0.22) % 1;
        s.position.y = 1.15 + life * 1.85;
        s.position.x = Math.sin(t * 2.5 + idx * 2.1) * (0.12 + life * 0.25);
        s.position.z = Math.cos(t * 2.2 + idx * 1.7) * (0.12 + life * 0.25);
        const sc = 1 - life * 0.75;
        s.scale.set(sc, sc, sc);
      });
    }
  });

  return (
    <group position={position}>
      {/* 铸铁底座与火盆支架 */}
      <mesh position={[0, 0.42, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.44, 0.84, 8]} />
        <meshStandardMaterial color="#171b22" metalness={0.85} roughness={0.48} />
      </mesh>
      <mesh position={[0, 0.94, 0]} castShadow>
        <cylinderGeometry args={[0.62, 0.34, 0.42, 10]} />
        <meshStandardMaterial color="#1a1f28" metalness={0.82} roughness={0.5} />
      </mesh>
      {/* 灼热红炭层 */}
      <mesh position={[0, 1.08, 0]}>
        <cylinderGeometry args={[0.52, 0.46, 0.14, 10]} />
        <meshStandardMaterial
          color="#ff6b22"
          emissive="#ff4400"
          emissiveIntensity={3.2}
          toneMapped={false}
        />
      </mesh>
      {/* 多层摇曳火苗 */}
      <group ref={flameRef} position={[0, 1.12, 0]}>
        <mesh position={[0, 0.36, 0]}>
          <coneGeometry args={[0.32, 0.85, 7]} />
          <meshStandardMaterial
            color="#ff9422"
            emissive="#ff6a00"
            emissiveIntensity={3.6}
            transparent
            opacity={0.9}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[0.06, 0.28, 0.05]} rotation={[0.15, 0, -0.12]}>
          <coneGeometry args={[0.19, 0.62, 6]} />
          <meshStandardMaterial
            color="#fff2b8"
            emissive="#ffd25a"
            emissiveIntensity={4.5}
            toneMapped={false}
          />
        </mesh>
      </group>
      {/* 上升金色火星 */}
      <group ref={sparksRef}>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i}>
            <sphereGeometry args={[0.032, 5, 5]} />
            <meshBasicMaterial color="#ffd56b" toneMapped={false} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

/**
 * 覆雪广场铁艺木长椅
 */
const SnowyParkBench = ({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
      <boxGeometry args={[2.2, 0.1, 0.64]} />
      <meshStandardMaterial color="#3c2618" roughness={0.86} />
    </mesh>
    <mesh position={[0, 0.94, -0.26]} rotation={[-0.18, 0, 0]} castShadow>
      <boxGeometry args={[2.2, 0.52, 0.08]} />
      <meshStandardMaterial color="#3c2618" roughness={0.86} />
    </mesh>
    {/* 椅背轻覆积雪 */}
    <mesh position={[0, 1.21, -0.3]}>
      <boxGeometry args={[2.16, 0.09, 0.14]} />
      <meshStandardMaterial color="#dce6f7" roughness={0.86} />
    </mesh>
    {[-0.92, 0.92].map((lx, i) => (
      <mesh key={i} position={[lx, 0.28, 0]}>
        <boxGeometry args={[0.1, 0.56, 0.62]} />
        <meshStandardMaterial color="#161a22" metalness={0.82} roughness={0.45} />
      </mesh>
    ))}
  </group>
);

/**
 * 可爱奇幻冬日巫师雪人（戴魔法尖帽、学院双色条纹围巾、胡萝卜鼻子与树枝双臂！）
 */
const HogsmeadeSnowman = ({
  position,
  rotationY = 0,
  scarfA = '#a61c24',
  scarfB = '#e5b43c',
  hatColor = '#211c33',
}: {
  position: [number, number, number];
  rotationY?: number;
  scarfA?: string;
  scarfB?: string;
  hatColor?: string;
}) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    <mesh position={[0, 0.52, 0]} castShadow>
      <sphereGeometry args={[0.56, 14, 14]} />
      <meshStandardMaterial color="#dce8f8" roughness={0.88} />
    </mesh>
    <mesh position={[0, 1.24, 0]} castShadow>
      <sphereGeometry args={[0.41, 14, 14]} />
      <meshStandardMaterial color="#e4eefb" roughness={0.86} />
    </mesh>
    <mesh position={[0, 1.78, 0]} castShadow>
      <sphereGeometry args={[0.29, 12, 12]} />
      <meshStandardMaterial color="#ebf3ff" roughness={0.85} />
    </mesh>
    {/* 煤球衣扣 */}
    {[1.05, 1.25, 1.42].map((by, i) => (
      <mesh key={i} position={[0, by, 0.39 - Math.abs(by - 1.24) * 0.15]}>
        <sphereGeometry args={[0.036, 6, 6]} />
        <meshStandardMaterial color="#14161c" roughness={0.8} />
      </mesh>
    ))}
    {/* 树枝双臂 */}
    <mesh position={[-0.48, 1.32, 0.04]} rotation={[0, 0, 0.65]}>
      <cylinderGeometry args={[0.024, 0.032, 0.62, 6]} />
      <meshStandardMaterial color="#422a1b" roughness={0.92} />
    </mesh>
    <mesh position={[0.48, 1.34, 0.04]} rotation={[0, 0, -0.58]}>
      <cylinderGeometry args={[0.024, 0.032, 0.62, 6]} />
      <meshStandardMaterial color="#422a1b" roughness={0.92} />
    </mesh>
    {/* 学院双色条纹围巾 */}
    <mesh position={[0, 1.54, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.28, 0.08, 8, 16]} />
      <meshStandardMaterial color={scarfA} roughness={0.9} />
    </mesh>
    <mesh position={[0.19, 1.31, 0.24]} rotation={[0.15, 0, -0.2]}>
      <boxGeometry args={[0.14, 0.44, 0.06]} />
      <meshStandardMaterial color={scarfA} roughness={0.9} />
    </mesh>
    <mesh position={[0.19, 1.36, 0.246]} rotation={[0.15, 0, -0.2]}>
      <boxGeometry args={[0.145, 0.08, 0.064]} />
      <meshStandardMaterial color={scarfB} roughness={0.9} />
    </mesh>
    <mesh position={[0.19, 1.2, 0.246]} rotation={[0.15, 0, -0.2]}>
      <boxGeometry args={[0.145, 0.08, 0.064]} />
      <meshStandardMaterial color={scarfB} roughness={0.9} />
    </mesh>
    {/* 胡萝卜鼻子与煤球眼睛 */}
    <mesh position={[0, 1.78, 0.34]} rotation={[Math.PI * 0.5, 0, 0]}>
      <coneGeometry args={[0.055, 0.26, 8]} />
      <meshStandardMaterial color="#e86c1f" roughness={0.7} />
    </mesh>
    <mesh position={[-0.09, 1.86, 0.25]}>
      <sphereGeometry args={[0.032, 6, 6]} />
      <meshStandardMaterial color="#14161c" roughness={0.8} />
    </mesh>
    <mesh position={[0.09, 1.86, 0.25]}>
      <sphereGeometry args={[0.032, 6, 6]} />
      <meshStandardMaterial color="#14161c" roughness={0.8} />
    </mesh>
    {/* 标志性微歪巫师尖帽与金帽带 */}
    <group position={[0, 2.0, 0]} rotation={[-0.06, 0, 0.1]}>
      <mesh>
        <cylinderGeometry args={[0.42, 0.45, 0.045, 16]} />
        <meshStandardMaterial color={hatColor} roughness={0.86} />
      </mesh>
      <mesh position={[0, 0.08, 0]}>
        <cylinderGeometry args={[0.24, 0.26, 0.1, 14]} />
        <meshStandardMaterial color="#d8a23c" roughness={0.45} metalness={0.5} />
      </mesh>
      <mesh position={[0, 0.36, -0.02]} rotation={[-0.12, 0, 0.06]}>
        <coneGeometry args={[0.24, 0.66, 14]} />
        <meshStandardMaterial color={hatColor} roughness={0.86} />
      </mesh>
    </group>
  </group>
);

/**
 * 覆雪圣诞市集木棚摊位（红白条纹雨棚、厚积雪木顶、圣诞花环、暖金灯串、热饮杯与摊主）
 */
const ChristmasMarketStall = ({
  position,
  rotationY = 0,
  title,
  subtitle,
  awningA = '#a61c28',
  awningB = '#f6ebd5',
  signBg = '#3c1816',
  vendorId,
  onInteract,
}: {
  position: [number, number, number];
  rotationY?: number;
  title: string;
  subtitle: string;
  awningA?: string;
  awningB?: string;
  signBg?: string;
  vendorId: CharacterId;
  onInteract?: () => void;
}) => {
  const timberPBR = useMemo(() => createTimberWoodPBR(2, 2), []);
  const awningTex = useMemo(() => createStripedAwningTexture(awningA, awningB), [awningA, awningB]);
  const signTex = useMemo(() => createShopSignTexture(title, subtitle, signBg), [title, subtitle, signBg]);

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={(e) => {
        if (!onInteract) return;
        e.stopPropagation();
        onInteract();
      }}
      onPointerOver={() => {
        if (onInteract) document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* 木质摊位底座与柜台 */}
      <mesh position={[0, 0.56, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.4, 1.12, 2.3]} />
        <meshStandardMaterial map={timberPBR.map} normalMap={timberPBR.normalMap} roughness={0.86} />
      </mesh>
      <mesh position={[0, 1.16, 0.18]} castShadow>
        <boxGeometry args={[4.68, 0.14, 2.55]} />
        <meshStandardMaterial color="#4a2e1c" roughness={0.78} />
      </mesh>
      {/* 背板与四柱 */}
      <mesh position={[0, 2.0, -1.06]} castShadow>
        <boxGeometry args={[4.3, 1.85, 0.16]} />
        <meshStandardMaterial map={timberPBR.map} roughness={0.88} />
      </mesh>
      {[
        [-2.05, -1.0],
        [2.05, -1.0],
        [-2.05, 1.0],
        [2.05, 1.0],
      ].map(([px, pz], i) => (
        <mesh key={i} position={[px, 2.08, pz]} castShadow>
          <cylinderGeometry args={[0.08, 0.085, 2.15, 8]} />
          <meshStandardMaterial color="#2e1c12" roughness={0.85} />
        </mesh>
      ))}
      {/* 人字木屋顶 + 厚实白雪 */}
      <mesh position={[0, 3.65, 0.65]} rotation={[0.42, 0, 0]} castShadow>
        <boxGeometry args={[4.95, 0.16, 1.85]} />
        <meshStandardMaterial color="#332016" roughness={0.88} />
      </mesh>
      <mesh position={[0, 3.65, -0.65]} rotation={[-0.42, 0, 0]} castShadow>
        <boxGeometry args={[4.95, 0.16, 1.85]} />
        <meshStandardMaterial color="#332016" roughness={0.88} />
      </mesh>
      <mesh position={[0, 3.82, 0.66]} rotation={[0.42, 0, 0]}>
        <boxGeometry args={[5.05, 0.18, 1.88]} />
        <meshStandardMaterial color="#e4eefc" roughness={0.86} />
      </mesh>
      <mesh position={[0, 3.82, -0.66]} rotation={[-0.42, 0, 0]}>
        <boxGeometry args={[5.05, 0.18, 1.88]} />
        <meshStandardMaterial color="#e4eefc" roughness={0.86} />
      </mesh>
      {/* 前沿节日红白条纹布雨棚 */}
      <mesh position={[0, 2.95, 1.38]} rotation={[0.38, 0, 0]} castShadow>
        <boxGeometry args={[4.55, 0.08, 0.95]} />
        <meshStandardMaterial map={awningTex} roughness={0.8} />
      </mesh>
      {/* 摊位圣诞花环与红丝结 */}
      <mesh position={[0, 3.68, 1.48]}>
        <torusGeometry args={[0.38, 0.11, 8, 18]} />
        <meshStandardMaterial color="#144428" roughness={0.9} />
      </mesh>
      <mesh position={[0, 3.34, 1.56]}>
        <boxGeometry args={[0.26, 0.18, 0.1]} />
        <meshStandardMaterial color="#b81a24" roughness={0.5} />
      </mesh>
      {/* 暖光复古木招牌 */}
      <mesh position={[0, 2.55, 1.15]}>
        <planeGeometry args={[3.4, 0.72]} />
        <meshStandardMaterial
          map={signTex}
          emissiveMap={signTex}
          emissive="#ffe2a8"
          emissiveIntensity={0.78}
        />
      </mesh>
      {/* 檐下暖金灯串 */}
      {[-1.9, -1.15, -0.4, 0.4, 1.15, 1.9].map((bx, i) => (
        <mesh key={i} position={[bx, 2.75, 1.65]}>
          <sphereGeometry args={[0.075, 6, 6]} />
          <meshStandardMaterial
            color="#fff2c8"
            emissive="#ffb43c"
            emissiveIntensity={3.2}
            toneMapped={false}
          />
        </mesh>
      ))}
      {/* 柜台热饮杯与暖光挂灯 */}
      {[-1.2, -0.78, 0.72, 1.16].map((mx, i) => (
        <group key={i} position={[mx, 1.34, 0.72]}>
          <mesh>
            <cylinderGeometry args={[0.08, 0.068, 0.22, 8]} />
            <meshStandardMaterial color={i % 2 === 0 ? '#a87035' : '#8e242a'} roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.12, 0]}>
            <cylinderGeometry args={[0.076, 0.076, 0.04, 8]} />
            <meshStandardMaterial color="#fff7e2" roughness={0.9} />
          </mesh>
        </group>
      ))}
      {/* 柜台红彤彤平安果篮 + 缤纷魔法烟花筒摆件 */}
      <group position={[0, 1.32, 0.72]}>
        {[-0.22, 0, 0.22].map((ax, ai) => (
          <mesh key={ai} position={[ax, 0.05, 0]}>
            <sphereGeometry args={[0.1, 10, 10]} />
            <meshStandardMaterial color="#d92128" roughness={0.32} />
          </mesh>
        ))}
        {[1.55, 1.72].map((fx, fi) => (
          <mesh key={fi} position={[fx, 0.14, -0.08]} rotation={[0, 0, fi === 0 ? 0.12 : -0.1]}>
            <cylinderGeometry args={[0.055, 0.055, 0.36, 8]} />
            <meshStandardMaterial color={fi === 0 ? '#e63950' : '#3a86ff'} roughness={0.45} />
          </mesh>
        ))}
      </group>
      {/* 萌系摊主 */}
      <group position={[0, 0.25, -0.45]}>
        <CuteCharacterFigure characterId={vendorId} action="vendor" phase={2.1} scale={1.08} />
      </group>
    </group>
  );
};

/**
 * 寒夜居民口鼻前缓缓呼出的细腻白雾粒子（Faint Winter Breath Vapor）
 */
const WinterBreathVapor = ({ origins }: { origins: [number, number, number][] }) => {
  const smokeTex = useMemo(() => createSoftSmokeTexture(), []);
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const puffsPerPerson = 4;
  const { positions, seeds } = useMemo(() => {
    const total = origins.length * puffsPerPerson;
    const pos = new Float32Array(total * 3);
    const seedArr = new Float32Array(total * 3);
    let idx = 0;
    origins.forEach(([ox, oy, oz], pIdx) => {
      for (let i = 0; i < puffsPerPerson; i++) {
        pos[idx * 3] = ox;
        pos[idx * 3 + 1] = oy;
        pos[idx * 3 + 2] = oz;
        seedArr[idx * 3] = (i / puffsPerPerson + pIdx * 0.19) % 1;
        seedArr[idx * 3 + 1] = 0.24 + ((pIdx * 7 + i * 3) % 5) * 0.025;
        seedArr[idx * 3 + 2] = pIdx * 1.3 + i * 0.7;
        idx++;
      }
    });
    return { positions: pos, seeds: seedArr };
  }, [origins]);

  const breathMat = useMemo(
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
            float life = fract(aSeed.x + uTime * aSeed.y);
            vec3 p = position;
            p.y += life * 0.72;
            p.x += sin(uTime * 1.1 + aSeed.z) * life * 0.26;
            p.z += cos(uTime * 0.9 + aSeed.z) * life * 0.26;

            vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
            float size = mix(0.22, 0.78, life);
            gl_PointSize = clamp((size * 185.0) / max(3.0, -mvPosition.z), 3.0, 42.0);
            gl_Position = projectionMatrix * mvPosition;

            float fadeIn = smoothstep(0.0, 0.18, life);
            float fadeOut = 1.0 - smoothstep(0.32, 0.92, life);
            vAlpha = fadeIn * fadeOut * 0.26;
          }
        `,
        fragmentShader: `
          uniform sampler2D uMap;
          varying float vAlpha;
          void main() {
            vec4 tex = texture2D(uMap, gl_PointCoord);
            if (tex.a < 0.02) discard;
            gl_FragColor = vec4(vec3(0.84, 0.92, 1.0), tex.a * vAlpha);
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
      <primitive object={breathMat} ref={matRef} attach="material" />
    </points>
  );
};

/**
 * 在霍格莫德广场夜空中缓缓盘旋、优雅振翅的雪白猫头鹰（海德薇风）
 */
const FlyingSnowyOwls = () => {
  const owl1Ref = useRef<THREE.Group>(null);
  const owl2Ref = useRef<THREE.Group>(null);
  const wings1 = useRef<[THREE.Mesh | null, THREE.Mesh | null]>([null, null]);
  const wings2 = useRef<[THREE.Mesh | null, THREE.Mesh | null]>([null, null]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    // 猫头鹰 1：环绕中央圣诞树高空优雅滑翔
    const a1 = t * 0.24;
    if (owl1Ref.current) {
      const r1 = 22;
      owl1Ref.current.position.set(
        Math.cos(a1) * r1,
        24 + Math.sin(t * 0.6) * 2.2,
        Math.sin(a1) * r1 - 4
      );
      owl1Ref.current.rotation.y = -a1;
      const flap1 = Math.sin(t * 5.2) * 0.42;
      if (wings1.current[0]) wings1.current[0].rotation.z = flap1;
      if (wings1.current[1]) wings1.current[1].rotation.z = -flap1;
    }

    // 猫头鹰 2：在城堡方向与广场后上方高飞盘旋
    const a2 = -t * 0.19 + 2.2;
    if (owl2Ref.current) {
      const r2 = 30;
      owl2Ref.current.position.set(
        Math.cos(a2) * r2,
        30 + Math.cos(t * 0.5) * 2.8,
        Math.sin(a2) * r2 - 18
      );
      owl2Ref.current.rotation.y = -a2 + Math.PI;
      const flap2 = Math.sin(t * 4.7 + 1.2) * 0.38;
      if (wings2.current[0]) wings2.current[0].rotation.z = flap2;
      if (wings2.current[1]) wings2.current[1].rotation.z = -flap2;
    }
  });

  const renderOwl = (
    grpRef: React.RefObject<THREE.Group>,
    wRef: React.MutableRefObject<[THREE.Mesh | null, THREE.Mesh | null]>
  ) => (
    <group ref={grpRef}>
      <mesh scale={[0.7, 0.65, 1.35]}>
        <sphereGeometry args={[0.35, 8, 8]} />
        <meshStandardMaterial color="#f2f7ff" emissive="#9cb8e8" emissiveIntensity={0.35} roughness={0.8} />
      </mesh>
      <mesh
        ref={(el) => {
          wRef.current[0] = el;
        }}
        position={[-0.62, 0.04, 0]}
      >
        <boxGeometry args={[1.15, 0.06, 0.42]} />
        <meshStandardMaterial color="#eef5ff" emissive="#9cb8e8" emissiveIntensity={0.35} roughness={0.82} />
      </mesh>
      <mesh
        ref={(el) => {
          wRef.current[1] = el;
        }}
        position={[0.62, 0.04, 0]}
      >
        <boxGeometry args={[1.15, 0.06, 0.42]} />
        <meshStandardMaterial color="#eef5ff" emissive="#9cb8e8" emissiveIntensity={0.35} roughness={0.82} />
      </mesh>
    </group>
  );

  return (
    <group>
      {renderOwl(owl1Ref, wings1)}
      {renderOwl(owl2Ref, wings2)}
    </group>
  );
};

/**
 * 有生命力的互动 NPC（自带生活日常剧本 + 玩家走近 < 4.2m 时自然停下平滑转向看玩家一眼！）
 */
const LivingNpcActor = ({
  pos,
  baseRotY,
  charId,
  baseAction,
  phase,
  scale,
  onTalk,
}: {
  pos: [number, number, number];
  baseRotY: number;
  charId: CharacterId;
  baseAction: CharacterAction;
  phase: number;
  scale: number;
  onTalk?: (charId: CharacterId) => void;
}) => {
  const grpRef = useRef<THREE.Group>(null);
  const yawRef = useRef(baseRotY);
  const [nearPlayer, setNearPlayer] = useState(false);
  const nearRef = useRef(false);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const dx = playerLiveState.x - pos[0];
    const dz = playerLiveState.z - pos[2];
    const isNear = playerLiveState.active && dx * dx + dz * dz < 4.2 * 4.2;

    if (isNear !== nearRef.current) {
      nearRef.current = isNear;
      setNearPlayer(isNear);
    }

    const targetYaw = isNear ? Math.atan2(dx, dz) : baseRotY;
    let diff = targetYaw - yawRef.current;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    yawRef.current += diff * Math.min(1, dt * 4.8);

    if (grpRef.current) {
      grpRef.current.rotation.y = yawRef.current;
    }
  });

  return (
    <group
      ref={grpRef}
      position={pos}
      rotation={[0, baseRotY, 0]}
      onClick={(e) => {
        if (!onTalk) return;
        e.stopPropagation();
        onTalk(charId);
      }}
      onPointerOver={() => {
        if (onTalk) document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      <CuteCharacterFigure
        characterId={charId}
        action={nearPlayer ? 'wave' : baseAction}
        phase={phase}
        scale={scale}
      />
    </group>
  );
};

/**
 * 小桥漫步驻足看烟花生活剧本：3 位小伙伴沿滨湖石拱桥慢走 → 桥顶驻足 4.5s 抬头仰望烟花 → 玩家靠近会转头回眸！
 */
const BridgeFireworkWatchers = ({ onTalk }: { onTalk?: (charId: CharacterId) => void }) => {
  const walkers = useMemo(
    () => [
      { charId: 'penguin' as CharacterId, zOff: -0.72, speed: 0.72, startU: -0.38, phase: 0.4, scale: 1.04 },
      { charId: 'neko' as CharacterId, zOff: 0.65, speed: 0.62, startU: 0.34, phase: 2.1, scale: 1.03 },
      { charId: 'korilakkuma' as CharacterId, zOff: 0.02, speed: 0.56, startU: 0.0, phase: 3.7, scale: 1.04 },
    ],
    []
  );

  const grpRefs = useRef<(THREE.Group | null)[]>([]);
  const statesRef = useRef(
    walkers.map((w) => ({
      u: w.startU,
      dir: w.startU >= 0 ? -1 : 1,
      pauseLeft: Math.abs(w.startU) < 0.05 ? 3.5 : 0,
      yaw: w.startU >= 0 ? -Math.PI / 2 : Math.PI / 2,
    }))
  );
  const [actions, setActions] = useState<CharacterAction[]>(['walk', 'walk', 'lookUp']);
  const actionCacheRef = useRef<CharacterAction[]>(['walk', 'walk', 'lookUp']);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    let dirty = false;

    walkers.forEach((w, idx) => {
      const st = statesRef.current[idx];
      const worldX = 11.8 + st.u * 9.6;
      const worldZ = -27.6 + w.zOff;
      const archY = 0.26 + Math.cos(st.u * Math.PI) * 1.05;

      const dxP = playerLiveState.x - worldX;
      const dzP = playerLiveState.z - worldZ;
      const nearPlayer = playerLiveState.active && dxP * dxP + dzP * dzP < 4.2 * 4.2;

      let nextAct: CharacterAction = 'walk';
      let targetYaw = st.dir > 0 ? Math.PI / 2 : -Math.PI / 2;

      if (nearPlayer) {
        nextAct = 'wave';
        targetYaw = Math.atan2(dxP, dzP);
      } else if (st.pauseLeft > 0) {
        st.pauseLeft -= dt;
        nextAct = 'lookUp';
        targetYaw = Math.PI;
      } else {
        const prevU = st.u;
        st.u += (st.dir * w.speed * dt) / 9.6;
        if (st.u > 0.44) {
          st.u = 0.44;
          st.dir = -1;
        } else if (st.u < -0.44) {
          st.u = -0.44;
          st.dir = 1;
        }
        if ((prevU < 0 && st.u >= 0) || (prevU > 0 && st.u <= 0)) {
          st.pauseLeft = 4.5 + idx * 0.7;
          nextAct = 'lookUp';
        }
      }

      let diff = targetYaw - st.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      st.yaw += diff * Math.min(1, dt * 5.0);

      const grp = grpRefs.current[idx];
      if (grp) {
        grp.position.set(11.8 + st.u * 9.6, archY, worldZ);
        grp.rotation.y = st.yaw;
      }

      if (actionCacheRef.current[idx] !== nextAct) {
        actionCacheRef.current[idx] = nextAct;
        dirty = true;
      }
    });

    if (dirty) {
      setActions([...actionCacheRef.current]);
    }
  });

  return (
    <group>
      {walkers.map((w, idx) => (
        <group
          key={w.charId}
          ref={(el) => {
            grpRefs.current[idx] = el;
          }}
          position={[11.8 + w.startU * 9.6, 0.26 + Math.cos(w.startU * Math.PI) * 1.05, -27.6 + w.zOff]}
          onClick={(e) => {
            if (!onTalk) return;
            e.stopPropagation();
            onTalk(w.charId);
          }}
          onPointerOver={() => {
            if (onTalk) document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            document.body.style.cursor = 'auto';
          }}
        >
          <CuteCharacterFigure characterId={w.charId} action={actions[idx]} phase={w.phase} scale={w.scale} />
        </group>
      ))}
    </group>
  );
};

/**
 * 完整的霍格莫德冬日生活气息生态：
 * 26 位拥有独立生活剧本（围树聊天/烤红薯车搓手等吃/小桥驻足看烟花/走近回眸）的鲜活居民 + 摊位 + 火盆 + 飞鸮
 */
export const VillageLife = ({
  onOpenShop,
  onTalkNpc,
}: {
  onOpenShop?: (shopId: ShopId) => void;
  onTalkNpc?: (charId: CharacterId) => void;
}) => {
  const plazaResidents = useMemo(
    () => [
      // 1. 黄油啤酒摊前排队的角落生物小队（搓手期待热饮）
      { pos: [-9.2, 0.08, 6.4] as [number, number, number], rotY: -2.0, charId: 'penguin' as CharacterId, scale: 1.02, phase: 0.4, script: 'rubHands' as CharacterAction },
      { pos: [-10.1, 0.08, 7.6] as [number, number, number], rotY: -2.4, charId: 'tonkatsu' as CharacterId, scale: 1.02, phase: 1.8, script: 'chat' as CharacterAction },
      { pos: [-9.0, 0.08, 4.9] as [number, number, number], rotY: -1.5, charId: 'neko' as CharacterId, scale: 1.02, phase: 2.9, script: 'chat' as CharacterAction },
      { pos: [-10.2, 0.08, 4.2] as [number, number, number], rotY: -1.1, charId: 'tokage' as CharacterId, scale: 1.04, phase: 3.7, script: 'rubHands' as CharacterAction },

      // 2. 右侧烤红薯车 & 铸铁暖炉火盆旁搓手哈气等吃的轻松熊 & 熊妹 & 白熊！
      { pos: [10.8, 0.08, 10.6] as [number, number, number], rotY: 1.45, charId: 'rilakkuma' as CharacterId, scale: 1.08, phase: 0.8, script: 'rubHands' as CharacterAction },
      { pos: [11.9, 0.08, 8.7] as [number, number, number], rotY: 2.8, charId: 'korilakkuma' as CharacterId, scale: 1.04, phase: 2.3, script: 'warmHands' as CharacterAction },
      { pos: [12.7, 0.08, 6.6] as [number, number, number], rotY: -1.3, charId: 'shirokuma' as CharacterId, scale: 1.05, phase: 4.1, script: 'rubHands' as CharacterAction },

      // 3. 左侧另一火盆旁取暖的噜噜
      { pos: [-11.8, 0.08, -4.6] as [number, number, number], rotY: -1.9, charId: 'lulu' as CharacterId, scale: 1.06, phase: 1.5, script: 'warmHands' as CharacterAction },

      // 4. 中央圣诞树正前方围树聊天点头小分队：噜噜 & 噜妹甜蜜热聊 + Chiikawa 三小只欢聚！
      { pos: [-3.2, 0.08, 10.7] as [number, number, number], rotY: 0.72, charId: 'lulu' as CharacterId, scale: 1.15, phase: 0.6, script: 'chat' as CharacterAction },
      { pos: [-1.75, 0.08, 11.0] as [number, number, number], rotY: -0.78, charId: 'lumei' as CharacterId, scale: 1.15, phase: 1.9, script: 'chat' as CharacterAction },
      { pos: [3.3, 0.08, 10.7] as [number, number, number], rotY: 0.55, charId: 'chiikawa' as CharacterId, scale: 1.1, phase: 2.4, script: 'chat' as CharacterAction },
      { pos: [4.65, 0.08, 10.2] as [number, number, number], rotY: -0.65, charId: 'hachiware' as CharacterId, scale: 1.1, phase: 3.1, script: 'chat' as CharacterAction },
      { pos: [5.95, 0.08, 9.5] as [number, number, number], rotY: -1.05, charId: 'usagi' as CharacterId, scale: 1.1, phase: 4.4, script: 'chat' as CharacterAction },
      { pos: [9.8, 0.08, -1.6] as [number, number, number], rotY: -1.35, charId: 'tokage' as CharacterId, scale: 1.02, phase: 2.0, script: 'chat' as CharacterAction },
      { pos: [9.4, 0.08, -2.9] as [number, number, number], rotY: -1.15, charId: 'neko' as CharacterId, scale: 1.02, phase: 3.5, script: 'chat' as CharacterAction },

      // 5. 蜂蜜公爵与三把扫帚橱窗前逛街的萌系伙伴
      { pos: [15.4, 0.08, 13.5] as [number, number, number], rotY: 0.85, charId: 'usagi' as CharacterId, scale: 1.04, phase: 1.2, script: 'chat' as CharacterAction },
      { pos: [16.3, 0.08, 12.3] as [number, number, number], rotY: 1.05, charId: 'chiikawa' as CharacterId, scale: 1.04, phase: 2.7, script: 'chat' as CharacterAction },
      { pos: [-15.8, 0.08, 13.2] as [number, number, number], rotY: -0.9, charId: 'korilakkuma' as CharacterId, scale: 1.04, phase: 3.9, script: 'idle' as CharacterAction },
      { pos: [17.8, 0.08, 4.2] as [number, number, number], rotY: 1.1, charId: 'tonkatsu' as CharacterId, scale: 1.02, phase: 5.0, script: 'idle' as CharacterAction },

      // 6. 滨湖雪人圣诞市集与仰望星空烟花的萌系小伙伴
      { pos: [-12.2, 0.08, -17.8] as [number, number, number], rotY: -2.85, charId: 'shirokuma' as CharacterId, scale: 1.04, phase: 0.7, script: 'rubHands' as CharacterAction },
      { pos: [-13.6, 0.08, -17.3] as [number, number, number], rotY: -3.05, charId: 'penguin' as CharacterId, scale: 1.04, phase: 2.2, script: 'chat' as CharacterAction },
      { pos: [12.2, 0.08, -17.8] as [number, number, number], rotY: 2.85, charId: 'rilakkuma' as CharacterId, scale: 1.06, phase: 1.4, script: 'rubHands' as CharacterAction },
      { pos: [4.2, 0.08, -25.4] as [number, number, number], rotY: Math.PI + 0.15, charId: 'lumei' as CharacterId, scale: 1.1, phase: 3.6, script: 'lookUp' as CharacterAction },
      { pos: [-3.8, 0.08, -25.8] as [number, number, number], rotY: Math.PI - 0.18, charId: 'lulu' as CharacterId, scale: 1.1, phase: 4.5, script: 'lookUp' as CharacterAction },
    ],
    []
  );

  // 将 24 位广场与滨湖站立居民注册到共享碰撞世界与互动目标表（支持靠近按 E 或点击对话）
  useEffect(() => {
    plazaResidents.forEach((r, i) => {
      const id = `resident-${i}`;
      upsertCharacterCollider(id, r.pos[0], r.pos[2], 0.56 * r.scale);
      registerInteractableNpc(id, r.charId, r.pos[0], r.pos[2], r.scale);
    });
    return () => {
      plazaResidents.forEach((_, i) => {
        const id = `resident-${i}`;
        removeCharacterCollider(id);
        unregisterInteractableNpc(id);
      });
    };
  }, [plazaResidents]);

  // 为所有广场萌系角色生成寒夜呼气微雾坐标
  const breathOrigins = useMemo<[number, number, number][]>(
    () =>
      plazaResidents.map((r) => [
        r.pos[0] + Math.sin(r.rotY) * 0.35,
        r.pos[1] + 1.02 * r.scale,
        r.pos[2] + Math.cos(r.rotY) * 0.35,
      ]),
    [plazaResidents]
  );

  return (
    <group>
      {/* 1. 沿暖金灯海小路步入广场的 8 位萌系动画小伙伴 */}
      <StrollingPathwayVisitors />

      {/* 2. 广场与滨湖市集 24 位鲜活日常剧本居民（走近自动停下平滑转向看玩家一眼！） */}
      {plazaResidents.map((r, i) => (
        <LivingNpcActor
          key={i}
          pos={r.pos}
          baseRotY={r.rotY}
          charId={r.charId}
          baseAction={r.script}
          phase={r.phase}
          scale={r.scale}
          onTalk={onTalkNpc}
        />
      ))}

      {/* 2a. 滨湖石拱小桥漫步驻足看烟花小分队 */}
      <BridgeFireworkWatchers onTalk={onTalkNpc} />

      {/* 2b. 寒夜呼出的淡淡白雾 */}
      <WinterBreathVapor origins={breathOrigins} />

      {/* 3. 热气腾腾的霍格莫德「热黄油啤酒 & 烤肠」木推车摊（可点击/靠近按 E 购物） */}
      <ButterbeerCart
        position={[-11.4, 0.06, 5.6]}
        rotationY={0.95}
        onInteract={onOpenShop ? () => onOpenShop('butterbeer-cart') : undefined}
      />

      {/* 3b. 滨湖雪人圣诞市集：左右对称两座覆雪条纹木棚热饮/平安果/烟花摊 */}
      <ChristmasMarketStall
        position={[-13.5, 0.05, -20.6]}
        rotationY={0.28}
        title="MULLED CIDER"
        subtitle="Sausages & Apples"
        awningA="#9e1c24"
        awningB="#f5e9d2"
        signBg="#421719"
        vendorId="lulu"
        onInteract={onOpenShop ? () => onOpenShop('mulled-cider-stall') : undefined}
      />
      <ChristmasMarketStall
        position={[13.5, 0.05, -20.6]}
        rotationY={-0.28}
        title="HOT COCOA"
        subtitle="Fireworks & Treats"
        awningA="#1b4d38"
        awningB="#f5e9d2"
        signBg="#153528"
        vendorId="lumei"
        onInteract={onOpenShop ? () => onOpenShop('hot-cocoa-stall') : undefined}
      />

      {/* 4. 两座跃动橙红火焰的复古铸铁暖炉火盆 */}
      <GlowingFireBrazier position={[11.4, 0.06, 7.2]} />
      <GlowingFireBrazier position={[-13.2, 0.06, -5.2]} />

      {/* 5. 覆雪广场铁艺实木长椅 */}
      <SnowyParkBench position={[-15.2, 0.06, 1.5]} rotationY={Math.PI * 0.45} />
      <SnowyParkBench position={[15.2, 0.06, 1.5]} rotationY={-Math.PI * 0.45} />
      <SnowyParkBench position={[-9.5, 0.06, -15.5]} rotationY={Math.PI * 0.18} />
      <SnowyParkBench position={[9.5, 0.06, -15.5]} rotationY={-Math.PI * 0.18} />

      {/* 6. 三座戴魔法尖帽与学院条纹围巾的奇幻冬日雪人（广场前侧 + 滨湖市集摊位旁） */}
      <HogsmeadeSnowman position={[8.6, 0.06, 12.6]} rotationY={-0.55} scarfA="#a61c24" scarfB="#e5b43c" hatColor="#1c192b" />
      <HogsmeadeSnowman position={[-9.6, 0.06, -19.4]} rotationY={0.42} scarfA="#1d4478" scarfB="#d8b074" hatColor="#182442" />
      <HogsmeadeSnowman position={[9.6, 0.06, -19.4]} rotationY={-0.42} scarfA="#185234" scarfB="#dbe4ee" hatColor="#172c22" />

      {/* 7. 夜空中优雅盘旋振翅的雪白猫头鹰 */}
      <FlyingSnowyOwls />
    </group>
  );
};
