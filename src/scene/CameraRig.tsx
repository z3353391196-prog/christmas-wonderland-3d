import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { getPathCenterX, PATH_START_Z } from './LuminousPathway';
import { CuteCharacterFigure, type CharacterId } from './CuteCharacters';
import {
  PLAYER_COLLISION_RADIUS,
  playerLiveState,
  resolvePlayerCollisions,
} from './collisionWorld';
import {
  INTERIOR_SHOP_SPOTS,
  cableCarLiveState,
  ferrisRideLiveState,
  findNearestInteractable,
  playerEmoteLiveState,
  playerFacingLiveState,
  type InteriorShopId,
  type NearbyTarget,
} from './interactionState';
import { CRYSTAL_PALACE_POS, CRYSTAL_PALACE_ROT_Y } from './IceCrystalPalace';
import { CASTLE_WORLD_POS } from './HogwartsCastleBackdrop';
import { audioEngine } from '../utils/audioEngine';

export type CameraMode =
  | 'WALK_IN'
  | 'PLAZA_ORBIT'
  | 'PATH_PREVIEW'
  | 'LAKESIDE_VIEW'
  | 'HEART_WALL'
  | 'EXPLORE'
  | 'FERRIS_RIDE'
  | 'INTERIOR_SHOP'
  | 'PALACE_INTERIOR'
  | 'CASTLE_INTERIOR'
  | 'CABLE_CAR_RIDE';

interface CameraRigProps {
  mode: CameraMode;
  walkTrigger: number;
  rotationSpeed: number;
  playerCharacter: CharacterId;
  activeInteriorShop?: InteriorShopId | null;
  ferrisCameraInside?: boolean;
  cableCarCameraInside?: boolean;
  onWalkComplete: () => void;
  onUserInteract: () => void;
  onNearbyTargetChange?: (target: NearbyTarget | null) => void;
  onFerrisAltitudeChange?: (altMeters: number) => void;
  onCableCarStatusChange?: (progressPct: number, altMeters: number) => void;
}

const WALK_DURATION = 12.0;

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * 碰撞与可行走区域约束（调用共享全场景碰撞世界，防止角色穿模进建筑、摊位、路灯、花坛或任意 NPC）
 */
function clampWalkablePosition(pos: THREE.Vector3) {
  resolvePlayerCollisions(pos, PLAYER_COLLISION_RADIUS);
}

/**
 * 玩家在雪地行走时实时留下的动态踩雪脚印（对象池 48 枚，16 秒后自然渐隐，零卡顿）
 */
const MAX_FOOTPRINTS = 48;

