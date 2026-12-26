import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  createMasonryStonePBR,
  createShopSignTexture,
  createSnowPBR,
  createTimberWoodPBR,
} from './pbrTextures';
import { CuteCharacterFigure } from './CuteCharacters';
import { STORY_WAYPOINTS, type StoryRouteId, type StoryStepId } from './storyRoutes';

/**
 * 1. 镇后坡雪地小红薯菜园（精雕原木栅栏 + 覆雪垄沟 + 6 簇紫红红薯叶 + 铁锹 + 竹篮 + 发光木牌）
 */
const SnowPotatoGarden = ({
  highlighted,
  onInteract,
}: {
  highlighted: boolean;
  onInteract: () => void;
}) => {
  const timberPBR = useMemo(() => createTimberWoodPBR(2, 2), []);
  const snowPBR = useMemo(() => createSnowPBR(3), []);
  const signTex = useMemo(
    () => createShopSignTexture('SWEET POTATO GARDEN', 'Frost-Sweetened · Tap to Dig', '#3a2216'),
    []
  );
  const beaconRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (beaconRef.current) {
      const t = state.clock.elapsedTime;
      beaconRef.current.visible = highlighted;
      beaconRef.current.scale.setScalar(1 + Math.sin(t * 3.2) * 0.1);
    }
  });

  const potatoMounds: [number, number][] = [
    [-1.4, -0.75],
    [0, -0.75],
    [1.4, -0.75],
    [-1.4, 0.75],
    [0, 0.75],
    [1.4, 0.75],
  ];

  return (
    <group
      position={STORY_WAYPOINTS.garden}
      onClick={(e) => {
        e.stopPropagation();
        onInteract();
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* 覆雪菜园缓坡圆台 */}
      <mesh position={[0, 0.12, 0]} receiveShadow>
        <boxGeometry args={[5.4, 0.24, 3.8]} />
        <meshStandardMaterial map={snowPBR.map} normalMap={snowPBR.normalMap} color="#dce8fc" roughness={0.88} />
      </mesh>
      {/* 两条深褐肥沃菜垄（顶覆霜雪） */}
      {[-0.75, 0.75].map((rz, ri) => (
        <group key={ri} position={[0, 0.28, rz]}>
          <mesh scale={[1, 0.45, 0.68]} receiveShadow>
            <boxGeometry args={[4.4, 0.48, 1.35]} />
            <meshStandardMaterial color="#4a3122" roughness={0.94} />
          </mesh>
          <mesh position={[0, 0.13, 0]} scale={[1, 0.28, 0.62]}>
            <boxGeometry args={[4.3, 0.28, 1.25]} />
            <meshStandardMaterial map={snowPBR.map} color="#e5f0ff" roughness={0.88} />
          </mesh>
        </group>
      ))}

      {/* 6 簇露头紫红小红薯 + 翠绿藤叶 */}
      {potatoMounds.map(([mx, mz], i) => (
        <group key={i} position={[mx, 0.42, mz]}>
          <mesh rotation={[0.25, i * 0.8, 0.35]}>
            <capsuleGeometry args={[0.13, 0.22, 6, 10]} />
            <meshStandardMaterial color="#8c3230" roughness={0.78} />
          </mesh>
          {[0, 1, 2].map((li) => {
            const a = (li / 3) * Math.PI * 2 + i;
            return (
              <mesh key={li} position={[Math.cos(a) * 0.14, 0.18, Math.sin(a) * 0.14]} rotation={[0.45, a, 0.3]}>
                <coneGeometry args={[0.12, 0.26, 5]} />
                <meshStandardMaterial color="#2a7a42" roughness={0.8} />
              </mesh>
            );
          })}
        </group>
      ))}

      {/* 原木低矮围栏（前后左右立柱与横栏 + 柱顶奶油雪帽） */}
      {[-2.5, -1.25, 0, 1.25, 2.5].map((fx, fi) => (
        <group key={`back-${fi}`} position={[fx, 0.52, -1.78]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.075, 0.09, 0.92, 7]} />
            <meshStandardMaterial map={timberPBR.map} color="#583620" roughness={0.86} />
          </mesh>
          <mesh position={[0, 0.5, 0]}>
            <sphereGeometry args={[0.095, 7, 6]} />
            <meshStandardMaterial color="#eaf3ff" roughness={0.85} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.65, -1.78]}>
        <boxGeometry args={[5.2, 0.1, 0.08]} />
        <meshStandardMaterial map={timberPBR.map} color="#6b4228" roughness={0.85} />
      </mesh>
      {[-2.5, 2.5].map((fx, si) => (
        <group key={`side-${si}`} position={[fx, 0.52, 0]}>
          <mesh position={[0, 0.12, 0]}>
            <boxGeometry args={[0.08, 0.1, 3.6]} />
            <meshStandardMaterial map={timberPBR.map} color="#6b4228" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0, 1.78]} castShadow>
            <cylinderGeometry args={[0.075, 0.09, 0.92, 7]} />
            <meshStandardMaterial map={timberPBR.map} color="#583620" roughness={0.86} />
          </mesh>
        </group>
      ))}

      {/* 精雕木柄银铁锹斜插雪垄 + 竹编红薯小篮 */}
      <group position={[1.95, 0.58, 1.15]} rotation={[0.18, 0.4, -0.26]}>
        <mesh position={[0, 0.32, 0]}>
          <cylinderGeometry args={[0.032, 0.035, 1.15, 7]} />
          <meshStandardMaterial color="#8a5a36" roughness={0.8} />
        </mesh>
        <mesh position={[0, -0.32, 0]}>
          <boxGeometry args={[0.26, 0.34, 0.04]} />
          <meshStandardMaterial color="#b4c0d0" metalness={0.78} roughness={0.3} />
        </mesh>
      </group>
      <group position={[-1.95, 0.4, 1.25]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.36, 0.28, 0.36, 12]} />
          <meshStandardMaterial color="#9e6d3b" roughness={0.86} />
        </mesh>
        <mesh position={[0, 0.2, 0]} rotation={[0.2, 0.5, 0.3]}>
          <capsuleGeometry args={[0.12, 0.18, 6, 8]} />
          <meshStandardMaterial color="#8c3230" roughness={0.78} />
        </mesh>
      </group>

      {/* 手绘暖光菜园木牌 */}
      <group position={[0, 1.38, -1.78]}>
        <mesh position={[0, -0.35, 0]}>
          <cylinderGeometry args={[0.06, 0.07, 0.9, 6]} />
          <meshStandardMaterial color="#4e2e1b" roughness={0.86} />
        </mesh>
        <mesh position={[0, 0.12, 0.05]}>
          <planeGeometry args={[2.1, 0.56]} />
          <meshStandardMaterial map={signTex} emissiveMap={signTex} emissive="#ffe2a8" emissiveIntensity={0.85} />
        </mesh>
      </group>

      {/* 剧情高亮光圈 */}
      <mesh ref={beaconRef} position={[0, 0.28, 0.2]} rotation={[-Math.PI / 2, 0, 0]} visible={highlighted}>
        <ringGeometry args={[2.6, 3.05, 36]} />
        <meshBasicMaterial color="#ffca58" transparent opacity={0.45} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  );
};

