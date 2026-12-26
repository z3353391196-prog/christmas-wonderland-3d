import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MeshReflectorMaterial } from '@react-three/drei';
import * as THREE from 'three';
import { createFrozenIcePBR, createSnowPBR, createTimberWoodPBR } from './pbrTextures';
import { CuteCharacterFigure, type CharacterId } from './CuteCharacters';
import {
  removeCharacterCollider,
  separateNpcFromCharacters,
  upsertCharacterCollider,
} from './collisionWorld';

export const LAKE_CENTER_Z = -58;
export const LAKE_RX = 49;
export const LAKE_RZ = 30;

/**
 * 构建带自然苏格兰高地湖岸曲线与规范化 [0, 1] UV 的冻结镜面湖几何体
 */
function buildOrganicLakeGeometry(rx: number, rz: number, radialScale = 1): THREE.ShapeGeometry {
  const shape = new THREE.Shape();
  const segments = 72;
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    // 轻微自然起伏的岸线，南岸（a ≈ -PI/2）保持微弧以便平稳对接滨湖栈道
    const southMask = 1 - Math.exp(-Math.pow(Math.sin(a) + 1, 2) * 3.0);
    const wave =
      1 +
      (Math.sin(a * 3 + 0.4) * 0.045 + Math.cos(a * 5 - 0.8) * 0.025) * (0.35 + 0.65 * southMask);
    const px = Math.cos(a) * rx * radialScale * wave;
    const py = Math.sin(a) * rz * radialScale * wave;
    if (i === 0) shape.moveTo(px, py);
    else shape.lineTo(px, py);
  }
  shape.closePath();

  const geo = new THREE.ShapeGeometry(shape, 48);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uv.setXY(i, (x + rx) / (2 * rx), (y + rz) / (2 * rz));
  }
  uv.needsUpdate = true;
  return geo;
}

interface SkaterSpec {
  cx: number;
  cz: number;
  rx: number;
  rz: number;
  speed: number;
  phase: number;
  figureEight: boolean;
  characterId: CharacterId;
  scale: number;
}

/**
 * 优雅在镜面冰湖上压弯滑行的萌系动画小伙伴（含冰花尾迹）
 */
const AnimatedIceSkater = ({ spec, index }: { spec: SkaterSpec; index: number }) => {
  const rootRef = useRef<THREE.Group>(null);
  const tiltRef = useRef<THREE.Group>(null);
  const tmpPos = useRef(new THREE.Vector3());
  const offsetRef = useRef(new THREE.Vector2(0, 0));
  const colliderId = `skater-${index}`;

  useEffect(() => {
    return () => removeCharacterCollider(colliderId);
  }, [colliderId]);

  const samplePos = (t: number) => {
    const u = t * spec.speed + spec.phase;
    const x = spec.cx + Math.cos(u) * spec.rx;
    const z = spec.figureEight
      ? spec.cz + Math.sin(u * 2) * spec.rz * 0.62
      : spec.cz + Math.sin(u) * spec.rz;
    return { x, z };
  };

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const cur = samplePos(t);
    const next = samplePos(t + 0.08);
    const prev = samplePos(t - 0.08);

    const vx = next.x - cur.x;
    const vz = next.z - cur.z;
    const heading = Math.atan2(vx, vz);

    const pvX = cur.x - prev.x;
    const pvZ = cur.z - prev.z;
    const cross = pvX * vz - pvZ * vx;
    const bank = THREE.MathUtils.clamp(cross * 1.9, -0.32, 0.32);

    // 柔和回弹避让偏移 + 角色间碰撞分离（防止滑冰角色互相穿模或穿过冰面上的玩家）
    offsetRef.current.multiplyScalar(Math.max(0, 1 - dt * 2.5));
    const radius = 0.56 * spec.scale;
    tmpPos.current.set(cur.x + offsetRef.current.x, 0.04, cur.z + offsetRef.current.y);
    separateNpcFromCharacters(colliderId, tmpPos.current, radius, true);
    offsetRef.current.set(tmpPos.current.x - cur.x, tmpPos.current.z - cur.z);
    upsertCharacterCollider(colliderId, tmpPos.current.x, tmpPos.current.z, radius);

    if (rootRef.current) {
      rootRef.current.position.set(tmpPos.current.x, 0.04, tmpPos.current.z);
      rootRef.current.rotation.y = heading;
    }
    if (tiltRef.current) {
      tiltRef.current.rotation.z = THREE.MathUtils.lerp(tiltRef.current.rotation.z, -bank, 0.14);
      tiltRef.current.rotation.x = 0.08;
    }
  });

  return (
    <group ref={rootRef}>
      <group ref={tiltRef}>
        <CuteCharacterFigure
          characterId={spec.characterId}
          action="skate"
          phase={spec.phase}
          scale={spec.scale}
        />
        {/* 冰面滑过激起的淡蓝冷光小冰花 */}
        <mesh position={[0, 0.08, -0.45]}>
          <sphereGeometry args={[0.11, 6, 6]} />
          <meshBasicMaterial color="#c8eeff" transparent opacity={0.4} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
};

