import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  createWetCobblestonePBR,
  createSnowPBR,
  createPlasterWallPBR,
  createTimberWoodPBR,
  createMasonryStonePBR,
  createCozyShopWindowTexture,
  createSweetShopWindowTexture,
  type PBRTextureSet,
} from './pbrTextures';
import { CuteCharacterFigure, type CharacterId } from './CuteCharacters';
import {
  removeCharacterCollider,
  separateNpcFromCharacters,
  upsertCharacterCollider,
  TOWN_HOUSES,
  TOWN_SNOWMEN,
  TOWN_STREETLAMPS,
  type TownHouseSpec,
} from './collisionWorld';
import { registerInteractableNpc, unregisterInteractableNpc } from './interactionState';

type RoofArchetype = 'alpine-chalet' | 'french-mansard' | 'turret-spire' | 'tudor-jetty' | 'dutch-stepped';
const ROOF_ARCHETYPES: RoofArchetype[] = [
  'alpine-chalet',
  'french-mansard',
  'turret-spire',
  'tudor-jetty',
  'dutch-stepped',
];

/**
 * 5 种截然不同的欧洲童话圣诞小镇建筑原型（彻底告别千篇一律的三角屋顶！）
 * 0: 阿尔卑斯深挑檐木屋（二楼雕花阳台 + 裸露木椽）
 * 1: 法式曼萨德折坡屋（两段式折坡屋顶 + 暖光老虎窗）
 * 2: 童话角楼尖塔屋（屋侧圆柱角楼 + 巫师尖帽塔顶 + 圆花窗）
 * 3: 都铎悬挑半木构屋（二楼外挑木托架 + 交叉木骨 + 凸出六角飘窗）
 * 4: 北欧阶梯山墙屋（标志性阶梯砖石山墙 + 阁楼吊梁 + 大蝴蝶结）
 * 全部配备：屋檐冰棱、百叶窗、松枝窗台花箱、木柴堆 / 复古红邮筒等微装饰！
 */
