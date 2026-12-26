import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createMasonryStonePBR, createShopSignTexture, createSnowPBR, createTimberWoodPBR } from './pbrTextures';
import { CuteCharacterFigure, type CharacterId } from './CuteCharacters';
import { cableCarLiveState } from './interactionState';

// 索道 5 个关键节点（山下湖畔站 -> 3 座跨湖/攀坡钢构桁架支架塔 -> 山顶城堡终点站）
const CABLE_NODES: [number, number, number][] = [
  [-11.5, 4.6, -28.8], // 0: 山下湖畔站滑轮高度
  [-11.5, 13.8, -54.0], // 1: 冰湖前桁架支架塔
  [-11.5, 20.6, -84.0], // 2: 冰湖中段高支架塔（清爽穿行于水晶宫与摩天轮之间！）
  [-11.5, 24.4, -104.0], // 3: 城堡雪山山坡支架塔
  [-11.5, 21.6, -117.5], // 4: 山顶城堡终点站（直通城堡正门露台！）
];

const CABLE_HALF_SPAN = 1.55; // 上行线 x=-13.05 / 下行线 x=-9.95

/**
 * 分段悬链线（Catenary）轨迹求值函数：给定全局进度 t ∈ [0, 1] 与横向偏移 laneOffset，
 * 返回钢缆上精确 3D 坐标（含每跨真实重力垂弧，借鉴 Three.js Catenary 算法！）
 */
export function sampleCableCatenary(t: number, laneOffset: number, out = new THREE.Vector3()): THREE.Vector3 {
  const clamped = THREE.MathUtils.clamp(t, 0, 1);
  const segCount = CABLE_NODES.length - 1;
  const scaled = clamped * segCount;
  const idx = Math.min(segCount - 1, Math.floor(scaled));
  const u = scaled - idx;

  const p0 = CABLE_NODES[idx];
  const p1 = CABLE_NODES[idx + 1];
  const sag = idx === 3 ? 0.55 : 1.48; // 跨度越长垂弧越明显
  const ySag = Math.sin(u * Math.PI) * sag;

  out.set(
    THREE.MathUtils.lerp(p0[0], p1[0], u) + laneOffset,
    THREE.MathUtils.lerp(p0[1], p1[1], u) - ySag,
    THREE.MathUtils.lerp(p0[2], p1[2], u)
  );
  return out;
}

/**
 * 阿尔卑斯钢构桁架支架塔（含混凝土塔基、双斜腿钢柱、顶横臂、滑轮组、暖光塔灯与红色警示灯）
 */