/**
 * 滨湖木质覆雪观景护栏与暖光柱灯
 */
const LakesideBalustrade = ({
  xStart,
  xEnd,
  zPos,
  timberPBR,
}: {
  xStart: number;
  xEnd: number;
  zPos: number;
  timberPBR: ReturnType<typeof createTimberWoodPBR>;
}) => {
  const posts = useMemo(() => {
    const count = 6;
    const arr: number[] = [];
    for (let i = 0; i <= count; i++) {
      arr.push(THREE.MathUtils.lerp(xStart, xEnd, i / count));
    }
    return arr;
  }, [xStart, xEnd]);

  const len = Math.abs(xEnd - xStart);
  const cx = (xStart + xEnd) * 0.5;

  return (
    <group position={[0, 0, zPos]}>
      {/* 横梁与覆雪扶手 */}
      <mesh position={[cx, 0.96, 0]} castShadow receiveShadow>
        <boxGeometry args={[len, 0.11, 0.16]} />
        <meshStandardMaterial map={timberPBR.map} normalMap={timberPBR.normalMap} roughness={0.86} />
      </mesh>
      <mesh position={[cx, 1.04, 0]}>
        <boxGeometry args={[len - 0.1, 0.07, 0.18]} />
        <meshStandardMaterial color="#dde9f9" roughness={0.88} />
      </mesh>
      <mesh position={[cx, 0.48, 0]}>
        <boxGeometry args={[len, 0.08, 0.1]} />
        <meshStandardMaterial map={timberPBR.map} roughness={0.88} />
      </mesh>

      {posts.map((px, i) => {
        const hasLantern = i === 0 || i === posts.length - 1;
        return (
          <group key={i} position={[px, 0, 0]}>
            <mesh position={[0, 0.58, 0]} castShadow>
              <boxGeometry args={[0.16, 1.16, 0.16]} />
              <meshStandardMaterial map={timberPBR.map} roughness={0.88} />
            </mesh>
            {hasLantern && (
              <group position={[0, 1.38, 0]}>
                <mesh>
                  <boxGeometry args={[0.24, 0.34, 0.24]} />
                  <meshStandardMaterial
                    color="#fff2c6"
                    emissive="#ffae3c"
                    emissiveIntensity={2.8}
                    toneMapped={false}
                  />
                </mesh>
                <mesh position={[0, 0.24, 0]}>
                  <coneGeometry args={[0.22, 0.2, 4]} />
                  <meshStandardMaterial color="#181c24" metalness={0.8} roughness={0.45} />
                </mesh>
              </group>
            )}
          </group>
        );
      })}
    </group>
  );
};

/**
 * 镜面滑冰冰湖（真实平面镜面倒映霍格沃茨城堡、极光、冰晶宫与摩天轮 + 12 位动画滑冰巫师 + 覆雪岸堤护栏）
 */
