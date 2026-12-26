import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { playerLiveState } from './collisionWorld';
import {
  CABLE_CAR_BOARDING,
  CRYSTAL_PALACE_BOARDING,
  FERRIS_WHEEL_BOARDING,
  INTERIOR_SHOP_SPOTS,
  SHOP_SPOTS,
} from './interactionState';
import { CHURCH_WORLD_POS } from './ChristmasChurch';
import { audioEngine } from '../utils/audioEngine';

/**
 * 14 簇分布在广场与街边的覆雪矮松灌木 + 悬垂小红球挂饰：
 * 玩家擦肩走过（< 1.45m）时触发真实弹簧阻尼摇晃 + 抖落雪粒 + 轻微松枝沙沙微声！
 */
const SHRUB_POSITIONS: [number, number, number][] = [
  [-7.2, 0.06, 15.8],
  [7.2, 0.06, 15.8],
  [-16.2, 0.06, 8.6],
  [16.2, 0.06, 8.6],
  [-17.5, 0.06, -11.5],
  [17.5, 0.06, -11.5],
  [-6.8, 0.06, -24.5],
  [6.8, 0.06, -24.5],
  [-19.0, 0.06, 30.8],
  [19.0, 0.06, 30.8],
  [-6.2, 0.06, 30.6],
  [6.2, 0.06, 30.6],
  [-32.8, 0.06, 30.4],
  [32.8, 0.06, 30.4],
];

const BrushableSnowShrub = ({
  position,
  seed,
}: {
  position: [number, number, number];
  seed: number;
}) => {
  const shrubRef = useRef<THREE.Group>(null);
  const snowRefs = useRef<(THREE.Mesh | null)[]>([]);
  const swayAngleRef = useRef(0);
  const swayVelRef = useRef(0);
  const swayAxisRef = useRef(1);
  const cooldownRef = useRef(0);
  const puffsRef = useRef(
    Array.from({ length: 6 }, () => ({ active: false, life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }))
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    if (cooldownRef.current > 0) cooldownRef.current -= dt;

    // 检测玩家擦肩经过
    if (playerLiveState.active && cooldownRef.current <= 0) {
      const dx = playerLiveState.x - position[0];
      const dz = playerLiveState.z - position[2];
      const dist = Math.hypot(dx, dz);
      if (dist < 1.55) {
        swayVelRef.current = 5.4;
        swayAxisRef.current = dx >= 0 ? -1 : 1;
        cooldownRef.current = 1.05;
        audioEngine.playBrushRustle();
        // 抖落 6 粒细腻雪团
        puffsRef.current.forEach((p, idx) => {
          const a = (idx / 6) * Math.PI * 2 + seed;
          p.active = true;
          p.life = 0.95 + (idx % 3) * 0.2;
          p.x = Math.cos(a) * 0.32;
          p.y = 0.65 + (idx % 2) * 0.22;
          p.z = Math.sin(a) * 0.32;
          p.vx = Math.cos(a) * (0.55 + (idx % 3) * 0.18);
          p.vy = 0.65 + (idx % 2) * 0.35;
          p.vz = Math.sin(a) * (0.55 + (idx % 3) * 0.18);
        });
      }
    }

    // 弹簧阻尼摆动恢复
    const springK = 36;
    const damping = 5.2;
    const accel = -springK * swayAngleRef.current - damping * swayVelRef.current;
    swayVelRef.current += accel * dt;
    swayAngleRef.current += swayVelRef.current * dt;

    if (shrubRef.current) {
      const idleBreeze = Math.sin(t * 1.4 + seed) * 0.018;
      shrubRef.current.rotation.z = idleBreeze + swayAngleRef.current * swayAxisRef.current;
      shrubRef.current.rotation.x = Math.cos(t * 1.1 + seed) * 0.012 + swayAngleRef.current * 0.45;
    }

    // 更新抖落的雪粒
    puffsRef.current.forEach((p, idx) => {
      const m = snowRefs.current[idx];
      if (!m) return;
      if (!p.active) {
        m.visible = false;
        return;
      }
      p.life -= dt;
      if (p.life <= 0 || p.y < 0.04) {
        p.active = false;
        m.visible = false;
        return;
      }
      p.vy -= 3.2 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      m.visible = true;
      m.position.set(p.x, p.y, p.z);
      const sc = Math.min(1, p.life * 1.3);
      m.scale.setScalar(sc);
    });
  });

  return (
    <group position={position}>
      <group ref={shrubRef}>
        {/* 矮松枝丛（三团错落） */}
        <mesh position={[0, 0.42, 0]} castShadow>
          <dodecahedronGeometry args={[0.54, 1]} />
          <meshStandardMaterial color="#184d30" roughness={0.88} />
        </mesh>
        <mesh position={[-0.3, 0.32, 0.18]}>
          <dodecahedronGeometry args={[0.38, 1]} />
          <meshStandardMaterial color="#1f5e3b" roughness={0.88} />
        </mesh>
        <mesh position={[0.28, 0.34, -0.16]}>
          <dodecahedronGeometry args={[0.4, 1]} />
          <meshStandardMaterial color="#16462b" roughness={0.88} />
        </mesh>
        {/* 顶部覆雪帽 */}
        <mesh position={[0, 0.78, 0]} scale={[1.05, 0.48, 1.05]}>
          <sphereGeometry args={[0.42, 8, 6]} />
          <meshStandardMaterial color="#e6f1ff" roughness={0.86} />
        </mesh>
        {/* 2 枚晃动的小圣诞彩球挂饰 */}
        <mesh position={[0.34, 0.56, 0.32]}>
          <sphereGeometry args={[0.095, 8, 8]} />
          <meshStandardMaterial
            color={seed % 2 === 0 ? '#e63946' : '#f4c542'}
            emissive={seed % 2 === 0 ? '#991824' : '#9c6c10'}
            emissiveIntensity={0.65}
            metalness={0.55}
            roughness={0.25}
          />
        </mesh>
        <mesh position={[-0.32, 0.52, 0.28]}>
          <sphereGeometry args={[0.085, 8, 8]} />
          <meshStandardMaterial
            color="#fff2c2"
            emissive="#ffbb3c"
            emissiveIntensity={1.6}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* 抖落雪花粒子池 */}
      {Array.from({ length: 6 }).map((_, idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            snowRefs.current[idx] = el;
          }}
          visible={false}
        >
          <sphereGeometry args={[0.065, 5, 5]} />
          <meshBasicMaterial color="#eef6ff" />
        </mesh>
      ))}
    </group>
  );
};