/**
 * 2. 教堂钟楼旁冬日红苹果树（粗木分叉干 + 7 团圆润奶油厚雪冠 + 16 颗清漆红苹果 + 金铃铛 + 小八专属小木凳！）
 */
const WinterAppleTree = ({
  highlighted,
  shakePulse,
  onInteract,
}: {
  highlighted: boolean;
  shakePulse: number;
  onInteract: () => void;
}) => {
  const timberPBR = useMemo(() => createTimberWoodPBR(2, 2), []);
  const snowPBR = useMemo(() => createSnowPBR(3), []);
  const crownRef = useRef<THREE.Group>(null);
  const fallingRefs = useRef<(THREE.Mesh | null)[]>([]);
  const lastPulseRef = useRef(0);
  const shakeEnergyRef = useRef(0);
  const fallState = useRef(
    Array.from({ length: 8 }, (_, i) => ({
      active: false,
      x: Math.cos((i / 8) * Math.PI * 2) * 1.4,
      y: 3.4,
      z: Math.sin((i / 8) * Math.PI * 2) * 1.4,
      vy: 0,
      life: 0,
    }))
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    if (shakePulse !== lastPulseRef.current) {
      lastPulseRef.current = shakePulse;
      shakeEnergyRef.current = 1.0;
      fallState.current.forEach((f, idx) => {
        const a = (idx / 8) * Math.PI * 2 + 0.3;
        f.active = true;
        f.x = Math.cos(a) * (1.1 + (idx % 3) * 0.42);
        f.y = 3.2 + (idx % 3) * 0.55;
        f.z = Math.sin(a) * (1.1 + (idx % 3) * 0.42);
        f.vy = 0.4;
        f.life = 2.6;
      });
    }

    if (crownRef.current) {
      if (shakeEnergyRef.current > 0.01) {
        shakeEnergyRef.current *= Math.pow(0.22, dt);
        crownRef.current.rotation.z = Math.sin(t * 22) * 0.11 * shakeEnergyRef.current;
      } else {
        crownRef.current.rotation.z = Math.sin(t * 1.2) * 0.014;
      }
    }

    fallState.current.forEach((f, idx) => {
      const m = fallingRefs.current[idx];
      if (!m) return;
      if (!f.active) {
        m.visible = false;
        return;
      }
      f.life -= dt;
      f.vy -= 9.2 * dt;
      f.y += f.vy * dt;
      if (f.y < 0.24) {
        f.y = 0.24;
        f.vy = Math.abs(f.vy) * 0.32;
      }
      if (f.life <= 0) {
        f.active = false;
        m.visible = false;
        return;
      }
      m.visible = true;
      m.position.set(f.x, f.y, f.z);
    });
  });

  const apples: [number, number, number][] = [
    [-1.4, 3.6, 1.1], [1.3, 3.5, 1.15], [0.1, 4.1, 1.55], [-0.8, 4.6, 1.05],
    [0.95, 4.5, 0.9], [-1.7, 4.1, -0.2], [1.65, 4.0, -0.25], [0, 5.2, 0.65],
    [-1.1, 3.7, -1.2], [1.1, 3.8, -1.15], [0.2, 4.4, -1.45], [-0.5, 3.4, 1.5],
  ];

  return (
    <group
      position={STORY_WAYPOINTS.appleTree}
      onClick={(e) => {
        e.stopPropagation();
        onInteract();
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* 粗壮原木树干与分叉枝干 */}
      <mesh position={[0, 1.55, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.32, 0.56, 3.1, 10]} />
        <meshStandardMaterial map={timberPBR.map} normalMap={timberPBR.normalMap} color="#5a3822" roughness={0.9} />
      </mesh>
      {[-0.6, 0.6].map((bx, bi) => (
        <mesh key={bi} position={[bx, 2.75, 0.1]} rotation={[0, 0, bx > 0 ? -0.52 : 0.52]} castShadow>
          <cylinderGeometry args={[0.14, 0.22, 1.45, 8]} />
          <meshStandardMaterial map={timberPBR.map} color="#583620" roughness={0.9} />
        </mesh>
      ))}

      {/* 树冠群（7 团圆润覆雪叶簇 + 12 颗清漆大红苹果 + 鎏金小铃铛） */}
      <group ref={crownRef}>
        {[
          [0, 4.1, 0, 1.75],
          [-1.25, 3.8, 0.65, 1.18],
          [1.25, 3.75, 0.6, 1.18],
          [-1.15, 3.9, -0.75, 1.15],
          [1.15, 3.85, -0.72, 1.15],
          [0, 5.15, 0, 1.15],
        ].map(([x, y, z, r], ci) => (
          <group key={ci} position={[x, y, z]}>
            <mesh castShadow>
              <dodecahedronGeometry args={[r, 1]} />
              <meshStandardMaterial color="#1d5b36" roughness={0.86} />
            </mesh>
            <mesh position={[0, r * 0.45, 0]} scale={[0.96, 0.48, 0.96]}>
              <sphereGeometry args={[r * 0.85, 10, 8]} />
              <meshStandardMaterial map={snowPBR.map} color="#eaf4ff" roughness={0.84} />
            </mesh>
          </group>
        ))}

        {/* 挂满树冠的清漆红彤彤大苹果 */}
        {apples.map((ap, ai) => (
          <group key={ai} position={ap}>
            <mesh>
              <sphereGeometry args={[0.17, 10, 10]} />
              <meshStandardMaterial
                color="#e61c2e"
                emissive="#7a0d16"
                emissiveIntensity={0.42}
                roughness={0.2}
                metalness={0.08}
              />
            </mesh>
            <mesh position={[0.05, 0.18, 0]} rotation={[0, 0, -0.4]}>
              <boxGeometry args={[0.1, 0.04, 0.06]} />
              <meshStandardMaterial color="#34a853" roughness={0.65} />
            </mesh>
          </group>
        ))}

        {/* 枝头悬垂鎏金小铃铛（乌萨奇最爱撞它！） */}
        <group position={[0.92, 2.72, 1.05]}>
          <mesh position={[0, 0.25, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 0.42, 6]} />
            <meshStandardMaterial color="#d42030" roughness={0.6} />
          </mesh>
          <mesh>
            <coneGeometry args={[0.2, 0.28, 12]} />
            <meshStandardMaterial
              color="#ffd666"
              emissive="#ffaa22"
              emissiveIntensity={1.35}
              metalness={0.86}
              roughness={0.2}
            />
          </mesh>
        </group>
      </group>

      {/* 小八专属原木小木凳（摆在苹果树下） */}
      <group position={[-0.95, 0.24, 1.35]} rotation={[0, 0.35, 0]}>
        <mesh position={[0, 0.24, 0]} castShadow>
          <boxGeometry args={[0.72, 0.1, 0.48]} />
          <meshStandardMaterial map={timberPBR.map} color="#9e6d42" roughness={0.78} />
        </mesh>
        {[-0.26, 0.26].map((lx) =>
          [-0.15, 0.15].map((lz) => (
            <mesh key={`${lx}-${lz}`} position={[lx, 0, lz]}>
              <cylinderGeometry args={[0.038, 0.045, 0.46, 6]} />
              <meshStandardMaterial color="#7a502c" roughness={0.84} />
            </mesh>
          ))
        )}
      </group>

      {/* 震落的 3D 红苹果雨粒子 */}
      {Array.from({ length: 8 }).map((_, idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            fallingRefs.current[idx] = el;
          }}
          visible={false}
        >
          <sphereGeometry args={[0.16, 10, 10]} />
          <meshStandardMaterial color="#e61c2e" emissive="#7a0d16" emissiveIntensity={0.4} roughness={0.2} />
        </mesh>
      ))}

      {highlighted && (
        <mesh position={[0, 0.12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.2, 2.65, 36]} />
          <meshBasicMaterial color="#ff728a" transparent opacity={0.48} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
};

/**
 * 3. 教堂彩窗星尘魔法施法光束台（雕花石台 + 旋转符文金环 + 斜射柔边魔法光束 + 悬浮发光平安果！）
 */
const MagicBlessingAltar = ({
  highlighted,
  onInteract,
}: {
  highlighted: boolean;
  onInteract: () => void;
}) => {
  const stonePBR = useMemo(() => createMasonryStonePBR(2, 2), []);
  const ringRef = useRef<THREE.Mesh>(null);
  const orbRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (ringRef.current) ringRef.current.rotation.z = t * 0.85;
    if (orbRef.current) {
      orbRef.current.position.y = 1.45 + Math.sin(t * 2.6) * 0.14;
      orbRef.current.rotation.y = t * 1.4;
    }
  });

  return (
    <group
      position={STORY_WAYPOINTS.magicAltar}
      onClick={(e) => {
        e.stopPropagation();
        onInteract();
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* 雕花圆石魔法基台 */}
      <mesh position={[0, 0.25, 0]} receiveShadow>
        <cylinderGeometry args={[1.45, 1.7, 0.5, 16]} />
        <meshStandardMaterial map={stonePBR.map} normalMap={stonePBR.normalMap} color="#9aa4b8" roughness={0.86} />
      </mesh>
      <mesh position={[0, 0.62, 0]}>
        <cylinderGeometry args={[0.92, 1.08, 0.26, 16]} />
        <meshStandardMaterial map={stonePBR.map} color="#c4cce0" roughness={0.8} />
      </mesh>

      {/* 旋转鎏金魔法符文光环 */}
      <mesh ref={ringRef} position={[0, 0.82, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.1, 1.38, 32]} />
        <meshBasicMaterial
          color={highlighted ? '#ffd86b' : '#96c8ff'}
          transparent
          opacity={highlighted ? 0.68 : 0.35}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* 教堂彩窗斜射下来的柔和暖金星尘体积光柱 */}
      <mesh position={[0, 3.6, 0]} rotation={[0.14, 0, -0.16]}>
        <cylinderGeometry args={[0.72, 1.55, 6.2, 20, 1, true]} />
        <meshBasicMaterial
          color={highlighted ? '#ffd27a' : '#a8c4ff'}
          transparent
          opacity={highlighted ? 0.16 : 0.08}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* 悬浮发光红丝带平安果 */}
      <group ref={orbRef} position={[0, 1.45, 0]}>
        <mesh>
          <sphereGeometry args={[0.24, 14, 14]} />
          <meshStandardMaterial
            color="#f02438"
            emissive="#ff4c60"
            emissiveIntensity={highlighted ? 1.5 : 0.85}
            roughness={0.22}
          />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.36, 0.025, 8, 24]} />
          <meshStandardMaterial color="#ffe484" emissive="#ffbf38" emissiveIntensity={2.6} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
};