export const FrozenIceLake = () => {
  const icePBR = useMemo(() => createFrozenIcePBR(7, 5), []);
  const snowPBR = useMemo(() => createSnowPBR(18), []);
  const timberPBR = useMemo(() => createTimberWoodPBR(2, 2), []);

  const lakeGeo = useMemo(() => buildOrganicLakeGeometry(LAKE_RX, LAKE_RZ, 1.0), []);
  const rimGeo = useMemo(() => buildOrganicLakeGeometry(LAKE_RX, LAKE_RZ, 1.06), []);

  // 12 位在镜面冰湖上舒展滑行的全明星动画角色（轨道严格避开左岸冰晶宫 [-32,-68] 与右岸摩天轮 [27.5,-69]）
  const skaters = useMemo<SkaterSpec[]>(
    () => [
      { cx: -5, cz: -45, rx: 9.5, rz: 5.8, speed: 0.38, phase: 0.2, figureEight: true, characterId: 'lulu', scale: 1.1 },
      { cx: 5, cz: -47, rx: 10.2, rz: 6.2, speed: -0.34, phase: 1.5, figureEight: false, characterId: 'lumei', scale: 1.1 },
      { cx: -10, cz: -53, rx: 6.8, rz: 5.0, speed: 0.42, phase: 2.7, figureEight: false, characterId: 'chiikawa', scale: 1.06 },
      { cx: 11, cz: -55, rx: 7.8, rz: 5.6, speed: 0.36, phase: 4.1, figureEight: true, characterId: 'hachiware', scale: 1.06 },
      { cx: 0, cz: -58, rx: 12.2, rz: 7.2, speed: 0.31, phase: 0.9, figureEight: false, characterId: 'usagi', scale: 1.06 },
      { cx: -6, cz: -64, rx: 7.5, rz: 4.8, speed: -0.39, phase: 3.3, figureEight: false, characterId: 'rilakkuma', scale: 1.1 },
      { cx: 7, cz: -66, rx: 7.6, rz: 5.0, speed: 0.35, phase: 5.0, figureEight: false, characterId: 'korilakkuma', scale: 1.08 },
      { cx: -2, cz: -40, rx: 7.4, rz: 4.0, speed: -0.44, phase: 2.0, figureEight: true, characterId: 'shirokuma', scale: 1.06 },
      { cx: -15, cz: -44, rx: 5.2, rz: 4.2, speed: 0.41, phase: 4.6, figureEight: false, characterId: 'penguin', scale: 1.06 },
      { cx: 15, cz: -44, rx: 5.4, rz: 4.2, speed: -0.37, phase: 1.1, figureEight: false, characterId: 'tonkatsu', scale: 1.06 },
      { cx: 2, cz: -73, rx: 9.8, rz: 4.4, speed: 0.33, phase: 2.9, figureEight: false, characterId: 'neko', scale: 1.06 },
      { cx: -6, cz: -51, rx: 6.6, rz: 4.6, speed: 0.45, phase: 5.6, figureEight: true, characterId: 'tokage', scale: 1.06 },
    ],
    []
  );

  // 湖岸散落的覆雪岩石（严格避开南岸入口、左岸冰晶宫 [-32,-68] 与右岸摩天轮 [27.5,-69] 杜绝穿模！）
  const shoreBoulders = useMemo(() => {
    const arr: { pos: [number, number, number]; scale: [number, number, number]; rot: number }[] = [];
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      if (Math.sin(a) < -0.68 && Math.abs(Math.cos(a)) < 0.55) continue;
      const rx = LAKE_RX * (0.98 + (i % 3) * 0.04);
      const rz = LAKE_RZ * (0.98 + ((i * 5) % 3) * 0.04);
      const x = Math.cos(a) * rx;
      const z = LAKE_CENTER_Z + Math.sin(a) * rz;
      if (Math.hypot(x + 32, z + 68) < 20) continue;
      if (Math.hypot(x - 27.5, z + 69) < 17) continue;
      const sx = 1.3 + (i % 4) * 0.65;
      const sy = 0.65 + ((i * 3) % 4) * 0.32;
      const sz = 1.1 + ((i * 7) % 3) * 0.55;
      arr.push({ pos: [x, sy * 0.35, z], scale: [sx, sy, sz], rot: a + i * 0.5 });
    }
    return arr;
  }, []);

  return (
    <group>
      {/* 1. 湖岸柔和覆雪霜环过渡带（衔接雪谷地形与冰面） */}
      <mesh
        geometry={rimGeo}
        position={[0, -0.05, LAKE_CENTER_Z]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <meshStandardMaterial
          map={snowPBR.map}
          normalMap={snowPBR.normalMap}
          color="#b9d4ee"
          roughness={0.82}
        />
      </mesh>

      {/* 2. 轻量高性能实时平面镜面冰湖（384px 零模糊直出：清晰倒映城堡与摩天轮，同时省下约 7 倍反射 GPU 算力！） */}
      <mesh
        geometry={lakeGeo}
        position={[0, 0.02, LAKE_CENTER_Z]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <MeshReflectorMaterial
          mirror={0.9}
          resolution={384}
          blur={[0, 0]}
          mixBlur={0}
          mixStrength={2.2}
          mixContrast={1.04}
          depthScale={0}
          color="#6fa6d2"
          metalness={0.16}
          roughness={0.14}
          map={icePBR.map}
          normalMap={icePBR.normalMap}
          normalScale={new THREE.Vector2(0.055, 0.055)}
          roughnessMap={icePBR.roughnessMap}
        />
      </mesh>

      {/* 3. 南岸滨湖观景护栏与暖光柱灯（中留 16m 宽阔上冰/步入走廊） */}
      <LakesideBalustrade xStart={-23} xEnd={-8.5} zPos={-28.4} timberPBR={timberPBR} />
      <LakesideBalustrade xStart={8.5} xEnd={23} zPos={-28.4} timberPBR={timberPBR} />

      {/* 4. 湖畔覆雪礁石群 */}
      {shoreBoulders.map((b, i) => (
        <mesh key={i} position={b.pos} rotation={[0, b.rot, 0]} scale={b.scale} receiveShadow>
          <dodecahedronGeometry args={[1, 1]} />
          <meshStandardMaterial color={i % 2 === 0 ? '#9ab6d8' : '#3a4c69'} roughness={0.88} />
        </mesh>
      ))}

      {/* 5. 12 位在冰面上优雅翩跹的冬装滑冰者 */}
      {skaters.map((s, i) => (
        <AnimatedIceSkater key={i} spec={s} index={i} />
      ))}
    </group>
  );
};