const SnowFootprintTrail = ({
  playerPosRef,
  playerYawRef,
  active,
}: {
  playerPosRef: React.MutableRefObject<THREE.Vector3>;
  playerYawRef: React.MutableRefObject<number>;
  active: boolean;
}) => {
  const meshRefs = useRef<(THREE.Mesh | null)[]>([]);
  const prints = useRef(
    Array.from({ length: MAX_FOOTPRINTS }, () => ({ x: 0, z: 0, yaw: 0, born: -999 }))
  );
  const cursorRef = useRef(0);
  const lastStepRef = useRef(new THREE.Vector2(999, 999));
  const leftRightRef = useRef(1);

  useFrame((state) => {
    const now = state.clock.elapsedTime;
    if (active) {
      const px = playerPosRef.current.x;
      const pz = playerPosRef.current.z;
      const dist = Math.hypot(px - lastStepRef.current.x, pz - lastStepRef.current.y);
      if (dist > 0.62 && dist < 8) {
        lastStepRef.current.set(px, pz);
        const side = leftRightRef.current;
        leftRightRef.current = -side;
        const yaw = playerYawRef.current;
        const slot = prints.current[cursorRef.current % MAX_FOOTPRINTS];
        slot.x = px + Math.cos(yaw) * 0.2 * side;
        slot.z = pz - Math.sin(yaw) * 0.2 * side;
        slot.yaw = yaw;
        slot.born = now;
        cursorRef.current++;

        // 根据地表材质实时切换石板路 / 雪地脚步声（同步新版环镇道路与商业步行街）
        const isCobbleStone =
          Math.hypot(px, pz) < 22.0 ||
          (Math.abs(px) < 8.8 && pz >= -29.5 && pz <= 0) ||
          (pz > 20 && Math.abs(px - getPathCenterX(pz)) < 3.8) ||
          (Math.abs(Math.abs(px) - 39.5) < 3.6 && pz >= -30 && pz <= 37.6) ||
          (Math.abs(pz - 34.0) < 3.8 && Math.abs(px) < 43) ||
          (Math.abs(pz + 27.6) < 2.9 && Math.abs(px) < 43) ||
          (Math.abs(pz + 1.5) < 2.8 && Math.abs(px) >= 20 && Math.abs(px) <= 41);
        audioEngine.playFootstep(isCobbleStone ? 'stone' : 'snow');
      } else if (dist >= 8) {
        lastStepRef.current.set(px, pz);
      }
    }

    for (let i = 0; i < MAX_FOOTPRINTS; i++) {
      const m = meshRefs.current[i];
      if (!m) continue;
      const p = prints.current[i];
      const age = now - p.born;
      if (p.born < 0 || age > 16) {
        m.visible = false;
      } else {
        m.visible = true;
        m.position.set(p.x, 0.095, p.z);
        m.rotation.set(-Math.PI / 2, 0, -p.yaw);
        const mat = m.material as THREE.MeshBasicMaterial;
        mat.opacity = 0.34 * Math.max(0, 1 - age / 16);
      }
    }
  });

  return (
    <group>
      {Array.from({ length: MAX_FOOTPRINTS }).map((_, i) => (
        <mesh
          key={i}
          ref={(el) => {
            meshRefs.current[i] = el;
          }}
          visible={false}
          scale={[0.16, 0.23, 1]}
        >
          <circleGeometry args={[1, 10]} />
          <meshBasicMaterial color="#9cb6d8" transparent opacity={0.3} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
};

/**
 * 玩家使用背包道具时的 3D 动作反馈 + 可见手持道具（烤肠串/冒泡黄油啤酒杯/红平安果/放烟花欢呼 + 漂浮星芒爱心）
 */
const PlayerActionFeedback = ({ avatarBodyRef }: { avatarBodyRef: React.RefObject<THREE.Group> }) => {
  const sparklesRef = useRef<THREE.Group>(null);
  const sausageRef = useRef<THREE.Group>(null);
  const sweetPotatoRef = useRef<THREE.Group>(null);
  const mugRef = useRef<THREE.Group>(null);
  const appleRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const now = performance.now();
    const remain = playerEmoteLiveState.until - now;
    const kind = remain > 0 ? playerEmoteLiveState.kind : null;
    const elapsed = (now - playerEmoteLiveState.startedAt) * 0.001;
    const t = state.clock.elapsedTime;

    if (sausageRef.current) sausageRef.current.visible = kind === 'eat';
    if (sweetPotatoRef.current) sweetPotatoRef.current.visible = kind === 'sweetpotato';
    if (mugRef.current) mugRef.current.visible = kind === 'drink';
    if (appleRef.current) appleRef.current.visible = kind === 'apple' || kind === 'gift';

    if (avatarBodyRef.current) {
      if (kind === 'eat') {
        // 吃烤肠：开心咀嚼小蹦跳 + 左右满足晃身
        avatarBodyRef.current.position.y = Math.abs(Math.sin(elapsed * 9.5)) * 0.14;
        avatarBodyRef.current.rotation.z = Math.sin(elapsed * 12) * 0.1;
        avatarBodyRef.current.rotation.y = 0;
        if (sausageRef.current) {
          sausageRef.current.position.y = 0.72 + Math.sin(elapsed * 14) * 0.08;
          sausageRef.current.rotation.z = -0.35 + Math.sin(elapsed * 14) * 0.25;
        }
      } else if (kind === 'sweetpotato') {
        // 吃热烤红薯：先呼呼吹两口再大口咀嚼，全身暖融融幸福摇摆！
        avatarBodyRef.current.position.y = Math.abs(Math.sin(elapsed * 7.8)) * 0.12;
        avatarBodyRef.current.rotation.z = Math.sin(elapsed * 8.5) * 0.11;
        avatarBodyRef.current.rotation.y = 0;
        if (sweetPotatoRef.current) {
          sweetPotatoRef.current.position.y = 0.78 + Math.sin(elapsed * 9.2) * 0.11;
          sweetPotatoRef.current.rotation.x = -0.22 + Math.sin(elapsed * 9.2) * 0.22;
        }
      } else if (kind === 'drink') {
        // 喝热黄油啤酒：豪爽举杯干杯后仰摇摆
        avatarBodyRef.current.position.y = Math.abs(Math.sin(elapsed * 6.5)) * 0.1;
        avatarBodyRef.current.rotation.z = Math.sin(elapsed * 6.5) * 0.08;
        avatarBodyRef.current.rotation.y = 0;
        if (mugRef.current) {
          mugRef.current.position.y = 0.78 + Math.sin(elapsed * 6.5) * 0.18;
          mugRef.current.rotation.x = -0.35 - Math.max(0, Math.sin(elapsed * 6.5)) * 0.45;
        }
      } else if (kind === 'apple' || kind === 'gift') {
        // 平安果/送礼：开心转圈跳跃欢呼！
        avatarBodyRef.current.position.y = Math.abs(Math.sin(elapsed * 8.0)) * 0.24;
        avatarBodyRef.current.rotation.y = elapsed < 1.2 ? elapsed * Math.PI * 2 : 0;
        avatarBodyRef.current.rotation.z = Math.sin(elapsed * 9) * 0.08;
        if (appleRef.current) {
          appleRef.current.position.y = 0.82 + Math.sin(elapsed * 9) * 0.12;
        }
      } else if (kind === 'firework') {
        // 手动放烟花：激动连续欢呼跳跃看天！
        avatarBodyRef.current.position.y = Math.abs(Math.sin(elapsed * 10.5)) * 0.28;
        avatarBodyRef.current.rotation.z = Math.sin(elapsed * 10.5) * 0.12;
        avatarBodyRef.current.rotation.y = 0;
      } else {
        avatarBodyRef.current.position.y = THREE.MathUtils.lerp(avatarBodyRef.current.position.y, 0, 0.2);
        avatarBodyRef.current.rotation.z = THREE.MathUtils.lerp(avatarBodyRef.current.rotation.z, 0, 0.2);
        avatarBodyRef.current.rotation.y = THREE.MathUtils.lerp(avatarBodyRef.current.rotation.y, 0, 0.2);
      }
    }

    if (sparklesRef.current) {
      sparklesRef.current.visible = Boolean(kind);
      if (kind) {
        sparklesRef.current.rotation.y = t * 3.2;
        sparklesRef.current.position.y = 1.98 + Math.sin(t * 7.5) * 0.15;
      }
    }
  });

  return (
    <group>
      {/* 1. 手持滋滋脆皮烤肠串 */}
      <group ref={sausageRef} visible={false} position={[0.38, 0.72, 0.52]}>
        <mesh position={[0, -0.18, 0]}>
          <cylinderGeometry args={[0.015, 0.015, 0.34, 6]} />
          <meshStandardMaterial color="#d8b57c" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.08, 0]}>
          <capsuleGeometry args={[0.095, 0.26, 8, 12]} />
          <meshStandardMaterial color="#c4381a" emissive="#5c1406" emissiveIntensity={0.4} roughness={0.32} />
        </mesh>
        {/* 烤肠热气小白球 */}
        <mesh position={[0, 0.36, 0]}>
          <sphereGeometry args={[0.08, 8, 8]} />
          <meshBasicMaterial color="#fff8e8" transparent opacity={0.55} />
        </mesh>
      </group>

      {/* 1.5 手持热腾腾掰开流蜜烤红薯（紫褐焦皮 + 金黄流蜜芯 + 袅袅热气） */}
      <group ref={sweetPotatoRef} visible={false} position={[0, 0.78, 0.56]}>
        <mesh position={[-0.1, 0, 0]} rotation={[0, 0, 0.35]}>
          <capsuleGeometry args={[0.1, 0.18, 8, 12]} />
          <meshStandardMaterial color="#6e2c26" roughness={0.86} />
        </mesh>
        <mesh position={[0.1, 0, 0]} rotation={[0, 0, -0.35]}>
          <capsuleGeometry args={[0.1, 0.18, 8, 12]} />
          <meshStandardMaterial color="#6e2c26" roughness={0.86} />
        </mesh>
        {/* 掰开的金黄流蜜红薯芯 */}
        <mesh position={[0, 0.04, 0.06]}>
          <sphereGeometry args={[0.11, 10, 10]} />
          <meshStandardMaterial
            color="#ffcb42"
            emissive="#ff921e"
            emissiveIntensity={1.25}
            roughness={0.32}
          />
        </mesh>
        {/* 袅袅热气 */}
        <mesh position={[-0.04, 0.28, 0.04]}>
          <sphereGeometry args={[0.07, 8, 8]} />
          <meshBasicMaterial color="#fff8e8" transparent opacity={0.55} />
        </mesh>
        <mesh position={[0.06, 0.42, 0.02]}>
          <sphereGeometry args={[0.055, 8, 8]} />
          <meshBasicMaterial color="#fff8e8" transparent opacity={0.4} />
        </mesh>
      </group>

      {/* 2. 手持冒泡热黄油啤酒杯 */}
      <group ref={mugRef} visible={false} position={[0.42, 0.82, 0.52]}>
        <mesh>
          <cylinderGeometry args={[0.14, 0.12, 0.32, 12]} />
          <meshStandardMaterial color="#d88f28" emissive="#ff9c24" emissiveIntensity={0.65} roughness={0.35} />
        </mesh>
        {/* 白色绵密奶盖泡沫 */}
        <mesh position={[0, 0.18, 0]}>
          <sphereGeometry args={[0.145, 10, 10]} />
          <meshStandardMaterial color="#fff9eb" emissive="#ffeec8" emissiveIntensity={0.4} roughness={0.85} />
        </mesh>
        <mesh position={[0.14, 0, 0]}>
          <torusGeometry args={[0.08, 0.025, 6, 12]} />
          <meshStandardMaterial color="#b06c18" roughness={0.4} />
        </mesh>
      </group>

      {/* 3. 手持红彤彤圣诞平安果 */}
      <group ref={appleRef} visible={false} position={[0, 0.82, 0.58]}>
        <mesh>
          <sphereGeometry args={[0.18, 14, 14]} />
          <meshStandardMaterial color="#e01e2b" emissive="#7a0c14" emissiveIntensity={0.35} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0.2, 0]}>
          <cylinderGeometry args={[0.018, 0.022, 0.1, 6]} />
          <meshStandardMaterial color="#4a2a14" roughness={0.9} />
        </mesh>
        <mesh position={[0.07, 0.2, 0]} rotation={[0, 0, -0.5]}>
          <boxGeometry args={[0.11, 0.04, 0.06]} />
          <meshStandardMaterial color="#2ea043" roughness={0.6} />
        </mesh>
      </group>

      {/* 4. 头顶漂浮星光与粉红爱心欢呼光环 */}
      <group ref={sparklesRef} visible={false} position={[0, 1.98, 0]}>
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const a = (i / 6) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.48, (i % 2) * 0.18, Math.sin(a) * 0.48]}>
              <octahedronGeometry args={[0.12, 0]} />
              <meshStandardMaterial
                color={i % 2 === 0 ? '#ff74a8' : '#ffe272'}
                emissive={i % 2 === 0 ? '#ff3f86' : '#ffb930'}
                emissiveIntensity={3.0}
                toneMapped={false}
              />
            </mesh>
          );
        })}
      </group>
    </group>
  );
};