// 缓存极简空间头顶引导小图标（! / 🔔 / 🎁 / 👗 / 🍠 / 🚡 / 🎡）
const iconTextureCache = new Map<string, THREE.CanvasTexture>();
function getFloatingIconTexture(symbol: string, ringColor: string): THREE.CanvasTexture {
  const key = `${symbol}-${ringColor}`;
  const cached = iconTextureCache.get(key);
  if (cached) return cached;

  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);

  // 柔和发光圆底徽章
  const grad = ctx.createRadialGradient(64, 64, 14, 64, 64, 54);
  grad.addColorStop(0, 'rgba(20, 26, 48, 0.88)');
  grad.addColorStop(0.75, 'rgba(20, 26, 48, 0.68)');
  grad.addColorStop(1, 'rgba(20, 26, 48, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(64, 64, 54, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = ringColor;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(64, 64, 42, 0, Math.PI * 2);
  ctx.stroke();

  ctx.font = 'bold 46px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff5d6';
  ctx.fillText(symbol, 64, 67);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  iconTextureCache.set(key, tex);
  return tex;
}

interface SpatialBeacon {
  id: string;
  x: number;
  z: number;
  y?: number;
  ringRadius: number;
  icon: string;
  color: string;
}

const SpatialGuidanceBeacon = ({ beacon, index }: { beacon: SpatialBeacon; index: number }) => {
  const ringRef = useRef<THREE.Mesh>(null);
  const iconRef = useRef<THREE.Sprite>(null);
  const ringMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const iconMatRef = useRef<THREE.SpriteMaterial>(null);
  const iconTex = useMemo(() => getFloatingIconTexture(beacon.icon, beacon.color), [beacon.icon, beacon.color]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const dist = playerLiveState.active
      ? Math.hypot(playerLiveState.x - beacon.x, playerLiveState.z - beacon.z)
      : 16;
    const nearFactor = THREE.MathUtils.clamp(1 - (dist - 3.5) / 14.0, 0.15, 1.0);

    if (ringRef.current) {
      const pulse = 1 + Math.sin(t * 2.4 + index) * 0.08;
      ringRef.current.scale.set(pulse, pulse, 1);
    }
    if (ringMatRef.current) {
      ringMatRef.current.opacity = (0.18 + Math.sin(t * 2.4 + index) * 0.06) * nearFactor;
    }
    if (iconRef.current && iconMatRef.current) {
      const showIcon = playerLiveState.active ? dist < 17 : dist < 24;
      iconRef.current.visible = showIcon;
      if (showIcon) {
        iconRef.current.position.y = (beacon.y ?? 2.8) + Math.sin(t * 2.6 + index) * 0.16;
        const sc = 0.72 + nearFactor * 0.34;
        iconRef.current.scale.set(sc, sc, 1);
        iconMatRef.current.opacity = Math.min(0.95, 0.35 + nearFactor * 0.65);
      }
    }
  });

  return (
    <group position={[beacon.x, 0.11, beacon.z]}>
      {/* 低调呼吸地面微光圈（空间引导，不遮画面） */}
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[beacon.ringRadius * 0.78, beacon.ringRadius, 32]} />
        <meshBasicMaterial
          ref={ringMatRef}
          color={beacon.color}
          transparent
          opacity={0.24}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      {/* 头顶悬浮极简图标 */}
      <sprite ref={iconRef} position={[0, beacon.y ?? 2.8, 0]} scale={[0.9, 0.9, 1]}>
        <spriteMaterial ref={iconMatRef} map={iconTex} transparent depthWrite={false} />
      </sprite>
    </group>
  );
};