const SteelTrussPylon = ({
  x,
  topY,
  z,
  baseY = 0,
}: {
  x: number;
  topY: number;
  z: number;
  baseY?: number;
}) => {
  const h = Math.max(4, topY - baseY);
  return (
    <group position={[x, baseY, z]}>
      {/* 覆雪混凝土基座 */}
      <mesh position={[0, 0.55, 0]} castShadow>
        <boxGeometry args={[2.6, 1.1, 2.2]} />
        <meshStandardMaterial color="#6a7384" roughness={0.9} />
      </mesh>
      {/* 主圆锥钢构塔身 + 交叉斜撑 */}
      <mesh position={[0, h * 0.5, 0]} castShadow>
        <cylinderGeometry args={[0.38, 0.72, h, 8]} />
        <meshStandardMaterial color="#2a3446" metalness={0.78} roughness={0.38} />
      </mesh>
      {/* 顶部双侧承缆钢横臂（支撑上行与下行双钢缆） */}
      <mesh position={[0, h, 0]}>
        <boxGeometry args={[CABLE_HALF_SPAN * 2 + 1.3, 0.42, 0.55]} />
        <meshStandardMaterial color="#232c3d" metalness={0.82} roughness={0.35} />
      </mesh>
      {[-CABLE_HALF_SPAN, CABLE_HALF_SPAN].map((sx, side) => (
        <group key={side} position={[sx, h - 0.1, 0]}>
          {/* 4 联橡胶滚轮托索滑轮组 */}
          {[-0.65, -0.22, 0.22, 0.65].map((wz, wi) => (
            <mesh key={wi} position={[0, 0.12, wz]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.24, 0.24, 0.12, 12]} />
              <meshStandardMaterial color="#e6be5c" metalness={0.82} roughness={0.28} />
            </mesh>
          ))}
        </group>
      ))}
      {/* 塔顶暖光灯与红色高空航空警示灯 */}
      <mesh position={[0, h + 0.65, 0]}>
        <sphereGeometry args={[0.18, 8, 8]} />
        <meshStandardMaterial color="#ff5864" emissive="#ff2436" emissiveIntensity={3.2} toneMapped={false} />
      </mesh>
      {[-1.55, 1.55].map((lx, i) => (
        <mesh key={i} position={[lx, h - 0.35, 0.3]}>
          <sphereGeometry args={[0.14, 6, 6]} />
          <meshStandardMaterial color="#fff3cc" emissive="#ffbc42" emissiveIntensity={2.6} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
};

/**
 * 复古红金透明玻璃阿尔卑斯观景缆车吊厢（4 轮抱索器 + 悬臂吊杆 + 通透全景玻璃窗 + 实木对坐长椅 + 暖光吊灯）
 * 乘坐时玩家操控的真实 3D 角色与同伴直接坐在透明缆车内飞越冰湖攀向童话城堡！
 */
const AlpineGondolaCabin = ({
  isPlayerCabin,
  ridingCharacter,
}: {
  isPlayerCabin: boolean;
  ridingCharacter: CharacterId;
}) => {
  const companionChar: CharacterId = ridingCharacter === 'lulu' ? 'lumei' : 'lulu';

  return (
    <group>
      {/* 1. 抱索器与弯曲钢吊臂 */}
      <mesh position={[0, 0.05, 0]}>
        <boxGeometry args={[0.32, 0.26, 0.95]} />
        <meshStandardMaterial color="#232b38" metalness={0.85} roughness={0.32} />
      </mesh>
      <mesh position={[0, -0.78, 0]}>
        <cylinderGeometry args={[0.075, 0.09, 1.55, 8]} />
        <meshStandardMaterial color="#2b3342" metalness={0.82} roughness={0.35} />
      </mesh>

      {/* 2. 复古红金车厢顶盖 + 积雪条 + 舱内暖光吊灯 */}
      <mesh position={[0, -1.62, 0]}>
        <boxGeometry args={[1.95, 0.22, 2.55]} />
        <meshStandardMaterial color="#b41c2c" roughness={0.42} metalness={0.22} />
      </mesh>
      <mesh position={[0, -1.48, 0]}>
        <boxGeometry args={[1.78, 0.1, 2.38]} />
        <meshStandardMaterial color="#e6f0ff" roughness={0.86} />
      </mesh>
      <mesh position={[0, -1.82, 0]}>
        <sphereGeometry args={[0.12, 8, 8]} />
        <meshStandardMaterial color="#fff6d4" emissive="#ffc048" emissiveIntensity={3.0} toneMapped={false} />
      </mesh>

      {/* 3. 四角红金钢柱 + 全幅高透全景玻璃窗 */}
      {[-0.9, 0.9].map((cx) =>
        [-1.18, 1.18].map((cz) => (
          <mesh key={`${cx}-${cz}`} position={[cx, -2.52, cz]}>
            <boxGeometry args={[0.1, 1.65, 0.1]} />
            <meshStandardMaterial color="#b41c2c" roughness={0.45} />
          </mesh>
        ))
      )}
      <mesh position={[0, -2.42, 0]}>
        <boxGeometry args={[1.88, 1.38, 2.42]} />
        <meshStandardMaterial
          color="#e2f4ff"
          transparent
          opacity={isPlayerCabin ? 0.11 : 0.2}
          roughness={0.08}
          metalness={0.1}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* 4. 车厢下半红金复古围裙 + 实木地板 + 对向实木条长椅 */}
      <mesh position={[0, -3.28, 0]}>
        <boxGeometry args={[1.96, 0.56, 2.54]} />
        <meshStandardMaterial color="#a81a28" roughness={0.44} metalness={0.22} />
      </mesh>
      {/* 金色腰线 */}
      <mesh position={[0, -3.02, 0]}>
        <boxGeometry args={[2.0, 0.08, 2.58]} />
        <meshStandardMaterial color="#f2c85e" metalness={0.86} roughness={0.22} />
      </mesh>
      <mesh position={[0, -3.05, 0]}>
        <boxGeometry args={[1.82, 0.08, 2.38]} />
        <meshStandardMaterial color="#7a5032" roughness={0.78} />
      </mesh>
      {/* 前后对向红丝绒实木长椅 */}
      {[-0.78, 0.78].map((bz, bi) => (
        <group key={bi} position={[0, -2.86, bz]}>
          <mesh>
            <boxGeometry args={[1.56, 0.14, 0.48]} />
            <meshStandardMaterial color="#8f1826" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.28, bi === 0 ? -0.22 : 0.22]}>
            <boxGeometry args={[1.56, 0.42, 0.08]} />
            <meshStandardMaterial color="#781420" roughness={0.85} />
          </mesh>
        </group>
      ))}

      {/* 5. 玩家乘坐 0 号贵宾缆车：当前操控主角与小伙伴真实坐在车厢里一起飞向童话城堡！ */}
      {isPlayerCabin && (
        <group>
          <group position={[-0.36, -2.78, 0.72]} rotation={[0, Math.PI - 0.18, 0]}>
            <CuteCharacterFigure characterId={ridingCharacter} scale={0.74} action="idle" phase={0.5} />
          </group>
          <group position={[0.36, -2.78, 0.72]} rotation={[0, Math.PI + 0.18, 0]}>
            <CuteCharacterFigure characterId={companionChar} scale={0.72} action="idle" phase={1.9} />
          </group>
          <pointLight position={[0, -2.1, 0]} color="#ffd58c" intensity={14} distance={7} decay={1.6} />
        </group>
      )}
    </group>
  );
};