/**
 * 第三人称可切换萌系动画主角（支持 12 位角色自由切换，随身暖光小提灯 + 道具互动动作）
 */
const ThirdPersonCuteAvatar = ({
  characterId,
  groupRef,
  isMovingRef,
  isRunningRef,
}: {
  characterId: CharacterId;
  groupRef: React.RefObject<THREE.Group>;
  isMovingRef: React.MutableRefObject<boolean>;
  isRunningRef: React.MutableRefObject<boolean>;
}) => {
  const actionBodyRef = useRef<THREE.Group>(null);
  return (
    <group ref={groupRef} position={[0, 0.08, 17.8]}>
      <group ref={actionBodyRef}>
        <CuteCharacterFigure
          characterId={characterId}
          scale={1.18}
          withLantern={true}
          isMovingRef={isMovingRef}
          isRunningRef={isRunningRef}
        />
        <PlayerActionFeedback avatarBodyRef={actionBodyRef} />
      </group>
    </group>
  );
};

/**
 * 电影级六模式镜头与第三人称萌系角色步行漫游系统
 */
export const CameraRig = ({
  mode,
  walkTrigger,
  rotationSpeed,
  playerCharacter,
  activeInteriorShop,
  ferrisCameraInside = true,
  cableCarCameraInside = true,
  onWalkComplete,
  onUserInteract,
  onNearbyTargetChange,
  onFerrisAltitudeChange,
  onCableCarStatusChange,
}: CameraRigProps) => {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();

  const walkTimeRef = useRef(0);
  const isWalkingRef = useRef(mode === 'WALK_IN');
  const tempPos = useRef(new THREE.Vector3());
  const tempTarget = useRef(new THREE.Vector3());
  const prevCabinPosRef = useRef(new THREE.Vector3());
  const ferrisInitRef = useRef(false);
  const prevCablePosRef = useRef(new THREE.Vector3());
  const cableInitRef = useRef(false);
  const nearbyTimerRef = useRef(0);
  const lastNearbyKeyRef = useRef('');
  const lastReportedAltRef = useRef(-1);
  const lastCablePctRef = useRef(-1);
  const prevModeRef = useRef<CameraMode>(mode);
  const lastShopIdRef = useRef<InteriorShopId | null>(null);

  // 第三人称漫游状态
  const playerRef = useRef<THREE.Group>(null);
  const playerPosRef = useRef(new THREE.Vector3(0, 0.08, 18.5));
  const playerYawRef = useRef(Math.PI); // 初始面朝北（-Z）望向圣诞树与冰湖
  const isMovingRef = useRef(false);
  const isRunningRef = useRef(false);
  const keysRef = useRef<Set<string>>(new Set());
  const forwardVec = useRef(new THREE.Vector3());
  const rightVec = useRef(new THREE.Vector3());
  const moveDir = useRef(new THREE.Vector3());

  // 键盘监听（输入框聚焦时不拦截打字，仅在 EXPLORE 模式下响应 WASD / 方向键 / Shift）
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      keysRef.current.add(e.code);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };
    const onBlur = () => {
      keysRef.current.clear();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  useEffect(() => {
    if (mode === 'WALK_IN') {
      walkTimeRef.current = 0;
      isWalkingRef.current = true;
      const startZ = PATH_START_Z - 6;
      camera.position.set(getPathCenterX(startZ), 3.0, startZ);
      if (controlsRef.current) {
        controlsRef.current.target.set(getPathCenterX(startZ - 20), 4.6, startZ - 20);
        controlsRef.current.update();
      }
    } else if (mode === 'PATH_PREVIEW') {
      isWalkingRef.current = false;
      const previewZ = 52;
      camera.position.set(getPathCenterX(previewZ), 3.15, previewZ);
      if (controlsRef.current) {
        controlsRef.current.target.set(0, 8.2, 4);
        controlsRef.current.update();
      }
    } else if (mode === 'PLAZA_ORBIT') {
      isWalkingRef.current = false;
      // 宽画幅电影机位：避开入口近景松枝，完整呈现中央仿真大圣诞树、霍格莫德店铺、左后方巍峨冰晶宫、右后方摩天轮与霍格沃茨城堡
      camera.position.set(0, 10.6, 33.4);
      if (controlsRef.current) {
        controlsRef.current.target.set(0, 11.4, -8);
        controlsRef.current.update();
      }
    } else if (mode === 'LAKESIDE_VIEW') {
      isWalkingRef.current = false;
      camera.position.set(0, 9.2, -12.5);
      if (controlsRef.current) {
        controlsRef.current.target.set(0, 14.5, -66);
        controlsRef.current.update();
      }
    } else if (mode === 'HEART_WALL') {
      isWalkingRef.current = false;
      // 正面浪漫聚焦 3D 玫瑰金照片爱心墙
      camera.position.set(0, 10.6, 26.8);
      if (controlsRef.current) {
        controlsRef.current.target.set(0, 10.6, 11.8);
        controlsRef.current.update();
      }
    } else if (mode === 'EXPLORE') {
      isWalkingRef.current = false;
      if (prevModeRef.current === 'INTERIOR_SHOP' && lastShopIdRef.current) {
        // 从 3D 小店推门走回街道：无缝落在刚刚离开的小店门前！
        const spot = INTERIOR_SHOP_SPOTS.find((s) => s.id === lastShopIdRef.current);
        if (spot) {
          const outLocal = new THREE.Vector3(0, 0.08, 4.8).applyAxisAngle(
            new THREE.Vector3(0, 1, 0),
            spot.rotY
          );
          playerPosRef.current.set(spot.pos[0] + outLocal.x, 0.08, spot.pos[2] + outLocal.z);
          playerYawRef.current = spot.rotY;
        }
      } else {
        playerPosRef.current.set(0, 0.08, 17.8);
        playerYawRef.current = Math.PI;
      }
      clampWalkablePosition(playerPosRef.current);
      playerLiveState.active = true;
      playerLiveState.x = playerPosRef.current.x;
      playerLiveState.z = playerPosRef.current.z;
      playerFacingLiveState.yaw = playerYawRef.current;
      if (playerRef.current) {
        playerRef.current.position.copy(playerPosRef.current);
        playerRef.current.rotation.y = playerYawRef.current;
      }
      const camBack = new THREE.Vector3(0, 3.3, 5.6).applyAxisAngle(
        new THREE.Vector3(0, 1, 0),
        playerYawRef.current - Math.PI
      );
      camera.position.set(
        playerPosRef.current.x + camBack.x,
        3.3,
        playerPosRef.current.z + camBack.z
      );
      if (controlsRef.current) {
        controlsRef.current.target.set(playerPosRef.current.x, 1.45, playerPosRef.current.z);
        controlsRef.current.update();
      }
    } else if (mode === 'INTERIOR_SHOP' && activeInteriorShop) {
      isWalkingRef.current = false;
      lastShopIdRef.current = activeInteriorShop;
      const spot = INTERIOR_SHOP_SPOTS.find((s) => s.id === activeInteriorShop);
      if (spot) {
        const up = new THREE.Vector3(0, 1, 0);
        const camLocal = new THREE.Vector3(0, 1.98, 2.38).applyAxisAngle(up, spot.rotY);
        const tgtLocal = new THREE.Vector3(0, 1.48, -0.58).applyAxisAngle(up, spot.rotY);
        camera.position.set(
          spot.pos[0] + camLocal.x,
          spot.pos[1] + camLocal.y,
          spot.pos[2] + camLocal.z
        );
        if (controlsRef.current) {
          controlsRef.current.target.set(
            spot.pos[0] + tgtLocal.x,
            spot.pos[1] + tgtLocal.y,
            spot.pos[2] + tgtLocal.z
          );
          controlsRef.current.update();
        }
      }
    } else if (mode === 'PALACE_INTERIOR') {
      isWalkingRef.current = false;
      const up = new THREE.Vector3(0, 1, 0);
      const camLocal = new THREE.Vector3(0, 5.4, 4.4).applyAxisAngle(up, CRYSTAL_PALACE_ROT_Y);
      const tgtLocal = new THREE.Vector3(0, 4.8, -2.6).applyAxisAngle(up, CRYSTAL_PALACE_ROT_Y);
      camera.position.set(
        CRYSTAL_PALACE_POS[0] + camLocal.x,
        CRYSTAL_PALACE_POS[1] + camLocal.y,
        CRYSTAL_PALACE_POS[2] + camLocal.z
      );
      if (controlsRef.current) {
        controlsRef.current.target.set(
          CRYSTAL_PALACE_POS[0] + tgtLocal.x,
          CRYSTAL_PALACE_POS[1] + tgtLocal.y,
          CRYSTAL_PALACE_POS[2] + tgtLocal.z
        );
        controlsRef.current.update();
      }
    } else if (mode === 'CASTLE_INTERIOR') {
      isWalkingRef.current = false;
      const floorY = CASTLE_WORLD_POS[1] + 1.62;
      camera.position.set(CASTLE_WORLD_POS[0], floorY + 4.3, CASTLE_WORLD_POS[2] + 5.2);
      if (controlsRef.current) {
        controlsRef.current.target.set(CASTLE_WORLD_POS[0], floorY + 3.5, CASTLE_WORLD_POS[2] - 3.2);
        controlsRef.current.update();
      }
    } else if (mode === 'FERRIS_RIDE') {
      isWalkingRef.current = false;
      ferrisRideLiveState.riding = true;
      ferrisInitRef.current = false;
      playerLiveState.active = false;
      onNearbyTargetChange?.(null);
      lastNearbyKeyRef.current = '';
    } else if (mode === 'CABLE_CAR_RIDE') {
      isWalkingRef.current = false;
      cableCarLiveState.riding = true;
      cableInitRef.current = false;
      playerLiveState.active = false;
      onNearbyTargetChange?.(null);
      lastNearbyKeyRef.current = '';
    }
    prevModeRef.current = mode;
    if (mode !== 'EXPLORE') {
      playerLiveState.active = false;
      onNearbyTargetChange?.(null);
      lastNearbyKeyRef.current = '';
    }
    if (mode !== 'FERRIS_RIDE') {
      ferrisRideLiveState.riding = false;
      ferrisInitRef.current = false;
    }
    if (mode !== 'CABLE_CAR_RIDE') {
      cableCarLiveState.riding = false;
      cableInitRef.current = false;
    }
  }, [mode, activeInteriorShop, ferrisCameraInside, cableCarCameraInside, walkTrigger, camera, onNearbyTargetChange]);

  useFrame((state, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;
    const dt = Math.min(delta, 0.05);

    if (isWalkingRef.current && mode === 'WALK_IN') {
      walkTimeRef.current += dt;
      const rawT = Math.min(walkTimeRef.current / WALK_DURATION, 1);
      const t = easeInOutCubic(rawT);

      const startZ = PATH_START_Z - 6;
      const endZ = 33.4;
      const curZ = THREE.MathUtils.lerp(startZ, endZ, t);

      const pathFade = 1 - THREE.MathUtils.smoothstep(rawT, 0.68, 1.0);
      const curX = getPathCenterX(curZ) * pathFade;

      const bob = Math.sin(state.clock.elapsedTime * 3.0) * 0.075 * (1 - rawT);
      const curY = THREE.MathUtils.lerp(3.0, 10.6, Math.pow(t, 1.5)) + bob;

      tempPos.current.set(curX, curY, curZ);
      camera.position.lerp(tempPos.current, 0.12);

      const lookZ = THREE.MathUtils.lerp(curZ - 22, -8, THREE.MathUtils.smoothstep(rawT, 0.14, 0.85));
      const lookX = getPathCenterX(Math.max(21, lookZ)) * (1 - THREE.MathUtils.smoothstep(rawT, 0.3, 0.85));
      const lookY = THREE.MathUtils.lerp(4.8, 11.4, t);
      tempTarget.current.set(lookX, lookY, lookZ);
      controls.target.lerp(tempTarget.current, 0.1);
      controls.update();

      if (rawT >= 1) {
        isWalkingRef.current = false;
        onWalkComplete();
      }
      return;
    }

    if (mode === 'EXPLORE') {
      const keys = keysRef.current;
      const moveF = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
      const moveR = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
      const running = keys.has('ShiftLeft') || keys.has('ShiftRight');
      isRunningRef.current = running;

      if (moveF !== 0 || moveR !== 0) {
        isMovingRef.current = true;
        camera.getWorldDirection(forwardVec.current);
        forwardVec.current.y = 0;
        if (forwardVec.current.lengthSq() > 0.0001) forwardVec.current.normalize();
        rightVec.current.set(-forwardVec.current.z, 0, forwardVec.current.x);

        moveDir.current
          .set(0, 0, 0)
          .addScaledVector(forwardVec.current, moveF)
          .addScaledVector(rightVec.current, moveR);
        if (moveDir.current.lengthSq() > 0.0001) moveDir.current.normalize();

        const speed = running ? 11.5 : 6.4;
        const oldX = playerPosRef.current.x;
        const oldZ = playerPosRef.current.z;

        playerPosRef.current.x += moveDir.current.x * speed * dt;
        playerPosRef.current.z += moveDir.current.z * speed * dt;
        clampWalkablePosition(playerPosRef.current);

        const dx = playerPosRef.current.x - oldX;
        const dz = playerPosRef.current.z - oldZ;

        // 同步平移相机与观察中心，保证用户随时可自由鼠标环绕观察而不抢镜头
        camera.position.x += dx;
        camera.position.z += dz;
        controls.target.set(playerPosRef.current.x, 1.45, playerPosRef.current.z);

        // 平滑阻尼转向行进方向（彻底告别瞬转）
        const targetYaw = Math.atan2(moveDir.current.x, moveDir.current.z);
        let diff = targetYaw - playerYawRef.current;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        playerYawRef.current += diff * Math.min(1, dt * 8.2);
      } else {
        isMovingRef.current = false;
        // 即使玩家静止，也持续解算与动态路过 NPC/滑冰者的碰撞分离，避免被路过角色穿模
        const prevX = playerPosRef.current.x;
        const prevZ = playerPosRef.current.z;
        clampWalkablePosition(playerPosRef.current);
        const pushDx = playerPosRef.current.x - prevX;
        const pushDz = playerPosRef.current.z - prevZ;
        if (Math.abs(pushDx) > 1e-5 || Math.abs(pushDz) > 1e-5) {
          camera.position.x += pushDx;
          camera.position.z += pushDz;
        }
        controls.target.lerp(
          tempTarget.current.set(playerPosRef.current.x, 1.45, playerPosRef.current.z),
          0.14
        );
      }

      playerLiveState.active = true;
      playerLiveState.x = playerPosRef.current.x;
      playerLiveState.z = playerPosRef.current.z;
      playerFacingLiveState.yaw = playerYawRef.current;

      // 每 0.18 秒更新一次附近可互动目标（推门小店/摊位/NPC/摩天轮），避免 React 高频重渲染
      nearbyTimerRef.current += dt;
      if (nearbyTimerRef.current >= 0.18) {
        nearbyTimerRef.current = 0;
        const hit = findNearestInteractable(playerPosRef.current.x, playerPosRef.current.z);
        const key = hit
          ? hit.kind === 'interior'
            ? `interior:${hit.shop.id}`
            : hit.kind === 'shop'
            ? `shop:${hit.shop.id}`
            : hit.kind === 'npc'
            ? `npc:${hit.npc.id}`
            : hit.kind
          : '';
        if (key !== lastNearbyKeyRef.current) {
          lastNearbyKeyRef.current = key;
          onNearbyTargetChange?.(hit);
        }
      }

      // 空间引导轻微镜头推近（靠近可互动店铺/NPC/地标时柔和微聚焦，离开自动舒展）
      if (lastNearbyKeyRef.current) {
        const offset = tempPos.current.copy(camera.position).sub(controls.target);
        const curDist = offset.length();
        if (curDist > 5.4 && curDist < 11.5) {
          const goalDist = THREE.MathUtils.damp(curDist, 5.1, 1.8, dt);
          offset.setLength(goalDist);
          camera.position.copy(controls.target).add(offset);
        }
      }

      if (playerRef.current) {
        playerRef.current.position.copy(playerPosRef.current);
        playerRef.current.rotation.y = playerYawRef.current;
      }

      controls.update();
      return;
    }

    // 星空摩天轮透明玻璃吊舱坐乘模式（支持「舱内同坐视角」与「舱外环绕全景视角」自由切换！）
    if (mode === 'FERRIS_RIDE') {
      const cabin = ferrisRideLiveState.cabinWorldPos;
      if (!ferrisInitRef.current) {
        ferrisInitRef.current = true;
        prevCabinPosRef.current.copy(cabin);
        if (ferrisCameraInside) {
          // 舱内同坐视角：就在透明玻璃吊舱内，直接看到主角与小伙伴坐在红丝绒长椅上，隔窗眺望小镇！
          camera.position.set(cabin.x + 0.12, cabin.y + 0.25, cabin.z + 1.05);
          controls.target.set(cabin.x, cabin.y - 0.12, cabin.z - 0.38);
        } else {
          // 舱外全景视角：跟拍透明玻璃吊舱与 360° 俯瞰圣诞小镇和漫天烟花
          camera.position.set(cabin.x - 1.8, cabin.y + 0.65, cabin.z + 3.9);
          controls.target.set(cabin.x, cabin.y - 0.1, cabin.z);
        }
      } else {
        const dx = cabin.x - prevCabinPosRef.current.x;
        const dy = cabin.y - prevCabinPosRef.current.y;
        const dz = cabin.z - prevCabinPosRef.current.z;
        camera.position.x += dx;
        camera.position.y += dy;
        camera.position.z += dz;
        controls.target.x += dx;
        controls.target.y += dy;
        controls.target.z += dz;
        prevCabinPosRef.current.copy(cabin);
      }
      const roundedAlt = Math.round(ferrisRideLiveState.altitudeMeters);
      if (roundedAlt !== lastReportedAltRef.current) {
        lastReportedAltRef.current = roundedAlt;
        onFerrisAltitudeChange?.(roundedAlt);
      }
      controls.update();
      return;
    }

    // 阿尔卑斯星空高空缆车直通城堡模式（支持舱内同坐 & 舱外跟拍飞越冰湖！）
    if (mode === 'CABLE_CAR_RIDE') {
      const cabin = cableCarLiveState.cabinWorldPos;
      if (!cableInitRef.current) {
        cableInitRef.current = true;
        prevCablePosRef.current.copy(cabin);
        if (cableCarCameraInside) {
          camera.position.set(cabin.x, cabin.y + 0.24, cabin.z - 0.96);
          controls.target.set(cabin.x, cabin.y - 0.12, cabin.z + 0.52);
        } else {
          camera.position.set(cabin.x - 4.4, cabin.y + 1.45, cabin.z + 5.8);
          controls.target.set(cabin.x, cabin.y - 0.15, cabin.z - 2.2);
        }
      } else {
        const dx = cabin.x - prevCablePosRef.current.x;
        const dy = cabin.y - prevCablePosRef.current.y;
        const dz = cabin.z - prevCablePosRef.current.z;
        camera.position.x += dx;
        camera.position.y += dy;
        camera.position.z += dz;
        controls.target.x += dx;
        controls.target.y += dy;
        controls.target.z += dz;
        prevCablePosRef.current.copy(cabin);
      }
      const pct = Math.round(cableCarLiveState.progress * 100);
      if (pct !== lastCablePctRef.current) {
        lastCablePctRef.current = pct;
        onCableCarStatusChange?.(pct, Math.round(cableCarLiveState.altitudeMeters));
      }
      controls.update();
      return;
    }

    if (rotationSpeed !== 0) {
      controls.setAzimuthalAngle(controls.getAzimuthalAngle() + rotationSpeed);
    }
    controls.update();
  });

  return (
    <>
      {mode === 'EXPLORE' && (
        <ThirdPersonCuteAvatar
          characterId={playerCharacter}
          groupRef={playerRef}
          isMovingRef={isMovingRef}
          isRunningRef={isRunningRef}
        />
      )}
      <SnowFootprintTrail
        playerPosRef={playerPosRef}
        playerYawRef={playerYawRef}
        active={mode === 'EXPLORE'}
      />
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.06}
        enablePan={false}
        enableZoom={true}
        minDistance={
          mode === 'INTERIOR_SHOP'
            ? 0.65
            : mode === 'PALACE_INTERIOR' || mode === 'CASTLE_INTERIOR'
            ? 1.5
            : mode === 'FERRIS_RIDE'
            ? ferrisCameraInside
              ? 0.7
              : 2.2
            : mode === 'CABLE_CAR_RIDE'
            ? cableCarCameraInside
              ? 0.75
              : 2.8
            : mode === 'EXPLORE'
            ? 2.9
            : 12
        }
        maxDistance={
          mode === 'INTERIOR_SHOP'
            ? 2.95
            : mode === 'PALACE_INTERIOR'
            ? 6.4
            : mode === 'CASTLE_INTERIOR'
            ? 7.8
            : mode === 'FERRIS_RIDE'
            ? ferrisCameraInside
              ? 4.6
              : 38
            : mode === 'CABLE_CAR_RIDE'
            ? cableCarCameraInside
              ? 4.8
              : 32
            : mode === 'EXPLORE'
            ? 14
            : 96
        }
        minPolarAngle={
          mode === 'INTERIOR_SHOP' || mode === 'PALACE_INTERIOR' || mode === 'CASTLE_INTERIOR'
            ? Math.PI * 0.2
            : Math.PI * 0.14
        }
        maxPolarAngle={
          mode === 'INTERIOR_SHOP' || mode === 'PALACE_INTERIOR' || mode === 'CASTLE_INTERIOR'
            ? Math.PI * 0.66
            : mode === 'FERRIS_RIDE' || mode === 'CABLE_CAR_RIDE'
            ? Math.PI * 0.68
            : Math.PI * 0.49
        }
        autoRotate={mode === 'PLAZA_ORBIT' && rotationSpeed === 0}
        autoRotateSpeed={0.18}
        onStart={() => {
          if (isWalkingRef.current) {
            isWalkingRef.current = false;
            onUserInteract();
          }
        }}
      />
    </>
  );
};
