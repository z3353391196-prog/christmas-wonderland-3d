import { useMemo, useRef, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createTimberWoodPBR, createSnowPBR, createShopSignTexture } from './pbrTextures';
import { ferrisRideLiveState } from './interactionState';
import { CuteCharacterFigure, type CharacterId } from './CuteCharacters';

const WHEEL_RADIUS = 19.2;
const HUB_HEIGHT = 25.4;
const RIM_DEPTH = 3.2;
const SPOKE_COUNT = 16;

/**
 * 精致维多利亚透明玻璃观景吊舱（8 根雕花锻铁窗柱 + 透明玻璃窗 + 实木地板 + 对向红丝绒软垫长椅 + 中央黄铜烛灯小圆桌 + 舱顶暖光小灯）
 * 当 0 号贵宾吊舱处于乘坐状态时，玩家当前操控的真实 3D 角色与小伙伴直接坐在红丝绒长椅上一起赏雪看烟花！
 */
const VictorianGlassCabin = ({
  index,
  isVipOccupied,
  ridingCharacter,
}: {
  index: number;
  isVipOccupied: boolean;
  ridingCharacter: CharacterId;
}) => {
  const accentColor = index % 2 === 0 ? '#a81e2c' : '#1f3e6e';
  const companionChar: CharacterId = ridingCharacter === 'lulu' ? 'lumei' : 'lulu';

  // 8 根八角窗框立柱坐标
  const pillars = useMemo(
    () =>
      Array.from({ length: 8 }, (_, k) => {
        const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
        return [Math.cos(a) * 1.05, Math.sin(a) * 1.05] as [number, number];
      }),
    []
  );

  return (
    <group>
      {/* 1. 顶部悬吊锻铁吊杆与双股 Y 型支架 */}
      <mesh position={[0, -0.58, 0]}>
        <cylinderGeometry args={[0.065, 0.065, 1.18, 8]} />
        <meshStandardMaterial color="#1d2430" metalness={0.86} roughness={0.35} />
      </mesh>
      <mesh position={[0, -1.16, 0]}>
        <cylinderGeometry args={[0.24, 0.12, 0.22, 8]} />
        <meshStandardMaterial color="#e8c05e" metalness={0.85} roughness={0.22} />
      </mesh>

      {/* 2. 维多利亚覆雪穹顶篷 + 金色雕花檐边 + 舱内顶部 6 颗暖光小灯 */}
      <mesh position={[0, -1.42, 0]}>
        <coneGeometry args={[1.28, 0.56, 8]} />
        <meshStandardMaterial color={accentColor} roughness={0.62} />
      </mesh>
      <mesh position={[0, -1.34, 0]}>
        <coneGeometry args={[1.08, 0.36, 8]} />
        <meshStandardMaterial color="#e4effe" roughness={0.84} />
      </mesh>
      <mesh position={[0, -1.7, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.12, 0.055, 8, 16]} />
        <meshStandardMaterial color="#f2ca66" metalness={0.86} roughness={0.22} />
      </mesh>
      {[0, 1, 2, 3, 4, 5].map((li) => {
        const a = (li / 6) * Math.PI * 2;
        return (
          <mesh key={li} position={[Math.cos(a) * 0.86, -1.76, Math.sin(a) * 0.86]}>
            <sphereGeometry args={[0.055, 6, 6]} />
            <meshStandardMaterial color="#fff5d0" emissive="#ffc048" emissiveIntensity={2.6} toneMapped={false} />
          </mesh>
        );
      })}

      {/* 3. 8 根细雕花铁艺窗框立柱 + 高透全景玻璃罩（完全可从内外透视舱内陈设与人物！） */}
      {pillars.map(([px, pz], pi) => (
        <mesh key={pi} position={[px, -2.35, pz]}>
          <cylinderGeometry args={[0.032, 0.032, 1.32, 6]} />
          <meshStandardMaterial color="#232b3a" metalness={0.84} roughness={0.32} />
        </mesh>
      ))}
      <mesh position={[0, -2.35, 0]}>
        <cylinderGeometry args={[1.06, 1.04, 1.24, 8, 1, true]} />
        <meshStandardMaterial
          color="#e4f4ff"
          transparent
          opacity={isVipOccupied ? 0.12 : 0.2}
          roughness={0.08}
          metalness={0.12}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* 窗台中段金边扶手环 */}
      <mesh position={[0, -2.56, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.06, 0.038, 6, 16]} />
        <meshStandardMaterial color="#ebc462" metalness={0.85} roughness={0.22} />
      </mesh>

      {/* 4. 吊舱实木底板 + 围裙护板 + 底部雕花金底托 */}
      <mesh position={[0, -2.86, 0]}>
        <cylinderGeometry args={[1.04, 0.98, 0.36, 8]} />
        <meshStandardMaterial color={accentColor} roughness={0.55} />
      </mesh>
      <mesh position={[0, -2.67, 0]}>
        <cylinderGeometry args={[0.98, 0.98, 0.06, 8]} />
        <meshStandardMaterial color="#7a5032" roughness={0.78} />
      </mesh>
      <mesh position={[0, -3.14, 0]}>
        <cylinderGeometry args={[0.92, 0.56, 0.28, 8]} />
        <meshStandardMaterial color="#1d2432" metalness={0.76} roughness={0.38} />
      </mesh>

      {/* 5. 精致舱内家具：前后两排对向红丝绒软垫长椅 + 中央黄铜暖烛小圆桌 */}
      {[-0.56, 0.56].map((bz, bi) => (
        <group key={bi} position={[0, -2.54, bz]}>
          {/* 丝绒坐垫 */}
          <mesh position={[0, 0.05, 0]}>
            <boxGeometry args={[1.18, 0.14, 0.38]} />
            <meshStandardMaterial color="#a61c2c" roughness={0.82} />
          </mesh>
          {/* 丝绒靠背 */}
          <mesh position={[0, 0.28, bi === 0 ? -0.17 : 0.17]}>
            <boxGeometry args={[1.16, 0.34, 0.08]} />
            <meshStandardMaterial color="#8f1624" roughness={0.82} />
          </mesh>
        </group>
      ))}
      {/* 中央黄铜小圆桌 + 温暖玻璃烛灯 */}
      <group position={[0, -2.64, 0]}>
        <mesh position={[0, 0.24, 0]}>
          <cylinderGeometry args={[0.04, 0.06, 0.48, 8]} />
          <meshStandardMaterial color="#e8be5e" metalness={0.86} roughness={0.22} />
        </mesh>
        <mesh position={[0, 0.48, 0]}>
          <cylinderGeometry args={[0.28, 0.26, 0.045, 14]} />
          <meshStandardMaterial color="#58341c" roughness={0.68} />
        </mesh>
        {/* 桌面暖烛 */}
        <mesh position={[0, 0.6, 0]}>
          <cylinderGeometry args={[0.06, 0.06, 0.18, 10]} />
          <meshStandardMaterial
            color="#fff6d4"
            emissive="#ffbb42"
            emissiveIntensity={2.8}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* 6. 玩家真实坐进 0 号贵宾吊舱！（当前操控主角 + 同伴坐在红丝绒长椅上，隔窗看雪镇烟花！） */}
      {isVipOccupied && (
        <group>
          <group position={[-0.28, -2.44, -0.52]} rotation={[0, 0.18, 0]}>
            <CuteCharacterFigure characterId={ridingCharacter} scale={0.74} action="idle" phase={0.4} />
          </group>
          <group position={[0.3, -2.44, -0.52]} rotation={[0, -0.22, 0]}>
            <CuteCharacterFigure characterId={companionChar} scale={0.72} action="idle" phase={1.8} />
          </group>
          <pointLight position={[0, -1.95, 0.1]} color="#ffd588" intensity={12} distance={6} decay={1.6} />
        </group>
      )}
    </group>
  );
};