/**
 * 4. 双线互通彩蛋：通关任意一条线后，主圣诞树前自动常驻上一条线的主角正抱着发光平安果看烟花，点击可拍全员大合影！
 */
const CrossRouteCameo = ({
  completedRoutes,
  onSnapGroupPhoto,
}: {
  completedRoutes: StoryRouteId[];
  onSnapGroupPhoto: () => void;
}) => {
  if (completedRoutes.length === 0) return null;
  const showLulu = completedRoutes.includes('lulu-lumei');
  const showChiikawa = completedRoutes.includes('chiikawa-trio');

  return (
    <group
      position={[-5.2, 0.08, 10.6]}
      rotation={[0, 0.42, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSnapGroupPhoto();
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* 圆木覆雪长墩 */}
      <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.05, 1.15, 0.48, 16]} />
        <meshStandardMaterial color="#6d4628" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.5, 0]}>
        <cylinderGeometry args={[1.0, 1.04, 0.08, 16]} />
        <meshStandardMaterial color="#e8f3ff" roughness={0.86} />
      </mesh>
      {/* 抱着发光平安果坐看烟花的彩蛋主角 */}
      {showLulu && (
        <group position={[-0.36, 0.48, 0.04]}>
          <CuteCharacterFigure characterId="lumei" action="lookUp" phase={0.7} scale={0.94} />
        </group>
      )}
      {showChiikawa && (
        <group position={[showLulu ? 0.42 : 0, 0.48, 0.04]}>
          <CuteCharacterFigure characterId="chiikawa" action="lookUp" phase={1.9} scale={0.94} />
        </group>
      )}
      {/* 怀中发光红丝带平安果 */}
      <mesh position={[0.04, 1.05, 0.52]}>
        <sphereGeometry args={[0.17, 12, 12]} />
        <meshStandardMaterial
          color="#f02438"
          emissive="#ff5e6c"
          emissiveIntensity={1.65}
          roughness={0.2}
        />
      </mesh>
      {/* 彩蛋提示光环 */}
      <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.35, 1.62, 28]} />
        <meshBasicMaterial color="#ffd875" transparent opacity={0.42} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  );
};

export interface StoryLandmarksProps {
  activeStep: StoryStepId | null;
  appleShakePulse: number;
  completedRoutes: StoryRouteId[];
  onInteractStep: (step: StoryStepId) => void;
  onSnapGroupPhoto: () => void;
}

export const StoryLandmarks = ({
  activeStep,
  appleShakePulse,
  completedRoutes,
  onInteractStep,
  onSnapGroupPhoto,
}: StoryLandmarksProps) => (
  <group>
    <SnowPotatoGarden
      highlighted={activeStep === 'dig'}
      onInteract={() => onInteractStep('dig')}
    />
    <WinterAppleTree
      highlighted={activeStep === 'pick'}
      shakePulse={appleShakePulse}
      onInteract={() => onInteractStep('pick')}
    />
    <MagicBlessingAltar
      highlighted={activeStep === 'enchant'}
      onInteract={() => onInteractStep('enchant')}
    />
    <CrossRouteCameo
      completedRoutes={completedRoutes}
      onSnapGroupPhoto={onSnapGroupPhoto}
    />
  </group>
);