/**
 * 阿尔卑斯星空高空缆车直通城堡系统（山下湖畔站 + 旋转大驱动轮 + 3 座跨湖支架塔 + 双线悬链线钢缆 + 4 节透明观景缆车 + 山顶城堡站）
 */
export const AlpineCableCar = ({
  isRiding = false,
  ridingCharacter = 'lulu',
  onBoardClick,
  onArriveSummit,
}: {
  isRiding?: boolean;
  ridingCharacter?: CharacterId;
  onBoardClick?: () => void;
  onArriveSummit?: () => void;
}) => {
  const timberPBR = useMemo(() => createTimberWoodPBR(2, 2), []);
  const stonePBR = useMemo(() => createMasonryStonePBR(3, 3), []);
  const snowPBR = useMemo(() => createSnowPBR(4), []);
  const valleySignTex = useMemo(
    () => createShopSignTexture('ALPINE CASTLE EXPRESS', 'Ride Cable Car to Fairy-Tale Castle', '#2c1836'),
    []
  );
  const summitSignTex = useMemo(
    () => createShopSignTexture('CASTLE SUMMIT STATION', 'Step Into the Great Hall!', '#1c2b48'),
    []
  );

  const lowerWheelRef = useRef<THREE.Mesh>(null);
  const upperWheelRef = useRef<THREE.Mesh>(null);
  const cabinRefs = useRef<(THREE.Group | null)[]>([]);
  const arrivalNotifiedRef = useRef(false);
  const tmpVec = useRef(new THREE.Vector3());

  // 生成左右双线（上行 x=-13.05 & 下行 x=-9.95）平滑悬链线钢缆几何体
  const { upCableGeo, downCableGeo } = useMemo(() => {
    const buildCable = (laneOffset: number) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 96; i++) {
        pts.push(sampleCableCatenary(i / 96, laneOffset, new THREE.Vector3()));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      return new THREE.TubeGeometry(curve, 96, 0.065, 6, false);
    };
    return {
      upCableGeo: buildCable(-CABLE_HALF_SPAN),
      downCableGeo: buildCable(CABLE_HALF_SPAN),
    };
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const tClock = state.clock.elapsedTime;

    if (lowerWheelRef.current) lowerWheelRef.current.rotation.y = tClock * 1.1;
    if (upperWheelRef.current) upperWheelRef.current.rotation.y = tClock * 1.1;

    // 0 号玩家专属贵宾缆车：乘坐模式下沿上行线丝滑爬升至山顶城堡站（t: 0 -> 1）
    if (isRiding) {
      const speed = cableCarLiveState.speedBoost ? 0.14 : 0.048;
      cableCarLiveState.progress = THREE.MathUtils.clamp(
        cableCarLiveState.progress + cableCarLiveState.direction * speed * dt,
        0,
        1
      );
      if (cableCarLiveState.progress >= 0.995 && cableCarLiveState.direction === 1 && !arrivalNotifiedRef.current) {
        arrivalNotifiedRef.current = true;
        cableCarLiveState.speedBoost = false;
        onArriveSummit?.();
      }
      if (cableCarLiveState.progress < 0.9) {
        arrivalNotifiedRef.current = false;
      }
    } else {
      arrivalNotifiedRef.current = false;
      cableCarLiveState.progress = (tClock * 0.036) % 1;
    }

    // 更新 4 节透明观景缆车位置与柔和微风摆动
    const cabinSpecs = [
      { t: cableCarLiveState.progress, lane: -CABLE_HALF_SPAN }, // 0 号贵宾车厢（上行直通城堡）
      { t: (tClock * 0.036 + 0.5) % 1, lane: -CABLE_HALF_SPAN }, // 1 号上行车厢
      { t: 1 - ((tClock * 0.036 + 0.25) % 1), lane: CABLE_HALF_SPAN }, // 2 号下行车厢
      { t: 1 - ((tClock * 0.036 + 0.75) % 1), lane: CABLE_HALF_SPAN }, // 3 号下行车厢
    ];

    cabinSpecs.forEach((c, idx) => {
      const grp = cabinRefs.current[idx];
      if (!grp) return;
      sampleCableCatenary(c.t, c.lane, tmpVec.current);
      grp.position.copy(tmpVec.current);
      grp.rotation.z = Math.sin(tClock * 1.15 + idx * 1.4) * 0.024;
      grp.rotation.x = Math.cos(tClock * 0.9 + idx) * 0.016;

      if (idx === 0) {
        cableCarLiveState.cabinWorldPos.set(tmpVec.current.x, tmpVec.current.y - 2.35, tmpVec.current.z);
        cableCarLiveState.altitudeMeters = Math.max(1.5, tmpVec.current.y - 2.35);
      }
    });
  });

  return (
    <group>
      {/* 1. 双线悬链线钢缆（连接山下湖畔站与山顶城堡站） */}
      <mesh geometry={upCableGeo}>
        <meshStandardMaterial color="#2a3240" metalness={0.86} roughness={0.3} />
      </mesh>
      <mesh geometry={downCableGeo}>
        <meshStandardMaterial color="#2a3240" metalness={0.86} roughness={0.3} />
      </mesh>

      {/* 2. 山下湖畔始发站（[-11.5, 0, -28.8]，位于北滨湖观景大道旁，点击或走近按 E 立刻坐缆车上城堡！） */}
      <group
        position={[-11.5, 0, -28.8]}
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
        {/* 木石登厢站台 + 覆雪屋顶 + 旋转黄铜大驱动飞轮 */}
        <mesh position={[0, 0.36, 0]} receiveShadow>
          <boxGeometry args={[6.8, 0.72, 6.2]} />
          <meshStandardMaterial map={stonePBR.map} color="#8c94a6" roughness={0.9} />
        </mesh>
        {[-3.0, 3.0].map((px) =>
          [-2.6, 2.6].map((pz) => (
            <mesh key={`${px}-${pz}`} position={[px, 2.8, pz]} castShadow>
              <cylinderGeometry args={[0.16, 0.2, 4.9, 8]} />
              <meshStandardMaterial map={timberPBR.map} color="#58341c" roughness={0.82} />
            </mesh>
          ))
        )}
        {/* 站房斜顶 + 厚雪 */}
        <mesh position={[0, 5.55, 0]} castShadow>
          <boxGeometry args={[7.4, 0.42, 6.8]} />
          <meshStandardMaterial color="#4e2226" roughness={0.8} />
        </mesh>
        <mesh position={[0, 5.84, 0]}>
          <boxGeometry args={[7.5, 0.2, 6.9]} />
          <meshStandardMaterial map={snowPBR.map} color="#e8f2ff" roughness={0.86} />
        </mesh>
        {/* 旋转水平黄铜大驱动轮（精准衔接双线钢缆！） */}
        <mesh ref={lowerWheelRef} position={[0, 4.6, 0]}>
          <torusGeometry args={[CABLE_HALF_SPAN, 0.16, 8, 28]} />
          <meshStandardMaterial color="#ecc25c" metalness={0.86} roughness={0.22} />
        </mesh>
        {/* 正面发光阿尔卑斯城堡缆车招牌 */}
        <mesh position={[0, 4.65, 3.45]}>
          <planeGeometry args={[5.4, 1.05]} />
          <meshStandardMaterial
            map={valleySignTex}
            emissiveMap={valleySignTex}
            emissive="#ffe29c"
            emissiveIntensity={1.1}
            toneMapped={false}
          />
        </mesh>
        {/* 站台暖灯 */}
        {[-2.8, 0, 2.8].map((lx, i) => (
          <mesh key={i} position={[lx, 5.18, 3.42]}>
            <sphereGeometry args={[0.14, 8, 8]} />
            <meshStandardMaterial color="#fff5d0" emissive="#ffbe44" emissiveIntensity={3.0} toneMapped={false} />
          </mesh>
        ))}
      </group>

      {/* 3. 3 座高耸跨湖 & 攀坡钢构桁架支架塔 */}
      <SteelTrussPylon x={-11.5} topY={13.8} z={-54.0} baseY={0} />
      <SteelTrussPylon x={-11.5} topY={20.6} z={-84.0} baseY={0} />
      <SteelTrussPylon x={-11.5} topY={24.4} z={-104.0} baseY={6.2} />

      {/* 4. 山顶城堡终点站（[-11.5, 16.5, -117.5]，石桥直通城堡正门！） */}
      <group position={[-11.5, 16.5, -117.5]}>
        <mesh position={[0, 0.4, 0]} receiveShadow>
          <boxGeometry args={[7.0, 0.8, 6.4]} />
          <meshStandardMaterial map={stonePBR.map} color="#9ea8ba" roughness={0.9} />
        </mesh>
        {/* 连接山顶缆车站与城堡正门露台的暖灯石栈道 */}
        <mesh position={[6.2, 0.25, -4.5]} rotation={[0, -0.45, 0]}>
          <boxGeometry args={[12.5, 0.5, 3.6]} />
          <meshStandardMaterial map={stonePBR.map} color="#9ea8ba" roughness={0.9} />
        </mesh>
        {[-3.1, 3.1].map((px) =>
          [-2.6, 2.6].map((pz) => (
            <mesh key={`${px}-${pz}`} position={[px, 3.1, pz]}>
              <cylinderGeometry args={[0.18, 0.22, 5.4, 8]} />
              <meshStandardMaterial color="#3c2618" roughness={0.82} />
            </mesh>
          ))
        )}
        <mesh position={[0, 5.9, 0]}>
          <boxGeometry args={[7.6, 0.45, 7.0]} />
          <meshStandardMaterial color="#1f3664" roughness={0.78} />
        </mesh>
        <mesh position={[0, 6.2, 0]}>
          <boxGeometry args={[7.7, 0.22, 7.1]} />
          <meshStandardMaterial color="#e8f2ff" roughness={0.86} />
        </mesh>
        <mesh ref={upperWheelRef} position={[0, 5.1, 0]}>
          <torusGeometry args={[CABLE_HALF_SPAN, 0.16, 8, 28]} />
          <meshStandardMaterial color="#ecc25c" metalness={0.86} roughness={0.22} />
        </mesh>
        <mesh position={[0, 5.0, 3.55]}>
          <planeGeometry args={[5.4, 1.05]} />
          <meshStandardMaterial
            map={summitSignTex}
            emissiveMap={summitSignTex}
            emissive="#ffe29c"
            emissiveIntensity={1.05}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* 5. 4 节持续往返的复古红金透明玻璃阿尔卑斯缆车 */}
      {[0, 1, 2, 3].map((idx) => (
        <group
          key={idx}
          ref={(el) => {
            cabinRefs.current[idx] = el;
          }}
        >
          <AlpineGondolaCabin
            isPlayerCabin={isRiding && idx === 0}
            ridingCharacter={ridingCharacter}
          />
        </group>
      ))}
    </group>
  );
};