const FestiveTownHouse = ({
  spec,
  index,
  windowTex,
  plasterPBR,
  stonePBR,
  timberPBR,
  snowPBR,
}: {
  spec: TownHouseSpec;
  index: number;
  windowTex: THREE.Texture;
  plasterPBR: PBRTextureSet;
  stonePBR: PBRTextureSet;
  timberPBR: PBRTextureSet;
  snowPBR: PBRTextureSet;
}) => {
  const { w, h, d, wallColor, roofColor, ribbonColor } = spec;
  const archetype = ROOF_ARCHETYPES[index % ROOF_ARCHETYPES.length];
  const roofH = h * 0.58;

  // 按建筑原型定制不同几何屋顶轮廓
  const { roofGeo, snowRoofGeo } = useMemo(() => {
    const s = new THREE.Shape();
    if (archetype === 'french-mansard') {
      // 法式两段折坡曼萨德屋顶
      s.moveTo(-w * 0.58, 0);
      s.lineTo(-w * 0.42, roofH * 0.64);
      s.lineTo(0, roofH * 0.94);
      s.lineTo(w * 0.42, roofH * 0.64);
      s.lineTo(w * 0.58, 0);
      s.closePath();
    } else if (archetype === 'alpine-chalet') {
      // 阿尔卑斯宽大低缓深挑檐屋顶
      s.moveTo(-w * 0.66, -0.35);
      s.lineTo(w * 0.66, -0.35);
      s.lineTo(0, roofH * 0.85);
      s.closePath();
    } else {
      // 经典高耸陡坡欧式屋顶
      s.moveTo(-w * 0.56, 0);
      s.lineTo(w * 0.56, 0);
      s.lineTo(0, roofH * 1.05);
      s.closePath();
    }
    const depthExt = archetype === 'alpine-chalet' ? d + 1.55 : d + 0.9;
    const g = new THREE.ExtrudeGeometry(s, { depth: depthExt, bevelEnabled: false });
    g.translate(0, 0, -depthExt * 0.5);

    const sg = g.clone();
    sg.scale(1.02, 0.96, 1.01);
    return { roofGeo: g, snowRoofGeo: sg };
  }, [archetype, w, d, roofH]);

  const upperOverhang = archetype === 'tudor-jetty' ? 0.46 : 0;
  const elevY = spec.elevY ?? 0;

  return (
    <group position={[spec.pos[0], spec.pos[1] + elevY, spec.pos[2]]} rotation={[0, spec.rotY, 0]}>
      {/* 0. 错层坡地石砌高台护脚（让每栋屋檐自然高低起伏，形成欧洲山城层次感） */}
      {elevY > 0.05 && (
        <group position={[0, -elevY * 0.5, 0]}>
          <mesh receiveShadow>
            <boxGeometry args={[w + 1.35, elevY + 0.12, d + 1.35]} />
            <meshStandardMaterial
              map={stonePBR.map}
              normalMap={stonePBR.normalMap}
              color="#687082"
              roughness={0.94}
            />
          </mesh>
          <mesh position={[0, elevY * 0.5 + 0.04, 0]}>
            <boxGeometry args={[w + 1.5, 0.1, d + 1.5]} />
            <meshStandardMaterial map={snowPBR.map} color="#e2eefc" roughness={0.86} />
          </mesh>
        </group>
      )}
      {/* 1. 真实粗石砌筑 PBR 地基 */}
      <mesh position={[0, 0.36, 0]} receiveShadow>
        <boxGeometry args={[w + 0.42, 0.72, d + 0.42]} />
        <meshStandardMaterial
          map={stonePBR.map}
          normalMap={stonePBR.normalMap}
          roughnessMap={stonePBR.roughnessMap}
          color="#727784"
          roughness={0.92}
        />
      </mesh>

      {/* 2. 主体一楼 / 二楼灰泥 PBR 墙体（都铎原型带二楼外挑悬挑层 + 原木托架！） */}
      {archetype === 'tudor-jetty' ? (
        <>
          <mesh position={[0, 0.72 + h * 0.24, 0]} castShadow receiveShadow>
            <boxGeometry args={[w - 0.3, h * 0.48, d - 0.25]} />
            <meshStandardMaterial
              map={stonePBR.map}
              normalMap={stonePBR.normalMap}
              color="#c8bfb4"
              roughness={0.9}
            />
          </mesh>
          <mesh position={[0, 0.72 + h * 0.74, upperOverhang * 0.5]} castShadow receiveShadow>
            <boxGeometry args={[w + 0.35, h * 0.52, d + upperOverhang]} />
            <meshStandardMaterial
              map={plasterPBR.map}
              normalMap={plasterPBR.normalMap}
              roughnessMap={plasterPBR.roughnessMap}
              color={wallColor}
              roughness={0.86}
            />
          </mesh>
          {/* 外挑支撑木托架 + 二楼斜木骨 X 交叉 */}
          {[-w * 0.38, 0, w * 0.38].map((cx, ci) => (
            <mesh key={ci} position={[cx, 0.72 + h * 0.45, d * 0.5 + 0.14]} rotation={[0.55, 0, 0]}>
              <boxGeometry args={[0.2, 0.55, 0.22]} />
              <meshStandardMaterial map={timberPBR.map} color="#482c1b" roughness={0.84} />
            </mesh>
          ))}
          <mesh position={[-w * 0.24, 0.72 + h * 0.74, d * 0.5 + upperOverhang + 0.04]} rotation={[0, 0, 0.62]}>
            <boxGeometry args={[0.14, h * 0.48, 0.08]} />
            <meshStandardMaterial map={timberPBR.map} color="#482c1b" roughness={0.84} />
          </mesh>
          <mesh position={[w * 0.24, 0.72 + h * 0.74, d * 0.5 + upperOverhang + 0.04]} rotation={[0, 0, -0.62]}>
            <boxGeometry args={[0.14, h * 0.48, 0.08]} />
            <meshStandardMaterial map={timberPBR.map} color="#482c1b" roughness={0.84} />
          </mesh>
        </>
      ) : (
        <mesh position={[0, 0.72 + h * 0.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial
            map={plasterPBR.map}
            normalMap={plasterPBR.normalMap}
            roughnessMap={plasterPBR.roughnessMap}
            color={wallColor}
            roughness={0.86}
          />
        </mesh>
      )}

      {/* 深色原木 PBR 外框架立柱与横梁 */}
      {[-w * 0.48, 0, w * 0.48].map((bx, i) => (
        <mesh key={i} position={[bx, 0.72 + h * 0.5, d * 0.5 + upperOverhang + 0.05]}>
          <boxGeometry args={[0.2, h, 0.14]} />
          <meshStandardMaterial map={timberPBR.map} normalMap={timberPBR.normalMap} color="#482c1b" roughness={0.84} />
        </mesh>
      ))}
      <mesh position={[0, 0.72 + h * 0.5, d * 0.5 + upperOverhang + 0.06]}>
        <boxGeometry args={[w + 0.28, 0.22, 0.18]} />
        <meshStandardMaterial map={timberPBR.map} normalMap={timberPBR.normalMap} color="#482c1b" roughness={0.84} />
      </mesh>

      {/* 3. 差异化屋顶 + 真实雪地法线厚白雪盖顶 */}
      <mesh geometry={roofGeo} position={[0, 0.72 + h, 0]} castShadow>
        <meshStandardMaterial map={stonePBR.map} normalMap={stonePBR.normalMap} color={roofColor} roughness={0.8} />
      </mesh>
      <mesh geometry={snowRoofGeo} position={[0, 0.72 + h + 0.24, 0]}>
        <meshStandardMaterial
          map={snowPBR.map}
          normalMap={snowPBR.normalMap}
          color="#e8f2ff"
          roughness={0.82}
        />
      </mesh>

      {/* 原型 A：阿尔卑斯木屋二楼雕花木阳台 + 屋檐木椽 */}
      {archetype === 'alpine-chalet' && (
        <group position={[0, 0.72 + h * 0.52, d * 0.5 + 0.52]}>
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[w * 0.84, 0.16, 1.05]} />
            <meshStandardMaterial color="#58341c" roughness={0.84} />
          </mesh>
          <mesh position={[0, 0.52, 0.46]}>
            <boxGeometry args={[w * 0.84, 0.12, 0.1]} />
            <meshStandardMaterial color="#58341c" roughness={0.84} />
          </mesh>
          <mesh position={[0, 0.62, 0.46]}>
            <boxGeometry args={[w * 0.82, 0.08, 0.14]} />
            <meshStandardMaterial color="#e8f2ff" roughness={0.86} />
          </mesh>
          {[-2.4, -1.6, -0.8, 0, 0.8, 1.6, 2.4].map((px, pi) => (
            <mesh key={pi} position={[px, 0.28, 0.46]}>
              <boxGeometry args={[0.1, 0.5, 0.08]} />
              <meshStandardMaterial color="#6e4326" roughness={0.84} />
            </mesh>
          ))}
        </group>
      )}

      {/* 原型 B：法式曼萨德屋顶双凸出暖光老虎窗（Dormer Windows） */}
      {archetype === 'french-mansard' &&
        [-w * 0.22, w * 0.22].map((dx, di) => (
          <group key={di} position={[dx, 0.72 + h + roofH * 0.34, d * 0.36]}>
            <mesh>
              <boxGeometry args={[1.25, 1.35, 1.1]} />
              <meshStandardMaterial color={wallColor} roughness={0.86} />
            </mesh>
            <mesh position={[0, 0.92, 0]} rotation={[0, Math.PI / 4, 0]}>
              <coneGeometry args={[0.98, 0.75, 4]} />
              <meshStandardMaterial color={roofColor} roughness={0.8} />
            </mesh>
            <mesh position={[0, 0.02, 0.57]}>
              <planeGeometry args={[0.84, 0.96]} />
              <meshStandardMaterial
                map={windowTex}
                emissiveMap={windowTex}
                emissive="#ffc254"
                emissiveIntensity={1.65}
                toneMapped={false}
              />
            </mesh>
          </group>
        ))}

      {/* 原型 C：童话圆柱石砌角楼 + 巫师尖顶塔帽 + 发光圆花窗 */}
      {archetype === 'turret-spire' && (
        <group position={[w * 0.46, 0.36, d * 0.38]}>
          <mesh position={[0, h * 0.62, 0]} castShadow>
            <cylinderGeometry args={[1.38, 1.48, h * 1.18, 14]} />
            <meshStandardMaterial color="#cfc8be" roughness={0.88} />
          </mesh>
          <mesh position={[0, h * 1.2 + 2.0, 0]} castShadow>
            <coneGeometry args={[1.66, 4.1, 14]} />
            <meshStandardMaterial color={roofColor} roughness={0.78} />
          </mesh>
          <mesh position={[0, h * 1.2 + 2.65, 0]}>
            <coneGeometry args={[1.05, 2.4, 14]} />
            <meshStandardMaterial color="#e6f0ff" roughness={0.86} />
          </mesh>
          <mesh position={[0, h * 1.2 + 4.15, 0]}>
            <octahedronGeometry args={[0.24, 0]} />
            <meshStandardMaterial color="#ffe488" emissive="#ffba38" emissiveIntensity={2.6} toneMapped={false} />
          </mesh>
          <mesh position={[0, h * 0.96, 1.41]}>
            <circleGeometry args={[0.42, 14]} />
            <meshStandardMaterial color="#fff3cc" emissive="#ffbe4a" emissiveIntensity={2.1} toneMapped={false} />
          </mesh>
        </group>
      )}

      {/* 原型 E：北欧荷兰阶梯状山墙正面 + 阁楼木吊梁 */}
      {archetype === 'dutch-stepped' && (
        <group position={[0, 0.72 + h, d * 0.5 + 0.14]}>
          {[
            { y: 0.42, sw: w * 0.92, sh: 0.85 },
            { y: 1.24, sw: w * 0.68, sh: 0.85 },
            { y: 2.04, sw: w * 0.44, sh: 0.82 },
            { y: 2.8, sw: w * 0.22, sh: 0.76 },
          ].map((st, si) => (
            <group key={si}>
              <mesh position={[0, st.y, 0]}>
                <boxGeometry args={[st.sw, st.sh, 0.34]} />
                <meshStandardMaterial color={wallColor} roughness={0.86} />
              </mesh>
              <mesh position={[0, st.y + st.sh * 0.5 + 0.06, 0]}>
                <boxGeometry args={[st.sw + 0.12, 0.12, 0.42]} />
                <meshStandardMaterial color="#e8f2ff" roughness={0.86} />
              </mesh>
            </group>
          ))}
          {/* 阁楼伸出木吊钩梁 */}
          <mesh position={[0, 2.35, 0.45]}>
            <boxGeometry args={[0.16, 0.16, 0.95]} />
            <meshStandardMaterial color="#422616" roughness={0.82} />
          </mesh>
        </group>
      )}

      {/* 红砖暖烟囱 + 顶部积雪帽 */}
      <mesh position={[-w * 0.28, 0.72 + h + roofH * 0.55, -d * 0.14]}>
        <boxGeometry args={[0.92, 2.45, 0.92]} />
        <meshStandardMaterial color="#6e362e" roughness={0.9} />
      </mesh>
      <mesh position={[-w * 0.28, 0.72 + h + roofH * 0.55 + 1.26, -d * 0.14]}>
        <boxGeometry args={[1.08, 0.24, 1.08]} />
        <meshStandardMaterial color="#e8f1ff" roughness={0.85} />
      </mesh>

      {/* 4. 带木百叶窗 & 覆雪松枝窗台花箱的暖金透光橱窗 */}
      {[-w * 0.27, w * 0.27].map((wx, i) => (
        <group key={i}>
          {/* 一楼大窗 + 窗台松枝花箱 */}
          <group position={[wx, 0.72 + h * 0.28, d * 0.5 + 0.08]}>
            <mesh>
              <planeGeometry args={[1.65, 1.65]} />
              <meshStandardMaterial
                map={windowTex}
                emissiveMap={windowTex}
                emissive="#ffbe52"
                emissiveIntensity={1.6}
                toneMapped={false}
              />
            </mesh>
            {/* 两侧木百叶窗扇 */}
            {[-0.96, 0.96].map((sx, si) => (
              <mesh key={si} position={[sx, 0, 0.04]}>
                <boxGeometry args={[0.26, 1.68, 0.06]} />
                <meshStandardMaterial color={roofColor} roughness={0.8} />
              </mesh>
            ))}
            {/* 窗台花箱 + 圣诞松枝红果 */}
            <mesh position={[0, -0.92, 0.14]}>
              <boxGeometry args={[1.76, 0.24, 0.28]} />
              <meshStandardMaterial color="#58341c" roughness={0.84} />
            </mesh>
            <mesh position={[0, -0.76, 0.15]}>
              <boxGeometry args={[1.68, 0.16, 0.24]} />
              <meshStandardMaterial color="#18542e" roughness={0.9} />
            </mesh>
          </group>
          {/* 二楼暖窗 */}
          <mesh position={[wx, 0.72 + h * 0.76, d * 0.5 + upperOverhang + 0.08]}>
            <planeGeometry args={[1.4, 1.35]} />
            <meshStandardMaterial
              map={windowTex}
              emissiveMap={windowTex}
              emissive="#ffba4c"
              emissiveIntensity={1.45}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}

      {/* 5. 拱形暖光木门 + 圣诞常青花环 + 红丝绒大蝴蝶结 */}
      <mesh position={[0, 0.72 + 1.12, d * 0.5 + 0.08]}>
        <boxGeometry args={[1.38, 2.24, 0.14]} />
        <meshStandardMaterial color="#4a2618" roughness={0.8} />
      </mesh>
      <group position={[0, 0.72 + h * 0.54, d * 0.5 + upperOverhang + 0.18]}>
        <mesh>
          <boxGeometry args={[w * 0.92, 0.34, 0.22]} />
          <meshStandardMaterial color="#17522e" roughness={0.9} />
        </mesh>
        <mesh position={[-0.38, 0.06, 0.15]} rotation={[0, 0, 0.32]}>
          <boxGeometry args={[0.64, 0.34, 0.14]} />
          <meshStandardMaterial color={ribbonColor} roughness={0.48} />
        </mesh>
        <mesh position={[0.38, 0.06, 0.15]} rotation={[0, 0, -0.32]}>
          <boxGeometry args={[0.64, 0.34, 0.14]} />
          <meshStandardMaterial color={ribbonColor} roughness={0.48} />
        </mesh>
        <mesh position={[0, 0.04, 0.18]}>
          <sphereGeometry args={[0.18, 8, 8]} />
          <meshStandardMaterial color="#ffd56b" emissive="#ffb436" emissiveIntensity={1.8} toneMapped={false} />
        </mesh>
      </group>

      {/* 6. 屋檐双色彩灯串 + 晶莹冰棱微装饰 */}
      {Array.from({ length: 9 }).map((_, bi) => {
        const bx = (bi / 8 - 0.5) * (w + 0.2);
        const sag = Math.sin((bi / 8) * Math.PI * 2) * 0.12;
        return (
          <group key={bi} position={[bx, 0.72 + h - 0.14 - Math.abs(sag), d * 0.5 + upperOverhang + 0.34]}>
            <mesh>
              <sphereGeometry args={[0.1, 6, 6]} />
              <meshStandardMaterial
                color={bi % 3 === 1 ? '#ff7c98' : '#fff3c8'}
                emissive={bi % 3 === 1 ? '#ff3d6e' : '#ffba3c'}
                emissiveIntensity={2.8}
                toneMapped={false}
              />
            </mesh>
            {bi % 2 === 0 && (
              <mesh position={[0.18, -0.24, -0.02]} rotation={[Math.PI, 0, 0]}>
                <coneGeometry args={[0.04, 0.34 + (bi % 3) * 0.08, 5]} />
                <meshStandardMaterial color="#dff4ff" transparent opacity={0.78} roughness={0.12} />
              </mesh>
            )}
          </group>
        );
      })}

      {/* 7. 屋前微装饰：木柴堆 / 复古圣诞红邮筒 / 积雪堆 */}
      {index % 2 === 0 ? (
        // 复古红圣诞邮筒 + 顶雪帽
        <group position={[w * 0.38, 0.05, d * 0.5 + 0.72]}>
          <mesh position={[0, 0.62, 0]}>
            <cylinderGeometry args={[0.2, 0.22, 1.15, 10]} />
            <meshStandardMaterial color="#b81a28" roughness={0.45} />
          </mesh>
          <mesh position={[0, 1.24, 0]}>
            <sphereGeometry args={[0.21, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
            <meshStandardMaterial color="#e8f2ff" roughness={0.86} />
          </mesh>
        </group>
      ) : (
        // 壁炉原木柴火堆
        <group position={[w * 0.35, 0.06, d * 0.5 + 0.62]}>
          {[0, 1, 2].map((row) =>
            [0, 1, 2 - (row % 2)].map((col) => (
              <mesh
                key={`${row}-${col}`}
                position={[-0.24 + col * 0.22 + (row % 2) * 0.1, 0.14 + row * 0.18, 0]}
                rotation={[Math.PI / 2, 0, 0]}
              >
                <cylinderGeometry args={[0.09, 0.09, 0.68, 7]} />
                <meshStandardMaterial color="#6e4226" roughness={0.9} />
              </mesh>
            ))
          )}
        </group>
      )}
      <mesh position={[-w * 0.36, 0.05, d * 0.5 + 0.55]} scale={[1.35, 0.36, 0.75]}>
        <sphereGeometry args={[1, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
        <meshStandardMaterial color="#e4effe" roughness={0.86} />
      </mesh>
    </group>
  );
};

/**
 * 轻量化童话圣诞雪人
 */
const TownSnowman = ({
  pos,
  rotY,
  scarf,
  hat,
}: {
  pos: [number, number, number];
  rotY: number;
  scarf: string;
  hat: string;
}) => (
  <group position={pos} rotation={[0, rotY, 0]}>
    <mesh position={[0, 0.48, 0]} castShadow>
      <sphereGeometry args={[0.54, 12, 12]} />
      <meshStandardMaterial color="#e2eefc" roughness={0.86} />
    </mesh>
    <mesh position={[0, 1.18, 0]} castShadow>
      <sphereGeometry args={[0.38, 12, 12]} />
      <meshStandardMaterial color="#ebf4ff" roughness={0.85} />
    </mesh>
    <mesh position={[0, 1.68, 0]} castShadow>
      <sphereGeometry args={[0.27, 10, 10]} />
      <meshStandardMaterial color="#f2f8ff" roughness={0.84} />
    </mesh>
    <mesh position={[0, 1.46, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.26, 0.075, 7, 14]} />
      <meshStandardMaterial color={scarf} roughness={0.88} />
    </mesh>
    <mesh position={[0.16, 1.24, 0.22]} rotation={[0.1, 0, -0.18]}>
      <boxGeometry args={[0.13, 0.4, 0.06]} />
      <meshStandardMaterial color={scarf} roughness={0.88} />
    </mesh>
    <mesh position={[0, 1.68, 0.31]} rotation={[Math.PI / 2, 0, 0]}>
      <coneGeometry args={[0.05, 0.24, 7]} />
      <meshStandardMaterial color="#ef7222" roughness={0.7} />
    </mesh>
    <mesh position={[-0.08, 1.75, 0.24]}>
      <sphereGeometry args={[0.03, 6, 6]} />
      <meshStandardMaterial color="#181a22" />
    </mesh>
    <mesh position={[0.08, 1.75, 0.24]}>
      <sphereGeometry args={[0.03, 6, 6]} />
      <meshStandardMaterial color="#181a22" />
    </mesh>
    <mesh position={[0, 1.9, 0]}>
      <cylinderGeometry args={[0.3, 0.31, 0.08, 12]} />
      <meshStandardMaterial color="#f2f6ff" roughness={0.9} />
    </mesh>
    <mesh position={[0, 2.22, 0]} rotation={[0, 0, 0.14]}>
      <coneGeometry args={[0.25, 0.62, 12]} />
      <meshStandardMaterial color={hat} roughness={0.82} />
    </mesh>
    <mesh position={[-0.06, 2.54, 0]}>
      <sphereGeometry args={[0.085, 8, 8]} />
      <meshStandardMaterial color="#f6f8ff" roughness={0.9} />
    </mesh>
  </group>
);

/**
 * 镇街复古暖光路灯
 */
const TownStreetlamp = ({ position }: { position: [number, number, number] }) => (
  <group position={position}>
    <mesh position={[0, 0.35, 0]}>
      <cylinderGeometry args={[0.14, 0.22, 0.7, 8]} />
      <meshStandardMaterial color="#1c222e" metalness={0.8} roughness={0.42} />
    </mesh>
    <mesh position={[0, 2.15, 0]}>
      <cylinderGeometry args={[0.07, 0.11, 3.6, 8]} />
      <meshStandardMaterial color="#1d2432" metalness={0.82} roughness={0.4} />
    </mesh>
    <mesh position={[0, 2.85, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.18, 0.06, 6, 12]} />
      <meshStandardMaterial color="#195c34" roughness={0.88} />
    </mesh>
    <mesh position={[0, 4.18, 0]}>
      <cylinderGeometry args={[0.24, 0.16, 0.56, 6]} />
      <meshStandardMaterial
        color="#fff4cc"
        emissive="#ffb83c"
        emissiveIntensity={2.85}
        toneMapped={false}
      />
    </mesh>
    <mesh position={[0, 4.56, 0]}>
      <coneGeometry args={[0.32, 0.26, 6]} />
      <meshStandardMaterial color="#dce8fa" roughness={0.82} />
    </mesh>
  </group>
);

/**
 * 跨街圣诞彩带与暖金灯串拱
 */
const TownStreetGarlands = () => {
  const strands = useMemo(() => {
    const pairs: { a: [number, number, number]; b: [number, number, number]; sag: number; bulbs: number }[] = [
      { a: [-43, 6.2, 26], b: [-31, 6.2, 26], sag: 1.1, bulbs: 11 },
      { a: [-43, 6.2, 12], b: [-31, 6.2, 12], sag: 1.1, bulbs: 11 },
      { a: [-43, 6.2, -4], b: [-31, 6.2, -4], sag: 1.1, bulbs: 11 },
      { a: [-43, 6.2, -18], b: [-31, 6.2, -18], sag: 1.1, bulbs: 11 },
      { a: [31, 6.2, 26], b: [43, 6.2, 26], sag: 1.1, bulbs: 11 },
      { a: [31, 6.2, 12], b: [43, 6.2, 12], sag: 1.1, bulbs: 11 },
      { a: [31, 6.2, -4], b: [43, 6.2, -4], sag: 1.1, bulbs: 11 },
      { a: [31, 6.2, -18], b: [43, 6.2, -18], sag: 1.1, bulbs: 11 },
      { a: [-25.2, 6.2, 30.8], b: [-25.2, 6.2, 39.2], sag: 0.85, bulbs: 9 },
      { a: [-12.2, 6.2, 30.8], b: [-12.2, 6.2, 39.2], sag: 0.85, bulbs: 9 },
      { a: [12.2, 6.2, 30.8], b: [12.2, 6.2, 39.2], sag: 0.85, bulbs: 9 },
      { a: [25.2, 6.2, 30.8], b: [25.2, 6.2, 39.2], sag: 0.85, bulbs: 9 },
    ];
    return pairs.map(({ a, b, sag, bulbs }) => {
      const p0 = new THREE.Vector3(...a);
      const p2 = new THREE.Vector3(...b);
      const mid = p0.clone().lerp(p2, 0.5);
      mid.y -= sag;
      const curve = new THREE.QuadraticBezierCurve3(p0, mid, p2);
      const pts: THREE.Vector3[] = [];
      for (let i = 1; i <= bulbs; i++) pts.push(curve.getPoint(i / (bulbs + 1)));
      return { wireGeo: new THREE.TubeGeometry(curve, 14, 0.025, 5, false), pts };
    });
  }, []);

  return (
    <group>
      {strands.map((s, si) => (
        <group key={si}>
          <mesh geometry={s.wireGeo}>
            <meshStandardMaterial color="#184a2a" roughness={0.85} />
          </mesh>
          {s.pts.map((pt, bi) => (
            <mesh key={bi} position={[pt.x, pt.y - 0.1, pt.z]}>
              <sphereGeometry args={[0.12, 6, 6]} />
              <meshStandardMaterial
                color={bi % 3 === 0 ? '#ff7c9a' : bi % 3 === 1 ? '#fff2c4' : '#7ae8ff'}
                emissive={bi % 3 === 0 ? '#ff3c6a' : bi % 3 === 1 ? '#ffba38' : '#3ed4ff'}
                emissiveIntensity={2.6}
                toneMapped={false}
              />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
};

/**
 * 沿东西镇街悠闲巡游的 8 位圣诞小镇居民
 */
const TownLaneStrollers = () => {
  const lanes = useMemo(
    () => [
      { x: -38.5, zMin: -24, zMax: 32, dir: -1, speed: 1.35, charId: 'lulu' as CharacterId, phase: 0.3, scale: 1.04 },
      { x: -39.9, zMin: -24, zMax: 32, dir: -1, speed: 1.35, charId: 'lumei' as CharacterId, phase: 1.5, scale: 1.02 },
      { x: -40.5, zMin: -24, zMax: 32, dir: 1, speed: 1.25, charId: 'chiikawa' as CharacterId, phase: 2.2, scale: 1.02 },
      { x: -39.0, zMin: -24, zMax: 32, dir: 1, speed: 1.25, charId: 'hachiware' as CharacterId, phase: 3.6, scale: 1.02 },
      { x: 38.5, zMin: -24, zMax: 32, dir: -1, speed: 1.3, charId: 'rilakkuma' as CharacterId, phase: 0.8, scale: 1.05 },
      { x: 39.9, zMin: -24, zMax: 32, dir: -1, speed: 1.3, charId: 'korilakkuma' as CharacterId, phase: 2.1, scale: 1.02 },
      { x: 40.4, zMin: -24, zMax: 32, dir: 1, speed: 1.28, charId: 'usagi' as CharacterId, phase: 3.9, scale: 1.04 },
      { x: 38.9, zMin: -24, zMax: 32, dir: 1, speed: 1.28, charId: 'shirokuma' as CharacterId, phase: 4.8, scale: 1.04 },
    ],
    []
  );

  const refs = useRef<(THREE.Group | null)[]>([]);
  const zArr = useRef<number[]>([26, 24.7, -8, -9.3, 22, 20.7, -10, -11.3]);
  const tmp = useRef(new THREE.Vector3());

  useEffect(() => {
    return () => {
      for (let i = 0; i < lanes.length; i++) removeCharacterCollider(`town-stroller-${i}`);
    };
  }, [lanes.length]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    lanes.forEach((l, i) => {
      let z = zArr.current[i] + l.dir * l.speed * dt;
      if (z < l.zMin) z = l.zMax;
      if (z > l.zMax) z = l.zMin;
      zArr.current[i] = z;

      tmp.current.set(l.x, 0.08, z);
      const r = 0.56 * l.scale;
      separateNpcFromCharacters(`town-stroller-${i}`, tmp.current, r, true);
      upsertCharacterCollider(`town-stroller-${i}`, tmp.current.x, tmp.current.z, r);

      const grp = refs.current[i];
      if (grp) {
        grp.position.set(tmp.current.x, 0.08, tmp.current.z);
        grp.rotation.y = l.dir > 0 ? 0 : Math.PI;
      }
    });
  });

  return (
    <group>
      {lanes.map((l, i) => (
        <group
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          position={[l.x, 0.08, zArr.current[i]]}
        >
          <CuteCharacterFigure characterId={l.charId} action="walk" phase={l.phase} scale={l.scale} />
        </group>
      ))}
    </group>
  );
};

/**
 * 360° 连通圣诞童话城镇扩展区（5 种欧洲建筑原型差异化屋顶 + 棋盘环镇道路网 + 微装饰 + 22 位小镇居民）
 */
export const ChristmasTownExpansion = ({
  onTalkNpc,
}: {
  onTalkNpc?: (charId: CharacterId) => void;
}) => {
  const roadCobblePBR = useMemo(() => createWetCobblestonePBR(3, 18), []);
  const crossCobblePBR = useMemo(() => createWetCobblestonePBR(16, 2), []);
  const snowPBR = useMemo(() => createSnowPBR(6), []);
  const plasterPBR = useMemo(() => createPlasterWallPBR(2, 2), []);
  const stonePBR = useMemo(() => createMasonryStonePBR(2, 1), []);
  const timberPBR = useMemo(() => createTimberWoodPBR(2, 2), []);
  const win0 = useMemo(() => createCozyShopWindowTexture(0), []);
  const win1 = useMemo(() => createCozyShopWindowTexture(1), []);
  const win2 = useMemo(() => createSweetShopWindowTexture(), []);
  const winList = [win0, win1, win2];

  const townResidents = useMemo(
    () => [
      { pos: [-35.8, 0.08, 22.4] as [number, number, number], rotY: 0.4, charId: 'lulu' as CharacterId, scale: 1.06, phase: 0.4 },
      { pos: [-37.0, 0.08, 21.8] as [number, number, number], rotY: 0.9, charId: 'lumei' as CharacterId, scale: 1.06, phase: 1.7 },
      { pos: [-42.2, 0.08, 12.2] as [number, number, number], rotY: 1.3, charId: 'tonkatsu' as CharacterId, scale: 1.04, phase: 2.4 },
      { pos: [-42.0, 0.08, 10.6] as [number, number, number], rotY: 1.6, charId: 'penguin' as CharacterId, scale: 1.04, phase: 3.1 },
      { pos: [-42.0, 0.08, -8.8] as [number, number, number], rotY: 1.4, charId: 'neko' as CharacterId, scale: 1.04, phase: 1.1 },
      { pos: [-41.8, 0.08, -10.2] as [number, number, number], rotY: 1.2, charId: 'tokage' as CharacterId, scale: 1.05, phase: 2.9 },
      { pos: [35.8, 0.08, 22.4] as [number, number, number], rotY: -0.6, charId: 'chiikawa' as CharacterId, scale: 1.05, phase: 0.8 },
      { pos: [37.0, 0.08, 21.5] as [number, number, number], rotY: -1.0, charId: 'hachiware' as CharacterId, scale: 1.05, phase: 2.0 },
      { pos: [42.0, 0.08, 6.2] as [number, number, number], rotY: -1.4, charId: 'usagi' as CharacterId, scale: 1.05, phase: 3.4 },
      { pos: [41.8, 0.08, -12.0] as [number, number, number], rotY: -1.3, charId: 'rilakkuma' as CharacterId, scale: 1.08, phase: 1.2 },
      { pos: [41.8, 0.08, -13.5] as [number, number, number], rotY: -1.6, charId: 'korilakkuma' as CharacterId, scale: 1.05, phase: 2.7 },
      { pos: [-15.8, 0.08, 32.4] as [number, number, number], rotY: 0.25, charId: 'shirokuma' as CharacterId, scale: 1.05, phase: 4.1 },
      { pos: [15.4, 0.08, 32.4] as [number, number, number], rotY: -0.25, charId: 'lulu' as CharacterId, scale: 1.06, phase: 0.9 },
      { pos: [16.8, 0.08, 32.0] as [number, number, number], rotY: -0.5, charId: 'lumei' as CharacterId, scale: 1.05, phase: 2.3 },
    ],
    []
  );

  useEffect(() => {
    townResidents.forEach((r, i) => {
      const id = `town-res-${i}`;
      upsertCharacterCollider(id, r.pos[0], r.pos[2], 0.56 * r.scale);
      registerInteractableNpc(id, r.charId, r.pos[0], r.pos[2], r.scale);
    });
    return () => {
      townResidents.forEach((_, i) => {
        const id = `town-res-${i}`;
        removeCharacterCollider(id);
        unregisterInteractableNpc(id);
      });
    };
  }, [townResidents]);

  return (
    <group>
      {/* 1. 棋盘环镇道路网 */}
      <mesh position={[-39.5, 0.035, 3.8]} receiveShadow>
        <boxGeometry args={[6.8, 0.07, 68]} />
        <meshStandardMaterial
          map={roadCobblePBR.map}
          normalMap={roadCobblePBR.normalMap}
          roughnessMap={roadCobblePBR.roughnessMap}
          roughness={1.0}
          metalness={0.14}
        />
      </mesh>
      <mesh position={[39.5, 0.035, 3.8]} receiveShadow>
        <boxGeometry args={[6.8, 0.07, 68]} />
        <meshStandardMaterial
          map={roadCobblePBR.map}
          normalMap={roadCobblePBR.normalMap}
          roughnessMap={roadCobblePBR.roughnessMap}
          roughness={1.0}
          metalness={0.14}
        />
      </mesh>
      <mesh position={[0, 0.038, 34.0]} receiveShadow>
        <boxGeometry args={[86, 0.07, 7.4]} />
        <meshStandardMaterial
          map={crossCobblePBR.map}
          normalMap={crossCobblePBR.normalMap}
          roughnessMap={crossCobblePBR.roughnessMap}
          roughness={1.0}
          metalness={0.14}
        />
      </mesh>
      {[-30.2, 30.2].map((rx, idx) => (
        <mesh key={idx} position={[rx, 0.036, -1.5]} receiveShadow>
          <boxGeometry args={[18.5, 0.07, 5.2]} />
          <meshStandardMaterial
            map={crossCobblePBR.map}
            normalMap={crossCobblePBR.normalMap}
            roughness={0.94}
            metalness={0.12}
          />
        </mesh>
      ))}
      <mesh position={[0, 0.037, -27.6]} receiveShadow>
        <boxGeometry args={[86, 0.07, 5.4]} />
        <meshStandardMaterial
          map={crossCobblePBR.map}
          normalMap={crossCobblePBR.normalMap}
          roughnessMap={crossCobblePBR.roughnessMap}
          roughness={1.0}
          metalness={0.14}
        />
      </mesh>
      <mesh position={[-39.5, 0.039, -30.5]} receiveShadow>
        <cylinderGeometry args={[7.4, 7.6, 0.075, 24]} />
        <meshStandardMaterial
          map={crossCobblePBR.map}
          normalMap={crossCobblePBR.normalMap}
          roughness={0.94}
          metalness={0.12}
        />
      </mesh>
      {[-52, 52].map((sx, si) =>
        [-28, -10, 8, 26, 42].map((sz, sj) => (
          <mesh key={`${si}-${sj}`} position={[sx, -0.05, sz]} scale={[5.5, 0.72, 7.5]} receiveShadow>
            <sphereGeometry args={[1, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
            <meshStandardMaterial map={snowPBR.map} color="#dfeafa" roughness={0.88} />
          </mesh>
        ))
      )}

      {/* 2. 18 栋 5 种差异化欧洲建筑原型的圣诞童话木屋（全面接入灰泥/粗石/木梁/雪层 PBR 质感！） */}
      {TOWN_HOUSES.map((spec, idx) => (
        <FestiveTownHouse
          key={spec.id}
          spec={spec}
          index={idx}
          windowTex={winList[spec.winStyle]}
          plasterPBR={plasterPBR}
          stonePBR={stonePBR}
          timberPBR={timberPBR}
          snowPBR={snowPBR}
        />
      ))}

      {/* 3. 跨街圣诞彩带与暖金彩灯拱串 */}
      <TownStreetGarlands />

      {/* 4. 10 座圣诞雪人 */}
      {TOWN_SNOWMEN.map((sm, idx) => (
        <TownSnowman key={idx} pos={sm.pos} rotY={sm.rotY} scarf={sm.scarf} hat={sm.hat} />
      ))}

      {/* 5. 28 盏复古暖光路灯 */}
      {TOWN_STREETLAMPS.map((lp, idx) => (
        <TownStreetlamp key={idx} position={lp} />
      ))}

      {/* 6. 22 位小镇居民 */}
      {townResidents.map((r, i) => (
        <group
          key={i}
          position={r.pos}
          rotation={[0, r.rotY, 0]}
          onClick={(e) => {
            if (!onTalkNpc) return;
            e.stopPropagation();
            onTalkNpc(r.charId);
          }}
          onPointerOver={() => {
            if (onTalkNpc) document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            document.body.style.cursor = 'auto';
          }}
        >
          <CuteCharacterFigure characterId={r.charId} action="idle" phase={r.phase} scale={r.scale} />
        </group>
      ))}
      <TownLaneStrollers />

      {/* 7. 滨湖覆雪石砌小拱桥（错层高度衔接冰湖观景台与东侧街区，也是 NPC 驻足看烟花的小舞台！） */}
      <LakesideArchedBridge stonePBR={stonePBR} snowPBR={snowPBR} timberPBR={timberPBR} />

      {/* 8. 外围冷色覆雪松林与远景雪丘严密包边（InstancedMesh 零负担，彻底告别地图边缘空旷！） */}
      <OuterColdPerimeterFraming snowPBR={snowPBR} />
    </group>
  );
};

/**
 * 滨湖覆雪石砌小拱桥（跨过冰蓝雪溪，带弧形踏步、覆雪原木栏杆与四座暖光桥头灯）
 */
const LakesideArchedBridge = ({
  stonePBR,
  snowPBR,
  timberPBR,
}: {
  stonePBR: PBRTextureSet;
  snowPBR: PBRTextureSet;
  timberPBR: PBRTextureSet;
}) => {
  const plankCount = 13;
  return (
    <group position={[11.8, 0, -27.6]}>
      {/* 桥下结霜冰溪 */}
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[5.4, 9.4]} />
        <meshStandardMaterial color="#4e7ea8" roughness={0.18} metalness={0.28} />
      </mesh>
      {/* 弧形石拱桥身踏板（平滑起拱 1.05m，方便漫步与驻足看烟花） */}
      {Array.from({ length: plankCount }).map((_, i) => {
        const u = i / (plankCount - 1) - 0.5; // -0.5 .. 0.5
        const x = u * 9.6;
        const archY = Math.cos(u * Math.PI) * 1.05;
        const slope = -Math.sin(u * Math.PI) * 0.34;
        return (
          <group key={i} position={[x, 0.14 + archY, 0]} rotation={[0, 0, slope]}>
            <mesh receiveShadow>
              <boxGeometry args={[0.88, 0.24, 3.8]} />
              <meshStandardMaterial map={stonePBR.map} color="#9fa6b5" roughness={0.88} />
            </mesh>
            {/* 桥沿两侧积雪饰条 */}
            {[-1.78, 1.78].map((sz, si) => (
              <mesh key={si} position={[0, 0.15, sz]}>
                <boxGeometry args={[0.86, 0.1, 0.32]} />
                <meshStandardMaterial map={snowPBR.map} color="#e8f3ff" roughness={0.86} />
              </mesh>
            ))}
          </group>
        );
      })}
      {/* 桥下石砌半圆拱圈 */}
      <mesh position={[0, 0.05, 0]}>
        <torusGeometry args={[3.35, 0.36, 8, 22, Math.PI]} />
        <meshStandardMaterial map={stonePBR.map} color="#7c8494" roughness={0.92} />
      </mesh>
      {/* 桥两侧木栏杆立柱与暖灯桥柱 */}
      {[-1.72, 1.72].map((rz, side) => (
        <group key={side}>
          {[-4.4, -2.2, 0, 2.2, 4.4].map((px, pi) => {
            const u = px / 9.6;
            const py = 0.24 + Math.cos(u * Math.PI) * 1.05;
            const isEnd = Math.abs(px) > 4;
            return (
              <group key={pi} position={[px, py, rz]}>
                <mesh position={[0, 0.52, 0]}>
                  <boxGeometry args={[isEnd ? 0.26 : 0.15, isEnd ? 1.15 : 0.96, isEnd ? 0.26 : 0.15]} />
                  <meshStandardMaterial map={timberPBR.map} color="#4d2e1b" roughness={0.84} />
                </mesh>
                {isEnd && (
                  <mesh position={[0, 1.24, 0]}>
                    <sphereGeometry args={[0.17, 8, 8]} />
                    <meshStandardMaterial color="#fff4cf" emissive="#ffb942" emissiveIntensity={2.8} toneMapped={false} />
                  </mesh>
                )}
              </group>
            );
          })}
        </group>
      ))}
    </group>
  );
};

/**
 * 东西南外围冷色雪坡丘陵 + InstancedMesh 密林包边（消除地图边缘留白，增强纵深包裹感）
 */
const OuterColdPerimeterFraming = ({ snowPBR }: { snowPBR: PBRTextureSet }) => {
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const foliageRef = useRef<THREE.InstancedMesh>(null);
  const snowCapRef = useRef<THREE.InstancedMesh>(null);

  const trees = useMemo(() => {
    const arr: { x: number; z: number; s: number; rot: number }[] = [];
    const pushRing = (x: number, z: number, seed: number) => {
      const s = 0.85 + ((seed * 37) % 10) * 0.095;
      arr.push({ x, z, s, rot: (seed * 1.7) % (Math.PI * 2) });
    };
    let idx = 1;
    // 西外圈冷色密林
    for (let z = -78; z <= 58; z += 7.5) {
      pushRing(-61 - ((idx * 13) % 9), z + ((idx * 5) % 4) - 2, idx++);
      pushRing(-71 - ((idx * 11) % 10), z + 3, idx++);
    }
    // 东外圈冷色密林
    for (let z = -78; z <= 58; z += 7.5) {
      pushRing(61 + ((idx * 13) % 9), z + ((idx * 7) % 4) - 2, idx++);
      pushRing(71 + ((idx * 11) % 10), z + 3, idx++);
    }
    // 南外圈包边（避开中央 S 型入口小路 x∈[-11, 11]）
    for (let x = -60; x <= 60; x += 7.5) {
      if (Math.abs(x) < 12) continue;
      pushRing(x + ((idx * 5) % 3), 53 + ((idx * 9) % 8), idx++);
      pushRing(x - ((idx * 3) % 3), 64 + ((idx * 7) % 9), idx++);
    }
    return arr;
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    trees.forEach((tr, i) => {
      dummy.position.set(tr.x, 1.3 * tr.s, tr.z);
      dummy.rotation.set(0, tr.rot, 0);
      dummy.scale.set(tr.s, tr.s, tr.s);
      dummy.updateMatrix();
      trunkRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tr.x, 4.9 * tr.s, tr.z);
      dummy.scale.set(tr.s, tr.s, tr.s);
      dummy.updateMatrix();
      foliageRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tr.x, 6.2 * tr.s, tr.z);
      dummy.scale.set(tr.s * 0.72, tr.s * 0.72, tr.s * 0.72);
      dummy.updateMatrix();
      snowCapRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (trunkRef.current) trunkRef.current.instanceMatrix.needsUpdate = true;
    if (foliageRef.current) foliageRef.current.instanceMatrix.needsUpdate = true;
    if (snowCapRef.current) snowCapRef.current.instanceMatrix.needsUpdate = true;
  }, [trees]);

  return (
    <group>
      {/* 外围冷蓝远景雪坡丘陵包边 */}
      {[
        [-78, -2, -16, 20, 6.5, 58],
        [78, -2, -16, 20, 6.5, 58],
        [-44, -2, 66, 36, 5.2, 16],
        [44, -2, 66, 36, 5.2, 16],
      ].map(([x, y, z, sx, sy, sz], idx) => (
        <mesh key={idx} position={[x, y, z]} scale={[sx, sy, sz]}>
          <sphereGeometry args={[1, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
          <meshStandardMaterial map={snowPBR.map} color="#9cb6d8" roughness={0.9} />
        </mesh>
      ))}
      <instancedMesh ref={trunkRef} args={[undefined, undefined, trees.length]}>
        <cylinderGeometry args={[0.22, 0.34, 2.6, 6]} />
        <meshStandardMaterial color="#34261c" roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={foliageRef} args={[undefined, undefined, trees.length]}>
        <coneGeometry args={[2.1, 6.4, 7]} />
        <meshStandardMaterial color="#183546" roughness={0.88} />
      </instancedMesh>
      <instancedMesh ref={snowCapRef} args={[undefined, undefined, trees.length]}>
        <coneGeometry args={[1.65, 4.2, 7]} />
        <meshStandardMaterial color="#cfe0f6" roughness={0.86} />
      </instancedMesh>
    </group>
  );
};