/**
 * 综合环境微反馈 + 空间引导层（零新增 pointLight，极低 GPU 消耗）
 */
export const InteractiveProps = () => {
  const beacons = useMemo<SpatialBeacon[]>(() => {
    const list: SpatialBeacon[] = [
      // 户外热食与集市摊位
      ...SHOP_SPOTS.map((s) => ({
        id: `shop-${s.id}`,
        x: s.x,
        z: s.z + 1.8,
        y: 3.2,
        ringRadius: 1.45,
        icon: s.id === 'sweet-potato-cart' ? '🍠' : '🍺',
        color: '#ffcb66',
      })),
      // 4 栋可推门进入小店门前光圈
      ...INTERIOR_SHOP_SPOTS.map((s) => ({
        id: `int-${s.id}`,
        x: s.pos[0],
        z: s.pos[2] + 3.9,
        y: 2.9,
        ringRadius: 1.35,
        icon: s.emoji,
        color: '#ffd97d',
      })),
      // 高台教堂敲钟引导
      {
        id: 'church-bell',
        x: CHURCH_WORLD_POS[0] + 3.2,
        z: CHURCH_WORLD_POS[2] + 13.8,
        y: 3.6,
        ringRadius: 1.7,
        icon: '🔔',
        color: '#ffe082',
      },
      // 缆车、水晶宫、摩天轮入口光圈
      {
        id: 'cable-car',
        x: CABLE_CAR_BOARDING.x,
        z: CABLE_CAR_BOARDING.z + 3.4,
        y: 3.2,
        ringRadius: 1.65,
        icon: '🚡',
        color: '#ffcb74',
      },
      {
        id: 'palace',
        x: CRYSTAL_PALACE_BOARDING.x,
        z: CRYSTAL_PALACE_BOARDING.z + 2.5,
        y: 3.4,
        ringRadius: 1.8,
        icon: '💎',
        color: '#9ee8ff',
      },
      {
        id: 'ferris',
        x: FERRIS_WHEEL_BOARDING.x,
        z: FERRIS_WHEEL_BOARDING.z + 2.5,
        y: 3.4,
        ringRadius: 1.8,
        icon: '🎡',
        color: '#ffd27a',
      },
    ];
    return list;
  }, []);

  return (
    <group>
      {SHRUB_POSITIONS.map((pos, idx) => (
        <BrushableSnowShrub key={idx} position={pos} seed={idx + 1} />
      ))}
      {beacons.map((b, idx) => (
        <SpatialGuidanceBeacon key={b.id} beacon={b} index={idx} />
      ))}
    </group>
  );
};