/**
 * 旋转的冰晶发光摩天轮轮盘本体 + 16 座自动保持水平的透明维多利亚玻璃吊舱
 */
const TurningCrystalWheel = ({
  isRiding,
  ridingCharacter,
}: {
  isRiding: boolean;
  ridingCharacter: CharacterId;
}) => {
  const wheelRef = useRef<THREE.Group>(null);
  const gondolaRefs = useRef<(THREE.Group | null)[]>([]);
  const warmBulbsRef = useRef<THREE.InstancedMesh>(null);
  const iceBulbsRef = useRef<THREE.InstancedMesh>(null);

  const { warmBulbPos, iceBulbPos } = useMemo(() => {
    const warm: [number, number, number][] = [];
    const ice: [number, number, number][] = [];
    const halfD = RIM_DEPTH * 0.5;

    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const x = Math.cos(a) * WHEEL_RADIUS;
      const y = Math.sin(a) * WHEEL_RADIUS;
      warm.push([x, y, halfD + 0.16]);
      warm.push([x, y, -halfD - 0.16]);
    }
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      const rMid = WHEEL_RADIUS * 0.72;
      ice.push([Math.cos(a) * rMid, Math.sin(a) * rMid, halfD + 0.12]);
      ice.push([Math.cos(a) * rMid, Math.sin(a) * rMid, -halfD - 0.12]);
    }
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const rIn = WHEEL_RADIUS * 0.34;
      warm.push([Math.cos(a) * rIn, Math.sin(a) * rIn, halfD + 0.12]);
      warm.push([Math.cos(a) * rIn, Math.sin(a) * rIn, -halfD - 0.12]);
    }

    return { warmBulbPos: warm, iceBulbPos: ice };
  }, []);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    if (warmBulbsRef.current) {
      warmBulbPos.forEach((p, i) => {
        dummy.position.set(p[0], p[1], p[2]);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        warmBulbsRef.current!.setMatrixAt(i, dummy.matrix);
      });
      warmBulbsRef.current.instanceMatrix.needsUpdate = true;
    }
    if (iceBulbsRef.current) {
      iceBulbPos.forEach((p, i) => {
        dummy.position.set(p[0], p[1], p[2]);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        iceBulbsRef.current!.setMatrixAt(i, dummy.matrix);
      });
      iceBulbsRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [warmBulbPos, iceBulbPos]);

  const spokes = useMemo(
    () => Array.from({ length: SPOKE_COUNT }, (_, i) => (i / SPOKE_COUNT) * Math.PI * 2),
    []
  );

  useFrame((state) => {
    const angle = state.clock.elapsedTime * 0.095;
    if (wheelRef.current) {
      wheelRef.current.rotation.z = angle;
      wheelRef.current.getWorldPosition(ferrisRideLiveState.wheelCenterPos);
    }
    gondolaRefs.current.forEach((g, idx) => {
      if (g) {
        const sway = Math.sin(state.clock.elapsedTime * 1.15 + idx * 0.9) * 0.022;
        g.rotation.z = -angle + sway;
      }
    });
    const activeCabin = gondolaRefs.current[ferrisRideLiveState.cabinIndex];
    if (activeCabin) {
      activeCabin.getWorldPosition(ferrisRideLiveState.cabinWorldPos);
      // 偏移到吊舱内乘客视线高度（相对挂点 y = -2.18）
      ferrisRideLiveState.cabinWorldPos.y -= 2.18;
      ferrisRideLiveState.altitudeMeters = Math.max(1.5, ferrisRideLiveState.cabinWorldPos.y);
    }
  });

  const halfD = RIM_DEPTH * 0.5;

  return (
    <group ref={wheelRef} position={[0, HUB_HEIGHT, 0]}>
      {[-halfD, halfD].map((zOff, idx) => (
        <group key={idx} position={[0, 0, zOff]}>
          <mesh>
            <torusGeometry args={[WHEEL_RADIUS, 0.24, 10, 72]} />
            <meshStandardMaterial
              color="#d8ebff"
              metalness={0.65}
              roughness={0.22}
              emissive="#8fd6ff"
              emissiveIntensity={0.7}
            />
          </mesh>
          <mesh>
            <torusGeometry args={[WHEEL_RADIUS * 0.72, 0.15, 8, 64]} />
            <meshStandardMaterial
              color="#c8eeff"
              metalness={0.5}
              roughness={0.2}
              emissive="#58d2ff"
              emissiveIntensity={0.9}
            />
          </mesh>
          <mesh>
            <torusGeometry args={[WHEEL_RADIUS * 0.34, 0.16, 8, 48]} />
            <meshStandardMaterial
              color="#ffe5a3"
              metalness={0.7}
              roughness={0.2}
              emissive="#ffbe52"
              emissiveIntensity={1.1}
            />
          </mesh>
        </group>
      ))}

      {spokes.map((ang, i) => (
        <group key={i} rotation={[0, 0, ang]}>
          {[-halfD, halfD].map((zOff, side) => (
            <group key={side} position={[0, 0, zOff]}>
              <mesh position={[WHEEL_RADIUS * 0.5, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.075, 0.11, WHEEL_RADIUS, 6]} />
                <meshStandardMaterial
                  color="#d2f4ff"
                  emissive="#64d8ff"
                  emissiveIntensity={1.05}
                  roughness={0.2}
                  metalness={0.4}
                />
              </mesh>
              <mesh position={[WHEEL_RADIUS * 0.36, 0.95, 0]} rotation={[0, 0, -0.58]}>
                <boxGeometry args={[2.9, 0.14, 0.14]} />
                <meshStandardMaterial color="#e4fbff" emissive="#7ae8ff" emissiveIntensity={1.35} toneMapped={false} />
              </mesh>
              <mesh position={[WHEEL_RADIUS * 0.36, -0.95, 0]} rotation={[0, 0, 0.58]}>
                <boxGeometry args={[2.9, 0.14, 0.14]} />
                <meshStandardMaterial color="#e4fbff" emissive="#7ae8ff" emissiveIntensity={1.35} toneMapped={false} />
              </mesh>
              <mesh position={[WHEEL_RADIUS * 0.68, 0.72, 0]} rotation={[0, 0, -0.62]}>
                <boxGeometry args={[2.1, 0.11, 0.11]} />
                <meshStandardMaterial color="#fff2cc" emissive="#ffc255" emissiveIntensity={1.25} toneMapped={false} />
              </mesh>
              <mesh position={[WHEEL_RADIUS * 0.68, -0.72, 0]} rotation={[0, 0, 0.62]}>
                <boxGeometry args={[2.1, 0.11, 0.11]} />
                <meshStandardMaterial color="#fff2cc" emissive="#ffc255" emissiveIntensity={1.25} toneMapped={false} />
              </mesh>
            </group>
          ))}

          {/* 吊舱横轴 */}
          <mesh position={[WHEEL_RADIUS, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.1, 0.1, RIM_DEPTH + 0.5, 8]} />
            <meshStandardMaterial color="#252c38" metalness={0.8} roughness={0.35} />
          </mesh>

          {/* 16 座透明维多利亚玻璃观景吊舱 */}
          <group position={[WHEEL_RADIUS, 0, 0]} rotation={[0, 0, -ang]}>
            <group
              ref={(el) => {
                gondolaRefs.current[i] = el;
              }}
            >
              <VictorianGlassCabin
                index={i}
                isVipOccupied={isRiding && i === ferrisRideLiveState.cabinIndex}
                ridingCharacter={ridingCharacter}
              />
            </group>
          </group>
        </group>
      ))}

      {/* 中心发光水晶星芒轮毂 */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[1.65, 1.65, RIM_DEPTH + 1.4, 16]} />
        <meshStandardMaterial
          color="#ffecc0"
          emissive="#ffbd48"
          emissiveIntensity={1.6}
          metalness={0.5}
          roughness={0.22}
          toneMapped={false}
        />
      </mesh>
      {[-halfD - 0.72, halfD + 0.72].map((zOff, idx) => (
        <mesh key={idx} position={[0, 0, zOff]}>
          <octahedronGeometry args={[1.95, 0]} />
          <meshStandardMaterial color="#e2fbff" emissive="#7aeaff" emissiveIntensity={1.9} toneMapped={false} />
        </mesh>
      ))}

      <instancedMesh ref={warmBulbsRef} args={[undefined, undefined, warmBulbPos.length]}>
        <sphereGeometry args={[0.19, 7, 7]} />
        <meshStandardMaterial color="#fff4cc" emissive="#ffb638" emissiveIntensity={2.35} toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={iceBulbsRef} args={[undefined, undefined, iceBulbPos.length]}>
        <sphereGeometry args={[0.16, 7, 7]} />
        <meshStandardMaterial color="#eafbff" emissive="#6de5ff" emissiveIntensity={2.25} toneMapped={false} />
      </instancedMesh>
    </group>
  );
};

