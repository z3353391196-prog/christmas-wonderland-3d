import { useMemo } from 'react';
import * as THREE from 'three';
import {
  createShopSignTexture,
  createStripedAwningTexture,
  type PBRTextureSet,
} from './pbrTextures';

export type ShopArchetype =
  | 'TWIN_GABLE_INN'
  | 'SWEETSHOP_BAY'
  | 'CROOKED_TOWER'
  | 'OWL_POST_MANOR';

export interface HogsmeadeShopSpec {
  id: string;
  name: string;
  subtitle: string;
  archetype: ShopArchetype;
  position: [number, number, number];
  rotationY: number;
  width: number;
  depth: number;
  wallHeight: number;
  roofHeight: number;
  wallTint: string;
  accentColor: string;
  signBg: string;
  awningColors?: [string, string];
  chimneyTilt: number;
  chimneySide: number;
  windowKind: 'cozy0' | 'cozy1' | 'sweet';
}

/**
 * 门口精致圣诞节日装饰小品：挂满彩球与暖金小灯的迷你松树盆栽
 */
const PottedMiniTree = ({ position }: { position: [number, number, number] }) => {
  const ornaments: [number, number, number, string][] = [
    [0.24, 0.95, 0.24, '#d92632'],
    [-0.22, 1.05, 0.22, '#f5c754'],
    [0.05, 1.38, 0.26, '#d92632'],
    [-0.18, 1.52, 0.16, '#ffd466'],
    [0.18, 1.62, 0.12, '#fff0c2'],
  ];
  return (
    <group position={position}>
      {/* 木质花盆 */}
      <mesh position={[0, 0.26, 0]} castShadow>
        <cylinderGeometry args={[0.32, 0.24, 0.52, 8]} />
        <meshStandardMaterial color="#3c2619" roughness={0.9} />
      </mesh>
      {/* 三层浓密迷你松针 */}
      <mesh position={[0, 0.88, 0]} castShadow>
        <coneGeometry args={[0.56, 0.92, 9]} />
        <meshStandardMaterial color="#143624" roughness={0.88} />
      </mesh>
      <mesh position={[0, 1.38, 0]} castShadow>
        <coneGeometry args={[0.44, 0.82, 9]} />
        <meshStandardMaterial color="#18402b" roughness={0.88} />
      </mesh>
      <mesh position={[0, 1.82, 0]}>
        <coneGeometry args={[0.28, 0.65, 9]} />
        <meshStandardMaterial color="#cfe0f5" roughness={0.84} />
      </mesh>
      {/* 顶星 */}
      <mesh position={[0, 2.2, 0]}>
        <octahedronGeometry args={[0.1, 0]} />
        <meshStandardMaterial
          color="#fff0b8"
          emissive="#ffbd42"
          emissiveIntensity={3.2}
          toneMapped={false}
        />
      </mesh>
      {/* 红金彩球 */}
      {ornaments.map(([x, y, z, col], i) => (
        <mesh key={i} position={[x, y, z]}>
          <sphereGeometry args={[0.065, 8, 8]} />
          <meshStandardMaterial
            color={col}
            emissive={col}
            emissiveIntensity={col === '#fff0c2' ? 2.5 : 0.6}
            roughness={0.3}
            metalness={0.4}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
};

/**
 * 立体圣诞松枝挂幔（挂在木屋橱窗上方、门楣或阳台栏杆上，带红蝴蝶结与暖金微灯）
 */
const FestiveGarlandSwag = ({
  width,
  position,
}: {
  width: number;
  position: [number, number, number];
}) => {
  const segments = 9;
  const pts = useMemo(() => {
    const arr: { x: number; y: number }[] = [];
    for (let i = 0; i < segments; i++) {
      const t = i / (segments - 1);
      const x = (t - 0.5) * width;
      const sag = -Math.sin(t * Math.PI) * 0.28;
      arr.push({ x, y: sag });
    }
    return arr;
  }, [width]);

  return (
    <group position={position}>
      {pts.map((p, i) => (
        <group key={i} position={[p.x, p.y, 0]}>
          <mesh>
            <sphereGeometry args={[0.16, 7, 7]} />
            <meshStandardMaterial color="#163e28" roughness={0.9} />
          </mesh>
          {i % 2 === 1 && (
            <mesh position={[0, -0.04, 0.14]}>
              <sphereGeometry args={[0.055, 6, 6]} />
              <meshStandardMaterial
                color="#fff0c0"
                emissive="#ffb642"
                emissiveIntensity={3.0}
                toneMapped={false}
              />
            </mesh>
          )}
        </group>
      ))}
      {/* 两端与正中红丝绒蝴蝶结 */}
      {[-width * 0.46, 0, width * 0.46].map((bx, i) => (
        <mesh key={i} position={[bx, i === 1 ? -0.26 : 0.02, 0.16]}>
          <boxGeometry args={[0.26, 0.18, 0.09]} />
          <meshStandardMaterial color="#b81d28" roughness={0.48} />
        </mesh>
      ))}
    </group>
  );
};

/**
 * 巨型糖果拐杖装饰柱（用于蜂蜜公爵 / 佐科笑话店门口）
 */
const GiantCandyCane = ({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) => {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <mesh key={i} position={[0, 0.22 + i * 0.3, 0]}>
          <cylinderGeometry args={[0.09, 0.09, 0.3, 10]} />
          <meshStandardMaterial
            color={i % 2 === 0 ? '#d92634' : '#f4f6fa'}
            roughness={0.35}
            emissive={i % 2 === 0 ? '#660e16' : '#303440'}
            emissiveIntensity={0.3}
          />
        </mesh>
      ))}
      {/* 拐杖顶部弯钩 */}
      <mesh position={[0.2, 2.24, 0]} rotation={[0, 0, Math.PI * 0.1]}>
        <torusGeometry args={[0.2, 0.09, 8, 14, Math.PI]} />
        <meshStandardMaterial color="#d92634" roughness={0.35} />
      </mesh>
    </group>
  );
};

/**
 * 经典复古红色英式邮筒（猫头鹰邮局门前标志小品）
 */
const BritishRedPostbox = ({ position }: { position: [number, number, number] }) => (
  <group position={position}>
    <mesh position={[0, 0.72, 0]} castShadow>
      <cylinderGeometry args={[0.3, 0.33, 1.44, 14]} />
      <meshStandardMaterial color="#a61c24" roughness={0.42} metalness={0.3} />
    </mesh>
    <mesh position={[0, 1.48, 0]}>
      <sphereGeometry args={[0.32, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
      <meshStandardMaterial color="#a61c24" roughness={0.42} metalness={0.3} />
    </mesh>
    {/* 邮筒顶积雪帽 */}
    <mesh position={[0, 1.66, 0]}>
      <sphereGeometry args={[0.25, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.48]} />
      <meshStandardMaterial color="#dde8f8" roughness={0.85} />
    </mesh>
    {/* 投信口黑槽与金纹饰 */}
    <mesh position={[0, 1.12, 0.3]}>
      <boxGeometry args={[0.32, 0.08, 0.05]} />
      <meshStandardMaterial color="#12141a" roughness={0.6} />
    </mesh>
  </group>
);

/**
 * 停在猫头鹰邮局或木屋招牌上的雪白小猫头鹰（静止优雅版，广场中另有动态盘旋猫头鹰）
 */
const PerchedOwl = ({ position, rotY = 0 }: { position: [number, number, number]; rotY?: number }) => (
  <group position={position} rotation={[0, rotY, 0]}>
    {/* 饱满雪白羽身 */}
    <mesh position={[0, 0.28, 0]} scale={[0.85, 1.15, 0.85]}>
      <sphereGeometry args={[0.24, 10, 10]} />
      <meshStandardMaterial color="#eef4fc" roughness={0.82} />
    </mesh>
    {/* 圆润猫头鹰头部 */}
    <mesh position={[0, 0.56, 0.03]}>
      <sphereGeometry args={[0.16, 10, 10]} />
      <meshStandardMaterial color="#f6f9ff" roughness={0.8} />
    </mesh>
    {/* 琥珀金双眸与小嘴 */}
    <mesh position={[-0.06, 0.58, 0.16]}>
      <sphereGeometry args={[0.03, 6, 6]} />
      <meshBasicMaterial color="#ffbf38" />
    </mesh>
    <mesh position={[0.06, 0.58, 0.16]}>
      <sphereGeometry args={[0.03, 6, 6]} />
      <meshBasicMaterial color="#ffbf38" />
    </mesh>
    <mesh position={[0, 0.53, 0.18]} rotation={[Math.PI * 0.5, 0, 0]}>
      <coneGeometry args={[0.03, 0.08, 4]} />
      <meshStandardMaterial color="#382c24" roughness={0.7} />
    </mesh>
  </group>
);

/**
 * 8 家各具灵魂、造型绝不重样的霍格莫德精品圣诞魔法店铺
 */
export const BespokeHogsmeadeShop = ({
  spec,
  plasterPBR,
  stonePBR,
  timberPBR,
  snowPBR,
  windowTex,
}: {
  spec: HogsmeadeShopSpec;
  plasterPBR: PBRTextureSet;
  stonePBR: PBRTextureSet;
  timberPBR: PBRTextureSet;
  snowPBR: PBRTextureSet;
  windowTex: THREE.CanvasTexture;
}) => {
  const {
    archetype,
    width,
    depth,
    wallHeight,
    roofHeight,
    wallTint,
    accentColor,
    signBg,
    awningColors,
    chimneyTilt,
    chimneySide,
  } = spec;

  const signTex = useMemo(
    () => createShopSignTexture(spec.name, spec.subtitle, signBg),
    [spec.name, spec.subtitle, signBg]
  );

  const awningTex = useMemo(
    () =>
      awningColors
        ? createStripedAwningTexture(awningColors[0], awningColors[1])
        : null,
    [awningColors]
  );

  const floor1H = wallHeight * 0.52;
  const floor2H = wallHeight * 0.48;
  const jetty = archetype === 'OWL_POST_MANOR' ? 0.2 : 0.48;
  const upperW = width + jetty * 1.4;
  const upperD = depth + jetty * 1.5;
  const roofBaseY = 0.92 + floor1H + floor2H;

  // 人字屋顶与饱满厚积雪几何
  const { gableGeo, roofGeo, snowRoofGeo } = useMemo(() => {
    const hw = upperW * 0.5;
    const overhang = 0.85;
    const peakOffset = archetype === 'CROOKED_TOWER' ? 0.65 : 0; // 歪斜童话屋脊

    const gableShape = new THREE.Shape();
    gableShape.moveTo(-hw, 0);
    gableShape.lineTo(hw, 0);
    gableShape.lineTo(peakOffset, roofHeight);
    gableShape.closePath();
    const gable = new THREE.ExtrudeGeometry(gableShape, { depth: upperD, bevelEnabled: false });
    gable.translate(0, 0, -upperD * 0.5);

    const roofShape = new THREE.Shape();
    roofShape.moveTo(-hw - overhang, -0.45);
    roofShape.lineTo(peakOffset, roofHeight + 0.54);
    roofShape.lineTo(hw + overhang, -0.45);
    roofShape.lineTo(hw + overhang - 0.36, -0.64);
    roofShape.lineTo(peakOffset, roofHeight - 0.04);
    roofShape.lineTo(-hw - overhang + 0.36, -0.64);
    roofShape.closePath();
    const roof = new THREE.ExtrudeGeometry(roofShape, { depth: upperD + 1.4, bevelEnabled: false });
    roof.translate(0, 0, -(upperD + 1.4) * 0.5);

    const snowShape = new THREE.Shape();
    snowShape.moveTo(-hw - overhang - 0.08, -0.2);
    snowShape.lineTo(peakOffset, roofHeight + 1.18);
    snowShape.lineTo(hw + overhang + 0.08, -0.2);
    snowShape.lineTo(hw + overhang - 0.14, -0.42);
    snowShape.lineTo(peakOffset, roofHeight + 0.48);
    snowShape.lineTo(-hw - overhang + 0.14, -0.42);
    snowShape.closePath();
    const snow = new THREE.ExtrudeGeometry(snowShape, {
      depth: upperD + 1.56,
      bevelEnabled: true,
      bevelThickness: 0.22,
      bevelSize: 0.18,
      bevelSegments: 3,
    });
    snow.translate(0, 0, -(upperD + 1.56) * 0.5);

    return { gableGeo: gable, roofGeo: roof, snowRoofGeo: snow };
  }, [upperW, upperD, roofHeight, archetype]);

  // 屋檐悬链线双排暖金圣诞挂灯
  const eaveBulbs = useMemo(() => {
    const arr: [number, number, number][] = [];
    const n = 15;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const x = (t - 0.5) * (upperW + 0.8);
      const sag = Math.sin(t * Math.PI * 3) * 0.16;
      arr.push([x, roofBaseY - 0.34 - Math.abs(sag), upperD * 0.5 + 0.62]);
    }
    return arr;
  }, [upperW, upperD, roofBaseY]);

  const frontZ1 = depth * 0.5;
  const frontZ2 = upperD * 0.5;
  const halfW1 = width * 0.5;
  const halfW2 = upperW * 0.5;

  const timberProps = {
    map: timberPBR.map,
    normalMap: timberPBR.normalMap,
    roughnessMap: timberPBR.roughnessMap,
    roughness: 0.88,
  };

  return (
    <group position={spec.position} rotation={[0, spec.rotationY, 0]}>
      {/* 1. 古旧石砌厚地基 */}
      <mesh position={[0, 0.46, 0]} castShadow receiveShadow>
        <boxGeometry args={[width + 0.5, 0.92, depth + 0.5]} />
        <meshStandardMaterial
          map={stonePBR.map}
          normalMap={stonePBR.normalMap}
          normalScale={new THREE.Vector2(1.4, 1.4)}
          roughnessMap={stonePBR.roughnessMap}
          roughness={0.94}
        />
      </mesh>

      {/* 2. 一楼主体墙面（各店专属色粉刷：酒馆暗石、蜂蜜公爵奶油薄荷、佐科砖红等） */}
      <mesh position={[0, 0.92 + floor1H * 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, floor1H, depth]} />
        <meshStandardMaterial
          map={archetype === 'OWL_POST_MANOR' ? stonePBR.map : plasterPBR.map}
          normalMap={archetype === 'OWL_POST_MANOR' ? stonePBR.normalMap : plasterPBR.normalMap}
          roughness={0.9}
          color={wallTint}
        />
      </mesh>

      {/* 一楼外露橡木梁柱 & 二楼悬挑托架 */}
      {[-halfW1, 0, halfW1].map((px, i) => (
        <mesh key={i} position={[px, 0.92 + floor1H * 0.5, frontZ1 + 0.06]} castShadow>
          <boxGeometry args={[0.28, floor1H + 0.05, 0.26]} />
          <meshStandardMaterial {...timberProps} />
        </mesh>
      ))}
      <mesh position={[0, 0.92 + floor1H, frontZ1 + 0.14]} castShadow>
        <boxGeometry args={[width + 0.54, 0.34, 0.45]} />
        <meshStandardMaterial {...timberProps} />
      </mesh>
      {[-halfW1 * 0.85, -halfW1 * 0.35, halfW1 * 0.35, halfW1 * 0.85].map((cx, i) => (
        <mesh key={i} position={[cx, 0.92 + floor1H - 0.24, frontZ1 + 0.24]} rotation={[0.55, 0, 0]}>
          <boxGeometry args={[0.2, 0.62, 0.22]} />
          <meshStandardMaterial {...timberProps} />
        </mesh>
      ))}

      {/* 3. 二楼悬挑层 */}
      <mesh position={[0, 0.92 + floor1H + floor2H * 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[upperW, floor2H, upperD]} />
        <meshStandardMaterial
          map={plasterPBR.map}
          normalMap={plasterPBR.normalMap}
          roughness={0.9}
          color={wallTint}
        />
      </mesh>
      {/* 二楼立体半木结构 */}
      {[-halfW2, -halfW2 * 0.38, halfW2 * 0.38, halfW2].map((px, i) => (
        <mesh key={i} position={[px, 0.92 + floor1H + floor2H * 0.5, frontZ2 + 0.06]}>
          <boxGeometry args={[0.24, floor2H + 0.06, 0.24]} />
          <meshStandardMaterial {...timberProps} />
        </mesh>
      ))}
      <mesh position={[0, roofBaseY, frontZ2 + 0.08]}>
        <boxGeometry args={[upperW + 0.32, 0.26, 0.3]} />
        <meshStandardMaterial {...timberProps} />
      </mesh>
      {/* 二楼人字斜撑 */}
      <mesh position={[-halfW2 * 0.68, 0.92 + floor1H + floor2H * 0.5, frontZ2 + 0.06]} rotation={[0, 0, 0.58]}>
        <boxGeometry args={[0.18, floor2H * 0.92, 0.2]} />
        <meshStandardMaterial {...timberProps} />
      </mesh>
      <mesh position={[halfW2 * 0.68, 0.92 + floor1H + floor2H * 0.5, frontZ2 + 0.06]} rotation={[0, 0, -0.58]}>
        <boxGeometry args={[0.18, floor2H * 0.92, 0.2]} />
        <meshStandardMaterial {...timberProps} />
      </mesh>

      {/* 4. 主屋顶山墙与厚重圆润积雪顶 */}
      <group position={[0, roofBaseY, 0]}>
        <mesh geometry={gableGeo} castShadow receiveShadow>
          <meshStandardMaterial map={plasterPBR.map} normalMap={plasterPBR.normalMap} roughness={0.9} color={wallTint} />
        </mesh>
        <mesh geometry={roofGeo} castShadow receiveShadow>
          <meshStandardMaterial color="#1d222e" roughness={0.82} metalness={0.08} />
        </mesh>
        <mesh geometry={snowRoofGeo} castShadow receiveShadow>
          <meshStandardMaterial map={snowPBR.map} normalMap={snowPBR.normalMap} roughness={0.85} />
        </mesh>

        {/* === 原型专属建筑特色屋顶结构（彻底告别千屋一面！） === */}

        {/* 原型 A：TWIN_GABLE_INN（双山墙大酒馆副山墙 + 屋脊暖灯金星） */}
        {archetype === 'TWIN_GABLE_INN' && (
          <group position={[-upperW * 0.26, 0.2, frontZ2 * 0.38]}>
            <mesh position={[0, 1.5, 0]} castShadow>
              <boxGeometry args={[3.4, 3.0, 2.8]} />
              <meshStandardMaterial map={plasterPBR.map} roughness={0.9} color={wallTint} />
            </mesh>
            <mesh position={[0, 4.15, 0]} rotation={[0, Math.PI / 4, 0]}>
              <coneGeometry args={[2.85, 2.6, 4]} />
              <meshStandardMaterial map={snowPBR.map} roughness={0.85} />
            </mesh>
            <mesh position={[0, 1.65, 1.44]}>
              <planeGeometry args={[1.6, 1.6]} />
              <meshStandardMaterial
                map={windowTex}
                emissiveMap={windowTex}
                emissive="#ffbd55"
                emissiveIntensity={1.8}
                toneMapped={false}
              />
            </mesh>
          </group>
        )}

        {/* 原型 B：OWL_POST_MANOR（双对称尖顶老虎窗 + 屋顶木架猫头鹰栖息亭） */}
        {archetype === 'OWL_POST_MANOR' && (
          <>
            {[-upperW * 0.25, upperW * 0.25].map((dx, i) => (
              <group key={i} position={[dx, roofHeight * 0.32, frontZ2 * 0.42]}>
                <mesh position={[0, 0.65, 0]}>
                  <boxGeometry args={[1.65, 1.5, 1.7]} />
                  <meshStandardMaterial map={stonePBR.map} roughness={0.92} color={wallTint} />
                </mesh>
                <mesh position={[0, 1.85, 0]} rotation={[0, Math.PI / 4, 0]}>
                  <coneGeometry args={[1.45, 1.35, 4]} />
                  <meshStandardMaterial color="#dae6f7" roughness={0.84} />
                </mesh>
                <mesh position={[0, 0.65, 0.88]}>
                  <planeGeometry args={[1.0, 1.08]} />
                  <meshStandardMaterial
                    map={windowTex}
                    emissiveMap={windowTex}
                    emissive="#ffbd55"
                    emissiveIntensity={1.75}
                    toneMapped={false}
                  />
                </mesh>
              </group>
            ))}
            {/* 屋脊木架猫头鹰栖架与 2 只圆润雪白猫头鹰 */}
            <group position={[0, roofHeight + 1.05, frontZ2 * 0.15]}>
              <mesh position={[0, 0.4, 0]}>
                <boxGeometry args={[2.4, 0.16, 0.26]} />
                <meshStandardMaterial {...timberProps} />
              </mesh>
              <PerchedOwl position={[-0.65, 0.46, 0]} rotY={0.25} />
              <PerchedOwl position={[0.68, 0.46, 0]} rotY={-0.3} />
            </group>
          </>
        )}

        {/* 山墙正面发光阁楼星窗与圣诞挂星 */}
        <group position={[archetype === 'CROOKED_TOWER' ? 0.45 : 0, roofHeight * 0.36, frontZ2 + 0.14]}>
          <mesh>
            <boxGeometry args={[1.42, 1.58, 0.22]} />
            <meshStandardMaterial {...timberProps} />
          </mesh>
          <mesh position={[0, 0, 0.13]}>
            <planeGeometry args={[1.14, 1.32]} />
            <meshStandardMaterial
              map={windowTex}
              emissiveMap={windowTex}
              emissive="#ffbe55"
              emissiveIntensity={1.75}
              toneMapped={false}
            />
          </mesh>
        </group>
      </group>

      {/* 原型 C：CROOKED_TOWER（一侧附带高耸六角尖顶中世纪魔法石塔楼！） */}
      {archetype === 'CROOKED_TOWER' && (
        <group position={[-halfW2 - 0.55, 0, frontZ2 * 0.22]}>
          <mesh position={[0, (roofBaseY + 2.4) * 0.5, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[1.65, 1.85, roofBaseY + 2.4, 6]} />
            <meshStandardMaterial map={stonePBR.map} normalMap={stonePBR.normalMap} roughness={0.92} color={wallTint} />
          </mesh>
          {/* 塔顶挑檐 */}
          <mesh position={[0, roofBaseY + 2.4, 0]}>
            <cylinderGeometry args={[1.95, 1.7, 0.55, 6]} />
            <meshStandardMaterial {...timberProps} />
          </mesh>
          {/* 超高覆雪尖锥塔顶 */}
          <mesh position={[0, roofBaseY + 5.3, 0]} castShadow>
            <coneGeometry args={[2.15, 5.4, 6]} />
            <meshStandardMaterial color="#1f2636" roughness={0.85} />
          </mesh>
          <mesh position={[0, roofBaseY + 5.8, 0.08]}>
            <coneGeometry args={[1.82, 4.3, 6]} />
            <meshStandardMaterial map={snowPBR.map} roughness={0.84} />
          </mesh>
          {/* 塔楼暖光小窗 */}
          {[3.6, 6.8, 9.6].map((ty, idx) => (
            <mesh key={idx} position={[0, ty, 1.66]}>
              <planeGeometry args={[0.72, 1.15]} />
              <meshStandardMaterial
                map={windowTex}
                emissiveMap={windowTex}
                emissive="#ffc25c"
                emissiveIntensity={1.9}
                toneMapped={false}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* 5. 歪斜古旧砖石烟囱 */}
      <group
        position={[chimneySide * (upperW * 0.3), roofBaseY + roofHeight * 0.48, -upperD * 0.12]}
        rotation={[0, 0, chimneyTilt]}
      >
        <mesh position={[0, 1.65, 0]} castShadow>
          <boxGeometry args={[1.08, 3.6, 1.08]} />
          <meshStandardMaterial map={stonePBR.map} normalMap={stonePBR.normalMap} roughness={0.94} />
        </mesh>
        <mesh position={[0, 3.55, 0]}>
          <boxGeometry args={[1.34, 0.34, 1.34]} />
          <meshStandardMaterial color="#302c2b" roughness={0.9} />
        </mesh>
        <mesh position={[0, 3.78, 0]}>
          <boxGeometry args={[1.28, 0.18, 1.28]} />
          <meshStandardMaterial color="#dce6f7" roughness={0.84} />
        </mesh>
        <mesh position={[-0.24, 4.12, 0]}>
          <cylinderGeometry args={[0.16, 0.2, 0.65, 8]} />
          <meshStandardMaterial color="#5c3529" roughness={0.9} />
        </mesh>
        <mesh position={[0.24, 4.06, 0]}>
          <cylinderGeometry args={[0.15, 0.19, 0.54, 8]} />
          <meshStandardMaterial color="#523026" roughness={0.9} />
        </mesh>
      </group>

      {/* 6. 一楼各具特色的店铺立面（弧形糖果大橱窗 / 深邃酒馆门廊 / 哥特石拱门） */}
      <group position={[-width * 0.21, 2.38, frontZ1 + 0.28]}>
        {archetype === 'SWEETSHOP_BAY' ? (
          /* 蜂蜜公爵 / 佐科专属：多面弧形凸出大玻璃橱窗（Bow Window） + 彩条布艺大遮阳雨棚！ */
          <group>
            <mesh castShadow>
              <cylinderGeometry args={[width * 0.26, width * 0.26, 2.45, 6, 1, false, -Math.PI * 0.5, Math.PI]} />
              <meshStandardMaterial
                map={windowTex}
                emissiveMap={windowTex}
                emissive="#ffca6e"
                emissiveIntensity={2.05}
                roughness={0.18}
                toneMapped={false}
              />
            </mesh>
            {/* 彩色条纹遮阳布雨棚 */}
            <mesh position={[0, 1.48, 0.58]} rotation={[0.42, 0, 0]} castShadow>
              <boxGeometry args={[width * 0.56, 0.14, 1.35]} />
              <meshStandardMaterial map={awningTex ?? undefined} color={awningTex ? '#ffffff' : accentColor} roughness={0.78} />
            </mesh>
            <mesh position={[0, -1.26, 0.35]}>
              <cylinderGeometry args={[width * 0.28, width * 0.28, 0.22, 6, 1, false, -Math.PI * 0.5, Math.PI]} />
              <meshStandardMaterial color={accentColor} roughness={0.75} />
            </mesh>
          </group>
        ) : (
          /* 标准精致凸出木框弓形大橱窗 + 覆雪窗台 */
          <group>
            <mesh castShadow>
              <boxGeometry args={[width * 0.44, 2.35, 0.48]} />
              <meshStandardMaterial color={accentColor} roughness={0.78} />
            </mesh>
            <mesh position={[0, 0, 0.25]}>
              <planeGeometry args={[width * 0.38, 2.04]} />
              <meshStandardMaterial
                map={windowTex}
                emissiveMap={windowTex}
                emissive="#ffbe58"
                emissiveIntensity={1.98}
                roughness={0.18}
                toneMapped={false}
              />
            </mesh>
            <mesh position={[0, -1.22, 0.16]}>
              <boxGeometry args={[width * 0.48, 0.18, 0.65]} />
              <meshStandardMaterial {...timberProps} />
            </mesh>
            <mesh position={[0, 1.32, 0.22]} rotation={[0.26, 0, 0]}>
              <boxGeometry args={[width * 0.52, 0.16, 0.78]} />
              <meshStandardMaterial map={awningTex ?? undefined} color={awningTex ? '#ffffff' : '#dce6f7'} roughness={0.82} />
            </mesh>
          </group>
        )}
        {/* 橱窗上方浓密圣诞松枝红蝴蝶结挂幔！ */}
        <FestiveGarlandSwag width={width * 0.48} position={[0, 1.38, 0.56]} />
      </group>

      {/* 一楼右侧实体店门 + 圣诞花环 + 门廊木柱雨棚（酒馆/邮局专属加成） */}
      <group position={[width * 0.24, 2.1, frontZ1 + 0.08]}>
        <mesh>
          <boxGeometry args={[1.68, 2.4, 0.26]} />
          <meshStandardMaterial color={accentColor} roughness={0.78} />
        </mesh>
        <mesh position={[0, -0.05, 0.1]}>
          <boxGeometry args={[1.34, 2.2, 0.14]} />
          <meshStandardMaterial {...timberProps} />
        </mesh>
        <mesh position={[0, 0.44, 0.18]}>
          <planeGeometry args={[0.76, 0.8]} />
          <meshStandardMaterial
            map={windowTex}
            emissiveMap={windowTex}
            emissive="#ffba52"
            emissiveIntensity={1.65}
            toneMapped={false}
          />
        </mesh>
        {/* 门上立体圣诞花环 + 红丝结 */}
        <mesh position={[0, 0.36, 0.24]}>
          <torusGeometry args={[0.34, 0.09, 8, 16]} />
          <meshStandardMaterial color="#164228" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.04, 0.32]}>
          <boxGeometry args={[0.22, 0.15, 0.08]} />
          <meshStandardMaterial color="#c41e2a" roughness={0.45} />
        </mesh>
        {/* 三把扫帚 / 茶馆专属：深邃木柱门廊雨棚与温暖吊灯 */}
        {archetype === 'TWIN_GABLE_INN' && (
          <group position={[0, 0, 0.72]}>
            <mesh position={[-0.95, -0.1, 0.4]} castShadow>
              <boxGeometry args={[0.2, 2.6, 0.2]} />
              <meshStandardMaterial {...timberProps} />
            </mesh>
            <mesh position={[0.95, -0.1, 0.4]} castShadow>
              <boxGeometry args={[0.2, 2.6, 0.2]} />
              <meshStandardMaterial {...timberProps} />
            </mesh>
            <mesh position={[0, 1.38, 0.1]} rotation={[0.28, 0, 0]} castShadow>
              <boxGeometry args={[2.45, 0.22, 1.6]} />
              <meshStandardMaterial color="#dae6f7" roughness={0.84} />
            </mesh>
            <mesh position={[0, 1.05, 0.36]}>
              <sphereGeometry args={[0.16, 8, 8]} />
              <meshStandardMaterial
                color="#fff3cc"
                emissive="#ffb645"
                emissiveIntensity={3.6}
                toneMapped={false}
              />
            </mesh>
          </group>
        )}
        {/* 门口锻铁壁灯 */}
        <mesh position={[0.98, 0.72, 0.24]}>
          <boxGeometry args={[0.1, 0.1, 0.44]} />
          <meshStandardMaterial color="#161a22" metalness={0.85} roughness={0.45} />
        </mesh>
        <mesh position={[0.98, 0.54, 0.44]}>
          <cylinderGeometry args={[0.14, 0.1, 0.32, 6]} />
          <meshStandardMaterial
            color="#fff2cc"
            emissive="#ffb648"
            emissiveIntensity={3.4}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* 7. 每家店铺独一无二的复古烫金手绘木雕店招（清晰可读，挂载于一二楼之间！） */}
      <group position={[0, 0.92 + floor1H + 0.18, frontZ2 + 0.24]}>
        {/* 深橡木招牌框 */}
        <mesh castShadow>
          <boxGeometry args={[Math.min(width * 0.72, 5.2), 1.28, 0.18]} />
          <meshStandardMaterial {...timberProps} />
        </mesh>
        {/* 复古烫金绘字板（微微受暖光照亮） */}
        <mesh position={[0, 0, 0.1]}>
          <planeGeometry args={[Math.min(width * 0.68, 4.9), 1.1]} />
          <meshStandardMaterial
            map={signTex}
            emissiveMap={signTex}
            emissive="#ffe2a8"
            emissiveIntensity={0.62}
            roughness={0.45}
          />
        </mesh>
      </group>

      {/* 二楼立体凸窗 + 圣诞花环挂幔 */}
      <group position={[0, 0.92 + floor1H + floor2H * 0.56, frontZ2 + 0.18]}>
        <mesh>
          <boxGeometry args={[2.25, 2.02, 0.36]} />
          <meshStandardMaterial {...timberProps} />
        </mesh>
        <mesh position={[0, 0, 0.2]}>
          <planeGeometry args={[1.9, 1.72]} />
          <meshStandardMaterial
            map={windowTex}
            emissiveMap={windowTex}
            emissive="#ffc25e"
            emissiveIntensity={1.8}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[0, -1.04, 0.18]}>
          <boxGeometry args={[2.4, 0.16, 0.52]} />
          <meshStandardMaterial color="#dce6f7" roughness={0.84} />
        </mesh>
        <FestiveGarlandSwag width={2.3} position={[0, -1.08, 0.42]} />
      </group>

      {/* 8. 屋檐暖金圣诞灯串 */}
      {eaveBulbs.map((bp, i) => (
        <mesh key={i} position={bp}>
          <sphereGeometry args={[0.08, 6, 6]} />
          <meshStandardMaterial
            color="#ffefc2"
            emissive="#ffb845"
            emissiveIntensity={3.1}
            toneMapped={false}
          />
        </mesh>
      ))}

      {/* 9. 门前各具特色的圣诞节日与生活气息道具 */}
      <PottedMiniTree position={[-halfW1 + 0.45, 0, frontZ1 + 0.85]} />
      <PottedMiniTree position={[halfW1 - 0.45, 0, frontZ1 + 0.85]} />

      {archetype === 'SWEETSHOP_BAY' && (
        <>
          <GiantCandyCane position={[-halfW1 + 1.15, 0, frontZ1 + 0.72]} rotationY={0.25} />
          <GiantCandyCane position={[halfW1 - 1.15, 0, frontZ1 + 0.72]} rotationY={Math.PI - 0.25} />
        </>
      )}

      {archetype === 'OWL_POST_MANOR' && (
        <BritishRedPostbox position={[halfW1 + 0.35, 0, frontZ1 + 0.95]} />
      )}

      {archetype === 'TWIN_GABLE_INN' && (
        /* 三把扫帚门口成对橡木黄油啤酒桶 */
        <group position={[-halfW1 - 0.15, 0.56, frontZ1 + 0.85]}>
          {[0, 0.88].map((bx, idx) => (
            <group key={idx} position={[bx, 0, idx * 0.25]}>
              <mesh castShadow receiveShadow>
                <cylinderGeometry args={[0.36, 0.4, 1.05, 12]} />
                <meshStandardMaterial {...timberProps} />
              </mesh>
              <mesh position={[0, 0.54, 0]}>
                <cylinderGeometry args={[0.35, 0.37, 0.12, 12]} />
                <meshStandardMaterial color="#dce6f7" roughness={0.85} />
              </mesh>
              <mesh position={[0, 0.22, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.38, 0.025, 6, 14]} />
                <meshStandardMaterial color="#1a1f28" metalness={0.85} roughness={0.45} />
              </mesh>
            </group>
          ))}
        </group>
      )}
    </group>
  );
};