/**
 * 右岸巨型发光冰晶摩天轮（支持玩家角色真实坐进 0 号透明玻璃观景吊舱，与小伙伴共赏 44m 高空雪镇！）
 */
export const LuminousFerrisWheel = ({
  position = [27.5, 0, -69],
  rotationY = -0.28,
  isRiding = false,
  ridingCharacter = 'lulu',
  onBoardClick,
}: {
  position?: [number, number, number];
  rotationY?: number;
  isRiding?: boolean;
  ridingCharacter?: CharacterId;
  onBoardClick?: () => void;
}) => {
  const timberPBR = useMemo(() => createTimberWoodPBR(3, 3), []);
  const snowPBR = useMemo(() => createSnowPBR(6), []);
  const boardingSignTex = useMemo(
    () => createShopSignTexture('STARLIGHT FERRIS WHEEL', 'Sit Inside Glass Cabin · 44m View', '#251a3c'),
    []
  );

  const legLength = Math.hypot(9.2, HUB_HEIGHT - 0.6);
  const legAngle = Math.atan2(9.2, HUB_HEIGHT - 0.6);
  const strutZ = RIM_DEPTH * 0.5 + 1.45;

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={(e) => {
        if (!onBoardClick || isRiding) return;
        e.stopPropagation();
        onBoardClick();
      }}
      onPointerOver={() => {
        if (onBoardClick && !isRiding) document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* 覆雪湖畔木栈道基座平台 */}
      <mesh position={[0, 0.45, 0]} receiveShadow>
        <boxGeometry args={[24.5, 0.9, 12.2]} />
        <meshStandardMaterial map={timberPBR.map} normalMap={timberPBR.normalMap} roughness={0.86} />
      </mesh>
      <mesh position={[0, 0.94, 0]} receiveShadow>
        <boxGeometry args={[24.8, 0.16, 12.5]} />
        <meshStandardMaterial map={snowPBR.map} normalMap={snowPBR.normalMap} roughness={0.88} />
      </mesh>

      {/* 互动登舱迎宾牌坊 */}
      <group position={[0, 1.0, 5.8]}>
        {[-2.3, 2.3].map((px, idx) => (
          <mesh key={idx} position={[px, 1.6, 0]}>
            <cylinderGeometry args={[0.12, 0.15, 3.2, 8]} />
            <meshStandardMaterial color="#3c2418" roughness={0.8} />
          </mesh>
        ))}
        <mesh position={[0, 3.2, 0.08]}>
          <planeGeometry args={[4.9, 1.05]} />
          <meshStandardMaterial
            map={boardingSignTex}
            emissiveMap={boardingSignTex}
            emissive="#ffe29c"
            emissiveIntensity={1.05}
            toneMapped={false}
          />
        </mesh>
        {[-2.3, 0, 2.3].map((lx, idx) => (
          <mesh key={idx} position={[lx, 3.85, 0.1]}>
            <sphereGeometry args={[0.16, 8, 8]} />
            <meshStandardMaterial color="#fff5d0" emissive="#ffbe44" emissiveIntensity={3.0} toneMapped={false} />
          </mesh>
        ))}
      </group>

      {/* 前后对称双 A 型复古锻铁巨型承重支架 */}
      {[-strutZ, strutZ].map((zOff, side) => (
        <group key={side} position={[0, 0.9, zOff]}>
          <mesh position={[-4.6, (HUB_HEIGHT - 0.6) * 0.5, 0]} rotation={[0, 0, -legAngle]} castShadow>
            <cylinderGeometry args={[0.32, 0.52, legLength, 8]} />
            <meshStandardMaterial color="#1d2638" metalness={0.82} roughness={0.36} />
          </mesh>
          <mesh position={[4.6, (HUB_HEIGHT - 0.6) * 0.5, 0]} rotation={[0, 0, legAngle]} castShadow>
            <cylinderGeometry args={[0.32, 0.52, legLength, 8]} />
            <meshStandardMaterial color="#1d2638" metalness={0.82} roughness={0.36} />
          </mesh>
          <mesh position={[0, HUB_HEIGHT * 0.42, 0]}>
            <boxGeometry args={[10.8, 0.36, 0.36]} />
            <meshStandardMaterial color="#222e42" metalness={0.8} roughness={0.38} />
          </mesh>
          <mesh position={[0, HUB_HEIGHT * 0.72, 0]}>
            <boxGeometry args={[5.4, 0.3, 0.3]} />
            <meshStandardMaterial color="#222e42" metalness={0.8} roughness={0.38} />
          </mesh>
        </group>
      ))}

      {/* 四角复古码头暖光灯柱 */}
      {[-11.4, 11.4].map((x) =>
        [-5.2, 5.2].map((z) => (
          <group key={`${x}-${z}`} position={[x, 1.0, z]}>
            <mesh position={[0, 1.6, 0]}>
              <cylinderGeometry args={[0.08, 0.12, 3.2, 6]} />
              <meshStandardMaterial color="#181f2c" metalness={0.82} roughness={0.4} />
            </mesh>
            <mesh position={[0, 3.35, 0]}>
              <sphereGeometry args={[0.28, 8, 8]} />
              <meshStandardMaterial color="#fff2c8" emissive="#ffb73b" emissiveIntensity={3.0} toneMapped={false} />
            </mesh>
          </group>
        ))
      )}

      {/* 旋转的发光冰晶摩天轮主体 + 16 座透明玻璃观景吊舱 */}
      <TurningCrystalWheel isRiding={isRiding} ridingCharacter={ridingCharacter} />

      <pointLight position={[0, HUB_HEIGHT, 6]} color="#ffc86e" intensity={130} distance={72} decay={1.55} />
    </group>
  );
};
