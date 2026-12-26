import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GlbCharacterModel, hasGlbCharacter } from './glbCharacterLoader';
import {
  getLuluTurnaroundHeadGeo,
  getLuluTurnaroundEyeAnchors,
  getLuluTurnaroundSmileGeo,
  getLuluCoatGeo,
  getLuluFurHemGeo,
  getLuluBeltGeo,
  getLuluScarfCollarGeo,
  getLuluScarfTailGeo,
  getLuluHatConeGeo,
  getLuluHatBrimGeo,
  getPlushSleeveGeo,
  getPlushCuffGeo,
  getPlushPawGeo,
  getPlushLegGeo,
  getLumeiCapeGeo,
  getLumeiCapeHemGeo,
  getLumeiCollarGeo,
  getLumeiSkirtGeo,
  getLumeiBonnetRuffleGeo,
  getLumeiBonnetCapGeo,
  getPlushBowGeo,
  getChiikawaCapeGeo,
  getChiikawaScallopGeo,
  getUsagiEarGeo,
  getBearTorsoGeo,
  getBearHeadGeo,
  getKoriHoodGeo,
  getReindeerAntlerGeo,
  getSumikkoSculptGeo,
} from './sdf/characterMeshes';

export type CharacterId =
  | 'lulu'
  | 'lumei'
  | 'chiikawa'
  | 'hachiware'
  | 'usagi'
  | 'rilakkuma'
  | 'korilakkuma'
  | 'shirokuma'
  | 'penguin'
  | 'tonkatsu'
  | 'neko'
  | 'tokage';

export type CharacterGroup = '噜噜 & 噜妹' | 'Chiikawa 三小只' | '轻松熊 & 熊妹' | '角落生物';

export interface CharacterMeta {
  id: CharacterId;
  name: string;
  group: CharacterGroup;
  accent: string;
  bg: string;
  emoji: string;
}

export const CHARACTER_ROSTER: CharacterMeta[] = [
  { id: 'lulu', name: '噜噜', group: '噜噜 & 噜妹', accent: '#ffb82e', bg: '#7a221c', emoji: '🍊' },
  { id: 'lumei', name: '噜妹', group: '噜噜 & 噜妹', accent: '#ff96b0', bg: '#8a1f36', emoji: '🌱' },
  { id: 'chiikawa', name: '吉伊卡哇', group: 'Chiikawa 三小只', accent: '#fff6f0', bg: '#8f2538', emoji: '🎀' },
  { id: 'hachiware', name: '小八猫', group: 'Chiikawa 三小只', accent: '#75b5d4', bg: '#214563', emoji: '🐱' },
  { id: 'usagi', name: '乌萨奇', group: 'Chiikawa 三小只', accent: '#fae48c', bg: '#6e521b', emoji: '🐰' },
  { id: 'rilakkuma', name: '轻松熊', group: '轻松熊 & 熊妹', accent: '#d89a56', bg: '#5e351c', emoji: '🐻' },
  { id: 'korilakkuma', name: '熊妹', group: '轻松熊 & 熊妹', accent: '#f7d5dc', bg: '#7a2433', emoji: '🦌' },
  { id: 'shirokuma', name: '白熊', group: '角落生物', accent: '#f8e0e6', bg: '#5c3c4b', emoji: '🐻‍❄️' },
  { id: 'penguin', name: '企鹅？', group: '角落生物', accent: '#cde089', bg: '#375229', emoji: '🐧' },
  { id: 'tonkatsu', name: '炸猪排', group: '角落生物', accent: '#d69754', bg: '#5c3a1d', emoji: '🍤' },
  { id: 'neko', name: '猫咪', group: '角落生物', accent: '#f0dfbe', bg: '#5c4b34', emoji: '🐈' },
  { id: 'tokage', name: '蜥蜴', group: '角落生物', accent: '#8ecae6', bg: '#1f4961', emoji: '🦕' },
];

export type CharacterAction =
  | 'idle'
  | 'walk'
  | 'run'
  | 'skate'
  | 'warmHands'
  | 'vendor'
  | 'chat'
  | 'rubHands'
  | 'lookUp'
  | 'wave';

let cachedContactShadowTex: THREE.CanvasTexture | null = null;
function getContactShadowTexture(): THREE.CanvasTexture {
  if (cachedContactShadowTex) return cachedContactShadowTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(10, 18, 36, 0.56)');
  grad.addColorStop(0.55, 'rgba(12, 22, 44, 0.28)');
  grad.addColorStop(1, 'rgba(12, 22, 44, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  cachedContactShadowTex = tex;
  return tex;
}

// ============================================================================
// 1. 程序化高质感布料与针织贴图（圣诞雪花斗篷、条纹针织围巾、粉白波点裹布、面包糠、腮红）
// ============================================================================

let cachedSnowflakeCapeTex: THREE.CanvasTexture | null = null;
function getSnowflakeCapeTexture(): THREE.CanvasTexture {
  if (cachedSnowflakeCapeTex) return cachedSnowflakeCapeTex;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  // 深绒圣诞红毛呢底色（温和耐看不过曝）
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#c21b26');
  grad.addColorStop(0.55, '#b01520');
  grad.addColorStop(1, '#92101a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // 细腻毛呢绒感微颗粒
  for (let i = 0; i < 4200; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,225,220,0.06)' : 'rgba(65,6,12,0.08)';
    ctx.fillRect((i * 113) % 512, (i * 227) % 512, 2, 2);
  }

  // 精致六瓣白色刺绣雪花（匹配镜像圆柱 UV：u=0 正前中，u=0.25 胸前左右侧，u=0.5 侧面，u=1 背后）
  const drawFlake = (cx: number, cy: number, r: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = 'rgba(255,250,245,0.95)';
    ctx.lineWidth = Math.max(2.6, r * 0.11);
    ctx.lineCap = 'round';
    for (let a = 0; a < 6; a++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -r);
      ctx.moveTo(0, -r * 0.52);
      ctx.lineTo(-r * 0.3, -r * 0.78);
      ctx.moveTo(0, -r * 0.52);
      ctx.lineTo(r * 0.3, -r * 0.78);
      ctx.stroke();
    }
    ctx.restore();
  };

  // u=0.20 与 u=0.40 刚好落在斗篷前胸左右与侧身最醒目处（完全复刻参考图 4）
  drawFlake(102, 275, 36);
  drawFlake(218, 295, 32);
  drawFlake(340, 265, 34);
  drawFlake(446, 290, 30);
  drawFlake(160, 175, 22);
  drawFlake(285, 185, 24);
  drawFlake(405, 175, 22);

  // 柔白针织小雪点
  ctx.fillStyle = 'rgba(255,250,245,0.82)';
  [
    [52, 220], [150, 355], [272, 365], [385, 350], [478, 225],
    [82, 160], [225, 150], [345, 145], [462, 375],
  ].forEach(([x, y]) => {
    ctx.beginPath();
    ctx.arc(x, y, 5.5, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  cachedSnowflakeCapeTex = tex;
  return tex;
}

let cachedStripedScarfTex: THREE.CanvasTexture | null = null;
function getStripedScarfTexture(): THREE.CanvasTexture {
  if (cachedStripedScarfTex) return cachedStripedScarfTex;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const bands = [
    { h: 52, col: '#22753b' },
    { h: 58, col: '#c41a24' },
    { h: 48, col: '#f7f1e8' },
    { h: 52, col: '#c41a24' },
    { h: 46, col: '#22753b' },
  ];
  let y = 0;
  for (const b of bands) {
    ctx.fillStyle = b.col;
    ctx.fillRect(0, y, 256, b.h);
    y += b.h;
  }
  // 柔软针织罗纹纹理
  for (let x = 0; x < 256; x += 6) {
    ctx.fillStyle = x % 12 === 0 ? 'rgba(255,255,255,0.09)' : 'rgba(20,10,10,0.08)';
    ctx.fillRect(x, 0, 3, 256);
  }
  for (let row = 0; row < 256; row += 8) {
    ctx.fillStyle = 'rgba(0,0,0,0.04)';
    ctx.fillRect(0, row, 256, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  cachedStripedScarfTex = tex;
  return tex;
}

let cachedPolkaFuroshikiTex: THREE.CanvasTexture | null = null;
function getPolkaFuroshikiTexture(): THREE.CanvasTexture {
  if (cachedPolkaFuroshikiTex) return cachedPolkaFuroshikiTex;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f5a8ba';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#fff5f7';
  for (let y = 16; y < 256; y += 36) {
    for (let x = 16; x < 256; x += 36) {
      const ox = (Math.floor(y / 36) % 2) * 18;
      ctx.beginPath();
      ctx.arc((x + ox) % 256, y, 7.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  cachedPolkaFuroshikiTex = tex;
  return tex;
}

let cachedTonkatsuTex: THREE.CanvasTexture | null = null;
function getTonkatsuTexture(): THREE.CanvasTexture {
  if (cachedTonkatsuTex) return cachedTonkatsuTex;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#cc8d4b';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const x = (i * 53 + 17) % 256;
    const y = (i * 97 + 29) % 256;
    ctx.fillStyle = i % 3 === 0 ? '#e3a968' : i % 3 === 1 ? '#b07032' : '#d89b59';
    ctx.beginPath();
    ctx.ellipse(x, y, 3.2, 2.0, (i % 6) * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  cachedTonkatsuTex = tex;
  return tex;
}

let cachedHatchBlushTex: THREE.CanvasTexture | null = null;
function getHatchBlushTexture(): THREE.CanvasTexture {
  if (cachedHatchBlushTex) return cachedHatchBlushTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 80;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 80);
  const grad = ctx.createRadialGradient(64, 40, 8, 64, 40, 54);
  grad.addColorStop(0, 'rgba(247, 152, 176, 0.92)');
  grad.addColorStop(0.72, 'rgba(247, 152, 176, 0.72)');
  grad.addColorStop(1, 'rgba(247, 152, 176, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(64, 40, 56, 32, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(130, 56, 72, 0.78)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  [-26, -10, 6, 22].forEach((ox) => {
    ctx.beginPath();
    ctx.moveTo(64 + ox - 5, 52);
    ctx.lineTo(64 + ox + 5, 28);
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedHatchBlushTex = tex;
  return tex;
}

// ============================================================================
// 3. 通用 SDF 雕塑小件：蓬松圣诞蝴蝶结 + 金铃铛、饱满小橘子
// ============================================================================

const RibbonBowWithBell = ({
  scale = 1,
  color = '#c71822',
  hasBell = true,
}: {
  scale?: number;
  color?: string;
  hasBell?: boolean;
}) => {
  const bowGeo = useMemo(() => getPlushBowGeo(), []);
  return (
    <group scale={[scale, scale, scale]}>
      <mesh geometry={bowGeo} castShadow>
        <meshPhysicalMaterial
          color={color}
          vertexColors
          roughness={0.78}
          sheen={0.75}
          sheenRoughness={0.55}
          sheenColor="#ff9ba2"
        />
      </mesh>
      {hasBell && (
        <group position={[0, -0.072, 0.044]}>
          <mesh castShadow>
            <sphereGeometry args={[0.052, 16, 14]} />
            <meshStandardMaterial
              color="#f8cb46"
              metalness={0.82}
              roughness={0.2}
              emissive="#7a4c08"
              emissiveIntensity={0.22}
            />
          </mesh>
          <mesh position={[0, -0.025, 0.04]}>
            <boxGeometry args={[0.052, 0.012, 0.02]} />
            <meshStandardMaterial color="#593608" roughness={0.5} />
          </mesh>
        </group>
      )}
    </group>
  );
};

const TangerineTopper = ({ withSprouts = false }: { withSprouts?: boolean }) => (
  <group>
    {/* 饱满微扁小橘子本体（带微妙绒果光泽） */}
    <mesh scale={[1.18, 0.82, 1.12]} castShadow>
      <sphereGeometry args={[0.105, 20, 18]} />
      <meshPhysicalMaterial
        color="#ff8a12"
        roughness={0.48}
        metalness={0.02}
        sheen={0.45}
        sheenRoughness={0.6}
        sheenColor="#ffd28a"
      />
    </mesh>
    {withSprouts ? (
      <group position={[0, 0.088, 0]}>
        <mesh position={[0, 0.025, 0]}>
          <cylinderGeometry args={[0.012, 0.015, 0.065, 8]} />
          <meshStandardMaterial color="#5ab835" roughness={0.58} />
        </mesh>
        <mesh position={[-0.06, 0.078, 0]} rotation={[0.1, 0, 0.56]} scale={[1.45, 0.62, 0.44]}>
          <sphereGeometry args={[0.054, 14, 12]} />
          <meshPhysicalMaterial color="#76cc38" roughness={0.46} sheen={0.35} sheenColor="#d4ff9c" />
        </mesh>
        <mesh position={[0.06, 0.084, 0]} rotation={[-0.08, 0, -0.52]} scale={[1.48, 0.64, 0.44]}>
          <sphereGeometry args={[0.056, 14, 12]} />
          <meshPhysicalMaterial color="#83d642" roughness={0.46} sheen={0.35} sheenColor="#d4ff9c" />
        </mesh>
      </group>
    ) : (
      <mesh position={[0, 0.088, 0]}>
        <cylinderGeometry args={[0.012, 0.022, 0.032, 8]} />
        <meshStandardMaterial color="#3c9c2e" roughness={0.6} />
      </mesh>
    )}
  </group>
);

// ============================================================================
// 4. 噜噜 (Lulu) & 噜妹 (Lumei) — 开源 SDF 有机雕塑毛绒躯体 + 精确零变形正脸 + 天鹅绒毛感
// ============================================================================

const LuluOrLumeiModel = ({
  isLumei,
  leftArmRef,
  rightArmRef,
  leftLegRef,
  rightLegRef,
  headRef,
  eyesRef,
}: {
  isLumei: boolean;
  leftArmRef: React.RefObject<THREE.Group>;
  rightArmRef: React.RefObject<THREE.Group>;
  leftLegRef: React.RefObject<THREE.Group>;
  rightLegRef: React.RefObject<THREE.Group>;
  headRef: React.RefObject<THREE.Group>;
  eyesRef: React.RefObject<THREE.Group>;
}) => {
  const headGeo = useMemo(() => getLuluTurnaroundHeadGeo(), []);
  const smileGeo = useMemo(() => getLuluTurnaroundSmileGeo(), []);
  const eyeTransforms = useMemo(() => getLuluTurnaroundEyeAnchors(), []);
  const snowflakeTex = useMemo(() => getSnowflakeCapeTexture(), []);
  const scarfTex = useMemo(() => getStripedScarfTexture(), []);

  // MIT SDF Surface Nets 雕塑网格（严格匹配四视图宽脸矮胖身材）
  const legGeo = useMemo(() => getPlushLegGeo(), []);
  const sleeveGeo = useMemo(() => getPlushSleeveGeo(), []);
  const cuffGeo = useMemo(() => getPlushCuffGeo(), []);
  const pawGeo = useMemo(() => getPlushPawGeo(), []);

  const luluCoatGeo = useMemo(() => (!isLumei ? getLuluCoatGeo() : null), [isLumei]);
  const luluFurHemGeo = useMemo(() => (!isLumei ? getLuluFurHemGeo() : null), [isLumei]);
  const luluBeltGeo = useMemo(() => (!isLumei ? getLuluBeltGeo() : null), [isLumei]);
  const luluScarfCollarGeo = useMemo(() => (!isLumei ? getLuluScarfCollarGeo() : null), [isLumei]);
  const luluScarfTailGeo = useMemo(() => (!isLumei ? getLuluScarfTailGeo() : null), [isLumei]);
  const luluHatConeGeo = useMemo(() => (!isLumei ? getLuluHatConeGeo() : null), [isLumei]);
  const luluHatBrimGeo = useMemo(() => (!isLumei ? getLuluHatBrimGeo() : null), [isLumei]);

  const lumeiCapeGeo = useMemo(() => (isLumei ? getLumeiCapeGeo() : null), [isLumei]);
  const lumeiCapeHemGeo = useMemo(() => (isLumei ? getLumeiCapeHemGeo() : null), [isLumei]);
  const lumeiCollarGeo = useMemo(() => (isLumei ? getLumeiCollarGeo() : null), [isLumei]);
  const lumeiSkirtGeo = useMemo(() => (isLumei ? getLumeiSkirtGeo() : null), [isLumei]);
  const lumeiRuffleGeo = useMemo(() => (isLumei ? getLumeiBonnetRuffleGeo() : null), [isLumei]);
  const lumeiCapGeo = useMemo(() => (isLumei ? getLumeiBonnetCapGeo() : null), [isLumei]);

  return (
    <group>
      {/* 宽距矮短平底 SDF 小短腿（完全匹配四视图稳重站姿与双腿间距） */}
      <group ref={leftLegRef} position={[-0.19, 0.175, 0]}>
        <mesh geometry={legGeo} castShadow receiveShadow>
          <meshPhysicalMaterial
            color="#ffd438"
            vertexColors
            roughness={0.85}
            sheen={0.65}
            sheenRoughness={0.65}
            sheenColor="#fff1c0"
          />
        </mesh>
      </group>
      <group ref={rightLegRef} position={[0.19, 0.175, 0]}>
        <mesh geometry={legGeo} castShadow receiveShadow>
          <meshPhysicalMaterial
            color="#ffd438"
            vertexColors
            roughness={0.85}
            sheen={0.65}
            sheenRoughness={0.65}
            sheenColor="#fff1c0"
          />
        </mesh>
      </group>

      {/* 矮胖 Q 萌身体与专属圣诞装扮（严格对齐四视图躯干身高与宽厚比例） */}
      {isLumei && lumeiCapeGeo && lumeiCapeHemGeo && lumeiCollarGeo && lumeiSkirtGeo ? (
        <group key="lumei-body">
          {/* 柔和百褶小红内裙 */}
          <mesh geometry={lumeiSkirtGeo} castShadow receiveShadow>
            <meshPhysicalMaterial
              color="#b81722"
              vertexColors
              roughness={0.88}
              sheen={0.7}
              sheenRoughness={0.6}
              sheenColor="#ff9fa8"
            />
          </mesh>
          {/* 钟形垂褶红色雪花圣诞小斗篷 */}
          <mesh geometry={lumeiCapeGeo} castShadow receiveShadow>
            <meshPhysicalMaterial
              color="#ffffff"
              map={snowflakeTex}
              vertexColors
              roughness={0.9}
              metalness={0}
              sheen={0.72}
              sheenRoughness={0.62}
              sheenColor="#ffadb6"
            />
          </mesh>
          {/* 斗篷下摆云朵白毛绒滚边 */}
          <mesh geometry={lumeiCapeHemGeo} castShadow receiveShadow>
            <meshPhysicalMaterial
              color="#ede7df"
              vertexColors
              roughness={0.95}
              sheen={0.8}
              sheenRoughness={0.7}
              sheenColor="#ffffff"
            />
          </mesh>
          {/* 斗篷领口云朵白毛绒 */}
          <mesh geometry={lumeiCollarGeo} castShadow>
            <meshPhysicalMaterial
              color="#ede7df"
              vertexColors
              roughness={0.95}
              sheen={0.8}
              sheenRoughness={0.7}
              sheenColor="#ffffff"
            />
          </mesh>
          {/* 胸前两颗蓬松小白毛球 */}
          <mesh position={[-0.092, 0.34, 0.43]} castShadow>
            <sphereGeometry args={[0.064, 16, 14]} />
            <meshPhysicalMaterial color="#efeae2" roughness={0.95} sheen={0.85} sheenColor="#ffffff" />
          </mesh>
          <mesh position={[0.092, 0.34, 0.43]} castShadow>
            <sphereGeometry args={[0.064, 16, 14]} />
            <meshPhysicalMaterial color="#efeae2" roughness={0.95} sheen={0.85} sheenColor="#ffffff" />
          </mesh>
          {/* 领口 SDF 蓬松大红蝴蝶结 + 金色圣诞铃铛 */}
          <group position={[0, 0.54, 0.33]}>
            <RibbonBowWithBell scale={1.12} color="#c91622" hasBell={true} />
          </group>
        </group>
      ) : (
        luluCoatGeo &&
        luluFurHemGeo &&
        luluBeltGeo &&
        luluScarfCollarGeo &&
        luluScarfTailGeo && (
          <group key="lulu-body">
            {/* 噜噜矮胖圆润红绒圣诞大衣 */}
            <mesh geometry={luluCoatGeo} castShadow receiveShadow>
              <meshPhysicalMaterial
                color="#bd1722"
                vertexColors
                roughness={0.88}
                sheen={0.75}
                sheenRoughness={0.62}
                sheenColor="#ff9fa8"
              />
            </mesh>
            {/* 下摆云朵白毛绒滚边 */}
            <mesh geometry={luluFurHemGeo} castShadow receiveShadow>
              <meshPhysicalMaterial
                color="#ede7df"
                vertexColors
                roughness={0.95}
                sheen={0.82}
                sheenRoughness={0.7}
                sheenColor="#ffffff"
              />
            </mesh>
            {/* 贴合矮胖圆肚皮的柔软黑皮带 + 金方扣 */}
            <mesh geometry={luluBeltGeo} castShadow>
              <meshStandardMaterial color="#2a211e" vertexColors roughness={0.55} />
            </mesh>
            <group position={[0, 0.285, 0.415]}>
              <mesh castShadow>
                <boxGeometry args={[0.145, 0.112, 0.036]} />
                <meshStandardMaterial color="#f5c63d" metalness={0.82} roughness={0.2} />
              </mesh>
              <mesh position={[0, 0, 0.01]}>
                <boxGeometry args={[0.08, 0.058, 0.032]} />
                <meshStandardMaterial color="#2a211e" roughness={0.55} />
              </mesh>
            </group>
            {/* 胸口蓬松白色小毛球扣 */}
            <mesh position={[0, 0.41, 0.388]}>
              <sphereGeometry args={[0.054, 14, 14]} />
              <meshPhysicalMaterial color="#efeae2" roughness={0.95} sheen={0.85} sheenColor="#ffffff" />
            </mesh>
            {/* SDF 雕塑厚实红白绿条纹针织围巾 */}
            <mesh geometry={luluScarfCollarGeo} castShadow>
              <meshPhysicalMaterial
                color="#ffffff"
                map={scarfTex}
                vertexColors
                roughness={0.92}
                sheen={0.68}
                sheenRoughness={0.7}
                sheenColor="#ffeae8"
              />
            </mesh>
            <mesh geometry={luluScarfTailGeo} castShadow>
              <meshPhysicalMaterial
                color="#ffffff"
                map={scarfTex}
                vertexColors
                roughness={0.92}
                sheen={0.68}
                sheenRoughness={0.7}
                sheenColor="#ffeae8"
              />
            </mesh>
            {/* 围巾旁的圣诞冬青叶 + 红浆果 + 金铃铛 */}
            <group position={[0.14, 0.50, 0.365]}>
              <mesh position={[-0.048, 0.025, 0]} rotation={[0, 0, 0.45]} scale={[1.35, 0.65, 0.35]}>
                <sphereGeometry args={[0.044, 12, 10]} />
                <meshStandardMaterial color="#2c8a3a" roughness={0.6} />
              </mesh>
              <mesh position={[0.01, -0.038, 0.024]}>
                <sphereGeometry args={[0.05, 14, 14]} />
                <meshStandardMaterial color="#f6c744" metalness={0.82} roughness={0.2} />
              </mesh>
              <mesh position={[0.028, 0.03, 0.022]}>
                <sphereGeometry args={[0.022, 10, 10]} />
                <meshStandardMaterial color="#d91c24" roughness={0.38} />
              </mesh>
            </group>
          </group>
        )
      )}

      {/* 左臂（对齐四视图微向外下垂的矮短肉嘟嘟双臂） */}
      <group ref={leftArmRef} position={[-0.33, 0.48, 0.03]}>
        {!isLumei && (
          <>
            <mesh geometry={sleeveGeo} castShadow>
              <meshPhysicalMaterial
                color="#bd1722"
                vertexColors
                roughness={0.88}
                sheen={0.72}
                sheenColor="#ff9fa8"
              />
            </mesh>
            <mesh geometry={cuffGeo} position={[-0.118, -0.108, 0.042]} rotation={[0.12, 0.3, 0.62]}>
              <meshPhysicalMaterial
                color="#ede7df"
                vertexColors
                roughness={0.95}
                sheen={0.8}
                sheenColor="#ffffff"
              />
            </mesh>
          </>
        )}
        <mesh
          geometry={pawGeo}
          position={isLumei ? [-0.14, -0.17, 0.04] : [-0.165, -0.155, 0.06]}
          rotation={[0, 0.18, 0.3]}
          castShadow
        >
          <meshPhysicalMaterial
            color="#ffd438"
            vertexColors
            roughness={0.84}
            sheen={0.68}
            sheenColor="#fff2c2"
          />
        </mesh>
      </group>

      {/* 右臂（镜像） */}
      <group ref={rightArmRef} position={[0.33, 0.48, 0.03]}>
        {!isLumei && (
          <>
            <mesh geometry={sleeveGeo} scale={[-1, 1, 1]} castShadow>
              <meshPhysicalMaterial
                color="#bd1722"
                vertexColors
                roughness={0.88}
                sheen={0.72}
                sheenColor="#ff9fa8"
              />
            </mesh>
            <mesh geometry={cuffGeo} position={[0.118, -0.108, 0.042]} rotation={[0.12, -0.3, -0.62]}>
              <meshPhysicalMaterial
                color="#ede7df"
                vertexColors
                roughness={0.95}
                sheen={0.8}
                sheenColor="#ffffff"
              />
            </mesh>
          </>
        )}
        <mesh
          geometry={pawGeo}
          position={isLumei ? [0.14, -0.17, 0.04] : [0.165, -0.155, 0.06]}
          scale={[-1, 1, 1]}
          rotation={[0, -0.18, -0.3]}
          castShadow
        >
          <meshPhysicalMaterial
            color="#ffd438"
            vertexColors
            roughness={0.84}
            sheen={0.68}
            sheenColor="#fff2c2"
          />
        </mesh>
      </group>

      {/* 头部（严格四视图宽润下颌 + 前凸大橘吻 + 清晰黄橘分界 + 稳坐短躯干正上方） */}
      <group ref={headRef} position={[0, 0.875, 0.015]}>
        <mesh geometry={headGeo} castShadow receiveShadow>
          <meshPhysicalMaterial
            vertexColors
            roughness={0.86}
            metalness={0.0}
            sheen={0.68}
            sheenRoughness={0.64}
            sheenColor="#fff2c4"
          />
        </mesh>

        {/* 左耳与右耳（对齐四视图顶部微外倾小肉耳） */}
        <group position={[-0.315, 0.255, -0.025]} rotation={[0, 0, 0.52]}>
          <mesh scale={[0.92, 1.08, 0.65]} castShadow>
            <sphereGeometry args={[0.078, 16, 14]} />
            <meshPhysicalMaterial color="#ffe042" roughness={0.86} sheen={0.65} sheenColor="#fff2c2" />
          </mesh>
          <mesh position={[0, -0.005, 0.032]} scale={[0.58, 0.62, 0.38]}>
            <sphereGeometry args={[0.056, 12, 10]} />
            <meshStandardMaterial color="#f5a524" roughness={0.88} />
          </mesh>
        </group>
        {isLumei && (
          <group position={[0.315, 0.255, -0.025]} rotation={[0, 0, -0.52]}>
            <mesh scale={[0.92, 1.08, 0.65]} castShadow>
              <sphereGeometry args={[0.078, 16, 14]} />
              <meshPhysicalMaterial color="#ffe042" roughness={0.86} sheen={0.65} sheenColor="#fff2c2" />
            </mesh>
            <mesh position={[0, -0.005, 0.032]} scale={[0.58, 0.62, 0.38]}>
              <sphereGeometry args={[0.056, 12, 10]} />
              <meshStandardMaterial color="#f5a524" roughness={0.88} />
            </mesh>
          </group>
        )}

        {/* 双眼组（射线精确贴合橘吻正上方额坡，外侧亮白眼白+漆黑圆瞳+原地眨眼） */}
        <group ref={eyesRef} position={[0, eyeTransforms.left.pos[1], 0]}>
          {([
            { side: -1 as const, tr: eyeTransforms.left },
            { side: 1 as const, tr: eyeTransforms.right },
          ]).map(({ side, tr }) => (
            <group key={side} position={[tr.pos[0], tr.pos[1] - eyeTransforms.left.pos[1], tr.pos[2]]} rotation={tr.rot}>
              {/* 清晰明亮白眼眶底（复刻四视图标志性外侧亮白眼白） */}
              <mesh position={[side * 0.011, -0.004, -0.003]} scale={[1.08, 1.06, 0.44]}>
                <sphereGeometry args={[0.068, 18, 16]} />
                <meshStandardMaterial color="#faf8f2" roughness={0.28} />
              </mesh>
              {/* 漆黑清澈主瞳仁 */}
              <mesh position={[0, 0, 0.005]} scale={[0.92, 1.02, 0.5]}>
                <sphereGeometry args={[0.062, 22, 18]} />
                <meshPhysicalMaterial color="#101218" roughness={0.05} clearcoat={1} clearcoatRoughness={0.04} />
              </mesh>
              {/* 左上主高光 + 右下星芒副高光 */}
              <mesh position={[-0.019, 0.022, 0.035]}>
                <sphereGeometry args={[0.017, 10, 10]} />
                <meshBasicMaterial color="#ffffff" toneMapped={false} />
              </mesh>
              <mesh position={[0.015, -0.016, 0.033]}>
                <sphereGeometry args={[0.0075, 8, 8]} />
                <meshBasicMaterial color="#ffffff" toneMapped={false} />
              </mesh>
              {/* 噜妹专属 3 根俏皮翘睫毛 */}
              {isLumei && (
                <group>
                  {[0, 1, 2].map((li) => {
                    const a = side * (0.34 + li * 0.28);
                    const lx = Math.sin(a) * 0.074;
                    const ly = Math.cos(a) * 0.074;
                    return (
                      <mesh key={li} position={[lx, ly, 0.012]} rotation={[0, 0, -a * 1.1]}>
                        <capsuleGeometry args={[0.0045, 0.026, 4, 6]} />
                        <meshStandardMaterial color="#1d1414" roughness={0.4} />
                      </mesh>
                    );
                  })}
                </group>
              )}
            </group>
          ))}
        </group>

        {/* 精准贴合四视图前凸大橘吻表面的 3D 微笑弧线 */}
        <mesh geometry={smileGeo}>
          <meshStandardMaterial color="#a83c0c" roughness={0.55} />
        </mesh>

        {/* 头饰：噜妹贴合宽下颌的 SDF 蕾丝花边帽 + 双芽橘子 / 噜噜 SDF 弯垂圣诞帽 + 小橘子 */}
        {isLumei && lumeiRuffleGeo && lumeiCapGeo ? (
          <group key="lumei-hat">
            <mesh geometry={lumeiRuffleGeo} castShadow receiveShadow>
              <meshPhysicalMaterial
                color="#efeae2"
                vertexColors
                roughness={0.95}
                sheen={0.85}
                sheenRoughness={0.7}
                sheenColor="#ffffff"
              />
            </mesh>
            <mesh geometry={lumeiCapGeo} castShadow>
              <meshPhysicalMaterial
                color="#ffffff"
                map={snowflakeTex}
                vertexColors
                roughness={0.9}
                sheen={0.72}
                sheenColor="#ffadb6"
              />
            </mesh>
            <group position={[0.285, 0.275, 0.175]} rotation={[0.1, 0.28, -0.45]}>
              <RibbonBowWithBell scale={0.82} color="#bd1620" hasBell={true} />
            </group>
            <group position={[0, 0.448, 0.03]}>
              <TangerineTopper withSprouts={true} />
            </group>
          </group>
        ) : (
          luluHatConeGeo &&
          luluHatBrimGeo && (
            <group key="lulu-hat" position={[0.025, 0.305, -0.045]} rotation={[-0.04, 0, -0.16]}>
              <mesh geometry={luluHatBrimGeo} castShadow receiveShadow>
                <meshPhysicalMaterial
                  color="#efeae2"
                  vertexColors
                  roughness={0.95}
                  sheen={0.82}
                  sheenRoughness={0.7}
                  sheenColor="#ffffff"
                />
              </mesh>
              <mesh geometry={luluHatConeGeo} position={[0.035, 0, -0.02]} castShadow>
                <meshPhysicalMaterial
                  color="#b81620"
                  vertexColors
                  roughness={0.88}
                  sheen={0.74}
                  sheenRoughness={0.62}
                  sheenColor="#ff9fa8"
                />
              </mesh>
              <mesh position={[0.44, 0.055, 0.01]} castShadow>
                <sphereGeometry args={[0.098, 16, 14]} />
                <meshPhysicalMaterial color="#efeae2" roughness={0.95} sheen={0.85} sheenColor="#ffffff" />
              </mesh>
              {/* 帽檐正上方清晰露出的标志性小橘子（参考图 1） */}
              <group position={[-0.075, 0.145, 0.195]} rotation={[0.08, 0, 0.16]}>
                <TangerineTopper withSprouts={false} />
              </group>
            </group>
          )
        )}
      </group>
    </group>
  );
};

// ============================================================================
// 5. Chiikawa 三小只（SDF 钟形波浪圣诞斗篷 + 软萌圆脸 + 天鹅绒毛感 + 眨眼）
// ============================================================================

const ChiikawaTrioModel = ({
  variant,
  leftArmRef,
  rightArmRef,
  leftLegRef,
  rightLegRef,
  headRef,
  eyesRef,
}: {
  variant: 'chiikawa' | 'hachiware' | 'usagi';
  leftArmRef: React.RefObject<THREE.Group>;
  rightArmRef: React.RefObject<THREE.Group>;
  leftLegRef: React.RefObject<THREE.Group>;
  rightLegRef: React.RefObject<THREE.Group>;
  headRef: React.RefObject<THREE.Group>;
  eyesRef: React.RefObject<THREE.Group>;
}) => {
  const blushTex = useMemo(() => getHatchBlushTexture(), []);
  const capeGeo = useMemo(() => getChiikawaCapeGeo(), []);
  const scallopGeo = useMemo(() => getChiikawaScallopGeo(), []);
  const headGeo = useMemo(() => getBearHeadGeo(), []);
  const usagiEarGeo = useMemo(() => (variant === 'usagi' ? getUsagiEarGeo() : null), [variant]);
  const legGeo = useMemo(() => getPlushLegGeo(), []);
  const bodyColor = variant === 'usagi' ? '#fcf0b6' : '#fffdf8';

  return (
    <group>
      {/* 肉嘟嘟短腿 */}
      <group ref={leftLegRef} position={[-0.13, 0.21, 0]}>
        <mesh geometry={legGeo} scale={[0.82, 0.78, 0.85]} castShadow>
          <meshPhysicalMaterial color={bodyColor} vertexColors roughness={0.86} sheen={0.65} sheenColor="#ffffff" />
        </mesh>
      </group>
      <group ref={rightLegRef} position={[0.13, 0.21, 0]}>
        <mesh geometry={legGeo} scale={[0.82, 0.78, 0.85]} castShadow>
          <meshPhysicalMaterial color={bodyColor} vertexColors roughness={0.86} sheen={0.65} sheenColor="#ffffff" />
        </mesh>
      </group>

      {/* 小圆尾巴 */}
      <mesh position={[0, 0.30, -0.39]}>
        <sphereGeometry args={[variant === 'usagi' ? 0.088 : 0.064, 12, 12]} />
        <meshPhysicalMaterial
          color={variant === 'hachiware' ? '#5e92ad' : '#ffffff'}
          roughness={0.92}
          sheen={0.7}
          sheenColor="#ffffff"
        />
      </mesh>

      {/* SDF 雕塑钟形垂褶红斗篷 + 连续波浪白花边 */}
      <mesh geometry={capeGeo} castShadow receiveShadow>
        <meshPhysicalMaterial
          color="#d94048"
          vertexColors
          roughness={0.86}
          sheen={0.74}
          sheenRoughness={0.62}
          sheenColor="#ffadb6"
        />
      </mesh>
      <mesh geometry={scallopGeo} castShadow>
        <meshPhysicalMaterial
          color="#f2ede6"
          vertexColors
          roughness={0.95}
          sheen={0.82}
          sheenColor="#ffffff"
        />
      </mesh>

      {/* 领口 SDF 蝴蝶结 + 金色小星星 */}
      <group position={[0, 0.65, 0.30]}>
        <RibbonBowWithBell scale={0.94} color="#9c323c" hasBell={false} />
        <mesh position={[0, 0.005, 0.05]} rotation={[0, 0, Math.PI / 4]}>
          <octahedronGeometry args={[0.056, 0]} />
          <meshStandardMaterial
            color="#ffe072"
            emissive="#d99a1e"
            emissiveIntensity={0.4}
            metalness={0.55}
            roughness={0.28}
          />
        </mesh>
      </group>

      {/* 软萌小短手 */}
      <group ref={leftArmRef} position={[-0.31, 0.56, 0.06]}>
        <mesh position={[-0.07, -0.06, 0.04]} scale={[1.15, 0.85, 0.9]}>
          <sphereGeometry args={[0.084, 14, 12]} />
          <meshPhysicalMaterial color={bodyColor} roughness={0.86} sheen={0.65} sheenColor="#ffffff" />
        </mesh>
      </group>
      <group ref={rightArmRef} position={[0.31, 0.56, 0.06]}>
        <mesh position={[0.07, -0.06, 0.04]} scale={[1.15, 0.85, 0.9]}>
          <sphereGeometry args={[0.084, 14, 12]} />
          <meshPhysicalMaterial color={bodyColor} roughness={0.86} sheen={0.65} sheenColor="#ffffff" />
        </mesh>
        {variant === 'usagi' && (
          <group position={[0.11, 0.02, 0.14]}>
            <mesh>
              <cylinderGeometry args={[0.055, 0.055, 0.022, 10]} />
              <meshStandardMaterial color="#9e363c" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0.08, 0]}>
              <cylinderGeometry args={[0.026, 0.028, 0.14, 10]} />
              <meshStandardMaterial color="#fffcf2" roughness={0.7} />
            </mesh>
            <mesh position={[0, 0.18, 0]}>
              <coneGeometry args={[0.028, 0.085, 8]} />
              <meshStandardMaterial color="#fff3b0" emissive="#ff9f2e" emissiveIntensity={2.0} toneMapped={false} />
            </mesh>
          </group>
        )}
      </group>

      {/* SDF 鼓颊圆滚滚大萌头 */}
      <group ref={headRef} position={[0, 0.96, 0.02]}>
        <mesh geometry={headGeo} scale={[0.96, 1.03, 0.98]} castShadow receiveShadow>
          <meshPhysicalMaterial
            color={bodyColor}
            vertexColors
            roughness={0.86}
            sheen={0.7}
            sheenRoughness={0.65}
            sheenColor="#ffffff"
          />
        </mesh>

        {variant === 'chiikawa' && (
          <>
            <mesh position={[-0.25, 0.30, 0]} scale={[1, 1.05, 0.72]}>
              <sphereGeometry args={[0.082, 14, 12]} />
              <meshPhysicalMaterial color="#fffdf8" roughness={0.86} sheen={0.65} sheenColor="#ffffff" />
            </mesh>
            <mesh position={[0.25, 0.30, 0]} scale={[1, 1.05, 0.72]}>
              <sphereGeometry args={[0.082, 14, 12]} />
              <meshPhysicalMaterial color="#fffdf8" roughness={0.86} sheen={0.65} sheenColor="#ffffff" />
            </mesh>
            <mesh position={[0, 0.38, -0.01]} scale={[1.22, 0.56, 1.15]}>
              <sphereGeometry args={[0.175, 18, 12]} />
              <meshPhysicalMaterial color="#d94048" roughness={0.82} sheen={0.7} sheenColor="#ffadb6" />
            </mesh>
          </>
        )}

        {variant === 'hachiware' && (
          <>
            <mesh position={[-0.14, 0.22, 0.02]} rotation={[0.1, 0.15, 0.34]} scale={[0.92, 0.72, 0.92]}>
              <sphereGeometry args={[0.27, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
              <meshPhysicalMaterial color="#5e93ae" roughness={0.84} sheen={0.65} sheenColor="#cde8f7" />
            </mesh>
            <mesh position={[0.14, 0.22, 0.02]} rotation={[0.1, -0.15, -0.34]} scale={[0.92, 0.72, 0.92]}>
              <sphereGeometry args={[0.27, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
              <meshPhysicalMaterial color="#5e93ae" roughness={0.84} sheen={0.65} sheenColor="#cde8f7" />
            </mesh>
            <mesh position={[0, 0.15, -0.06]} scale={[1.06, 0.96, 0.95]}>
              <sphereGeometry args={[0.375, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
              <meshPhysicalMaterial color="#5e93ae" roughness={0.84} sheen={0.65} sheenColor="#cde8f7" />
            </mesh>
            <mesh position={[-0.24, 0.35, 0.02]} rotation={[0.05, 0, 0.36]}>
              <coneGeometry args={[0.105, 0.22, 14]} />
              <meshPhysicalMaterial color="#5e93ae" roughness={0.84} sheen={0.65} sheenColor="#cde8f7" />
            </mesh>
            <mesh position={[0.24, 0.35, 0.02]} rotation={[0.05, 0, -0.36]}>
              <coneGeometry args={[0.105, 0.22, 14]} />
              <meshPhysicalMaterial color="#5e93ae" roughness={0.84} sheen={0.65} sheenColor="#cde8f7" />
            </mesh>
            <mesh position={[0.22, 0.33, 0.02]} rotation={[0, 0, -0.48]} scale={[1.1, 0.58, 1.05]}>
              <sphereGeometry args={[0.155, 16, 12]} />
              <meshPhysicalMaterial color="#d94048" roughness={0.82} sheen={0.7} sheenColor="#ffadb6" />
            </mesh>
          </>
        )}

        {variant === 'usagi' && usagiEarGeo && (
          <>
            {/* SDF 雕塑柔和微弯长兔耳 */}
            <mesh geometry={usagiEarGeo} position={[-0.14, 0.32, 0]} scale={[-1, 1, 1]} rotation={[0, 0, 0.12]} castShadow>
              <meshPhysicalMaterial color="#fcf0b6" vertexColors roughness={0.86} sheen={0.68} sheenColor="#fffbe0" />
            </mesh>
            <mesh geometry={usagiEarGeo} position={[0.16, 0.32, 0]} rotation={[0, 0, -0.22]} castShadow>
              <meshPhysicalMaterial color="#fcf0b6" vertexColors roughness={0.86} sheen={0.68} sheenColor="#fffbe0" />
            </mesh>
            <mesh position={[-0.08, 0.37, 0.02]} rotation={[0.06, 0, 0.22]} scale={[1.15, 0.55, 1.1]}>
              <sphereGeometry args={[0.165, 16, 12]} />
              <meshPhysicalMaterial color="#d94048" roughness={0.82} sheen={0.7} sheenColor="#ffadb6" />
            </mesh>
          </>
        )}

        {/* 亮晶晶大眼（含原地自然眨眼） */}
        <group ref={eyesRef} position={[0, 0.04, 0]}>
          {[-1, 1].map((side) => (
            <group key={side} position={[side * 0.135, 0, 0.348]} rotation={[0, side * 0.3, 0]}>
              <mesh scale={[0.92, 1.04, 0.45]}>
                <sphereGeometry args={[0.048, 16, 14]} />
                <meshPhysicalMaterial color="#362422" roughness={0.08} clearcoat={1} />
              </mesh>
              <mesh position={[-0.012, 0.016, 0.022]}>
                <sphereGeometry args={[0.013, 8, 8]} />
                <meshBasicMaterial color="#ffffff" toneMapped={false} />
              </mesh>
              <mesh position={[0.004, -0.018, 0.022]} scale={[1.4, 0.55, 0.5]}>
                <sphereGeometry args={[0.013, 8, 8]} />
                <meshBasicMaterial color="#ffffff" toneMapped={false} />
              </mesh>
              <mesh position={[0, 0.072, 0.005]} rotation={[0, 0, side * -0.15]}>
                <capsuleGeometry args={[0.005, 0.03, 4, 6]} />
                <meshStandardMaterial color="#4a312c" roughness={0.7} />
              </mesh>
            </group>
          ))}
        </group>

        {/* 斜线粉腮红 */}
        <mesh position={[-0.24, -0.045, 0.318]} rotation={[0.04, -0.56, 0]}>
          <planeGeometry args={[0.145, 0.09]} />
          <meshBasicMaterial map={blushTex} transparent depthWrite={false} />
        </mesh>
        <mesh position={[0.24, -0.045, 0.318]} rotation={[0.04, 0.56, 0]}>
          <planeGeometry args={[0.145, 0.09]} />
          <meshBasicMaterial map={blushTex} transparent depthWrite={false} />
        </mesh>

        {/* 小巧 ω 猫咪笑嘴 */}
        <group position={[0, -0.045, 0.368]}>
          <mesh position={[-0.022, 0, 0]} rotation={[0, 0, Math.PI]}>
            <torusGeometry args={[0.022, 0.0065, 6, 12, Math.PI]} />
            <meshStandardMaterial color="#3b2622" roughness={0.6} />
          </mesh>
          <mesh position={[0.022, 0, 0]} rotation={[0, 0, Math.PI]}>
            <torusGeometry args={[0.022, 0.0065, 6, 12, Math.PI]} />
            <meshStandardMaterial color="#3b2622" roughness={0.6} />
          </mesh>
          <mesh position={[0, -0.032, -0.004]} scale={[0.8, 1.1, 0.5]}>
            <sphereGeometry args={[0.026, 10, 10]} />
            <meshStandardMaterial color="#e87a8c" roughness={0.65} />
          </mesh>
        </group>
      </group>
    </group>
  );
};

// ============================================================================
// 6. 轻松熊 & 熊妹（SDF 圆润熊身 + 宽颊软萌熊头 + 熊妹驯鹿帽与鹿角 + 轻松熊弯圣诞帽）
// ============================================================================

const RilakkumaPairModel = ({
  isKori,
  leftArmRef,
  rightArmRef,
  leftLegRef,
  rightLegRef,
  headRef,
  eyesRef,
}: {
  isKori: boolean;
  leftArmRef: React.RefObject<THREE.Group>;
  rightArmRef: React.RefObject<THREE.Group>;
  leftLegRef: React.RefObject<THREE.Group>;
  rightLegRef: React.RefObject<THREE.Group>;
  headRef: React.RefObject<THREE.Group>;
  eyesRef: React.RefObject<THREE.Group>;
}) => {
  const furColor = isKori ? '#fbf4e4' : '#c68848';
  const sheenTint = isKori ? '#ffffff' : '#f7d29c';
  const earInnerColor = isKori ? '#f5b2c2' : '#f6e484';

  const torsoGeo = useMemo(() => getBearTorsoGeo(), []);
  const headGeo = useMemo(() => getBearHeadGeo(), []);
  const legGeo = useMemo(() => getPlushLegGeo(), []);
  const capeGeo = useMemo(() => (isKori ? getChiikawaCapeGeo() : null), [isKori]);
  const capeHemGeo = useMemo(() => (isKori ? getLumeiCapeHemGeo() : null), [isKori]);
  const koriHoodGeo = useMemo(() => (isKori ? getKoriHoodGeo() : null), [isKori]);
  const antlerGeo = useMemo(() => (isKori ? getReindeerAntlerGeo() : null), [isKori]);
  const hatConeGeo = useMemo(() => (!isKori ? getLuluHatConeGeo() : null), [isKori]);
  const hatBrimGeo = useMemo(() => (!isKori ? getLuluHatBrimGeo() : null), [isKori]);
  const scarfCollarGeo = useMemo(() => (!isKori ? getLuluScarfCollarGeo() : null), [isKori]);
  const scarfTailGeo = useMemo(() => (!isKori ? getLuluScarfTailGeo() : null), [isKori]);

  return (
    <group>
      {/* 肉嘟嘟熊腿 */}
      <group ref={leftLegRef} position={[-0.145, 0.22, 0]}>
        <mesh geometry={legGeo} scale={[0.92, 0.86, 0.92]} castShadow>
          <meshPhysicalMaterial color={furColor} vertexColors roughness={0.86} sheen={0.7} sheenColor={sheenTint} />
        </mesh>
      </group>
      <group ref={rightLegRef} position={[0.145, 0.22, 0]}>
        <mesh geometry={legGeo} scale={[0.92, 0.86, 0.92]} castShadow>
          <meshPhysicalMaterial color={furColor} vertexColors roughness={0.86} sheen={0.7} sheenColor={sheenTint} />
        </mesh>
      </group>

      {/* SDF 圆润梨肚毛绒熊躯干 */}
      <mesh geometry={torsoGeo} castShadow receiveShadow>
        <meshPhysicalMaterial
          color={furColor}
          vertexColors
          roughness={0.86}
          sheen={0.72}
          sheenRoughness={0.65}
          sheenColor={sheenTint}
        />
      </mesh>

      {!isKori && scarfCollarGeo && scarfTailGeo ? (
        <>
          <mesh position={[0, 0.44, 0.285]} scale={[0.85, 0.95, 0.45]}>
            <sphereGeometry args={[0.20, 16, 14]} />
            <meshPhysicalMaterial color="#f8e69a" roughness={0.88} sheen={0.65} sheenColor="#fffce0" />
          </mesh>
          {/* 背后标志性金属小拉链 */}
          <mesh position={[0, 0.50, -0.34]}>
            <boxGeometry args={[0.026, 0.24, 0.02]} />
            <meshStandardMaterial color="#d4c7a8" metalness={0.5} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.60, -0.355]}>
            <boxGeometry args={[0.048, 0.068, 0.024]} />
            <meshStandardMaterial color="#e8c866" metalness={0.75} roughness={0.28} />
          </mesh>
          {/* SDF 柔顺针织红围巾（偏移对齐轻松熊颈部） */}
          <mesh geometry={scarfCollarGeo} scale={[0.92, 0.92, 0.92]} position={[0, 0.18, 0]} castShadow>
            <meshPhysicalMaterial color="#d44340" vertexColors roughness={0.92} sheen={0.7} sheenColor="#ffaba8" />
          </mesh>
          <mesh geometry={scarfTailGeo} scale={[0.9, 0.9, 0.9]} position={[0, 0.18, 0]} castShadow>
            <meshPhysicalMaterial color="#d44340" vertexColors roughness={0.92} sheen={0.7} sheenColor="#ffaba8" />
          </mesh>
        </>
      ) : (
        capeGeo &&
        capeHemGeo && (
          <>
            {/* 熊妹 SDF 钟形红斗篷 + 云朵毛边 + 红蝴蝶结 + 标志性红纽扣 */}
            <mesh geometry={capeGeo} scale={[0.96, 0.96, 0.96]} position={[0, 0.04, 0]} castShadow receiveShadow>
              <meshPhysicalMaterial color="#d64642" vertexColors roughness={0.86} sheen={0.74} sheenColor="#ffadb6" />
            </mesh>
            <mesh geometry={capeHemGeo} scale={[0.92, 0.92, 0.92]} position={[0, 0.07, 0]} castShadow>
              <meshPhysicalMaterial color="#f2ede6" vertexColors roughness={0.95} sheen={0.82} sheenColor="#ffffff" />
            </mesh>
            <group position={[0, 0.65, 0.295]}>
              <RibbonBowWithBell scale={0.9} color="#cf3232" hasBell={false} />
            </group>
            <mesh position={[-0.075, 0.55, 0.34]}>
              <sphereGeometry args={[0.054, 12, 12]} />
              <meshPhysicalMaterial color="#f5f0e8" roughness={0.95} sheen={0.8} sheenColor="#ffffff" />
            </mesh>
            <mesh position={[0.075, 0.55, 0.34]}>
              <sphereGeometry args={[0.054, 12, 12]} />
              <meshPhysicalMaterial color="#f5f0e8" roughness={0.95} sheen={0.8} sheenColor="#ffffff" />
            </mesh>
            <mesh position={[0, 0.45, 0.375]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.052, 0.052, 0.024, 16]} />
              <meshStandardMaterial color="#d4352c" roughness={0.42} />
            </mesh>
          </>
        )
      )}

      {/* 双臂 */}
      <group ref={leftArmRef} position={[-0.31, 0.58, 0.04]}>
        <mesh position={[-0.06, -0.09, 0.04]} rotation={[0.1, 0, 0.45]} scale={[0.88, 1.25, 0.88]} castShadow>
          <sphereGeometry args={[0.102, 14, 12]} />
          <meshPhysicalMaterial color={furColor} roughness={0.86} sheen={0.7} sheenColor={sheenTint} />
        </mesh>
      </group>
      <group ref={rightArmRef} position={[0.31, 0.58, 0.04]}>
        <mesh position={[0.06, -0.09, 0.04]} rotation={[0.1, 0, -0.45]} scale={[0.88, 1.25, 0.88]} castShadow>
          <sphereGeometry args={[0.102, 14, 12]} />
          <meshPhysicalMaterial color={furColor} roughness={0.86} sheen={0.7} sheenColor={sheenTint} />
        </mesh>
      </group>

      {/* SDF 雕塑宽颊软糯小熊头 */}
      <group ref={headRef} position={[0, 1.03, 0.02]}>
        <mesh geometry={headGeo} castShadow receiveShadow>
          <meshPhysicalMaterial
            color={furColor}
            vertexColors
            roughness={0.86}
            sheen={0.72}
            sheenRoughness={0.65}
            sheenColor={sheenTint}
          />
        </mesh>

        {/* 圆圆双耳 + 黄/粉内耳 */}
        {[-1, 1].map((side) => (
          <group key={side} position={[side * 0.33, 0.26, 0]} rotation={[0, 0, -side * 0.38]}>
            <mesh scale={[1, 1, 0.62]} castShadow>
              <sphereGeometry args={[0.122, 16, 14]} />
              <meshPhysicalMaterial color={furColor} roughness={0.86} sheen={0.7} sheenColor={sheenTint} />
            </mesh>
            <mesh position={[0, 0, 0.048]} scale={[0.64, 0.64, 0.35]}>
              <sphereGeometry args={[0.11, 14, 12]} />
              <meshStandardMaterial color={earInnerColor} roughness={0.88} />
            </mesh>
          </group>
        ))}

        {/* 宽距深棕 3D 圆豆眼（含原地眨眼） */}
        <group ref={eyesRef} position={[0, 0.02, 0]}>
          {[-1, 1].map((side) => (
            <mesh key={side} position={[side * 0.165, 0, 0.355]} scale={[1, 1, 0.62]}>
              <sphereGeometry args={[0.036, 14, 12]} />
              <meshPhysicalMaterial color="#3c2314" roughness={0.12} clearcoat={0.85} />
            </mesh>
          ))}
        </group>

        {/* 奶白椭圆嘴套 + 深棕三角鼻与倒 Y 笑嘴 */}
        <mesh position={[0, -0.04, 0.362]} scale={[1.25, 0.92, 0.45]}>
          <sphereGeometry args={[0.095, 18, 14]} />
          <meshPhysicalMaterial color="#fffcf5" roughness={0.9} sheen={0.6} sheenColor="#ffffff" />
        </mesh>
        <mesh position={[0, -0.012, 0.402]} scale={[1.25, 0.85, 0.65]}>
          <sphereGeometry args={[0.026, 10, 10]} />
          <meshStandardMaterial color="#3c2314" roughness={0.45} />
        </mesh>
        <mesh position={[-0.022, -0.048, 0.40]} rotation={[0, 0, -0.62]}>
          <capsuleGeometry args={[0.007, 0.042, 4, 6]} />
          <meshStandardMaterial color="#3c2314" roughness={0.5} />
        </mesh>
        <mesh position={[0.022, -0.048, 0.40]} rotation={[0, 0, 0.62]}>
          <capsuleGeometry args={[0.007, 0.042, 4, 6]} />
          <meshStandardMaterial color="#3c2314" roughness={0.5} />
        </mesh>

        {/* 暖粉腮红 */}
        <mesh position={[-0.24, -0.06, 0.32]} scale={[1.2, 0.72, 0.25]}>
          <sphereGeometry args={[0.055, 10, 8]} />
          <meshBasicMaterial color="#f2a2a8" transparent opacity={0.45} depthWrite={false} />
        </mesh>
        <mesh position={[0.24, -0.06, 0.32]} scale={[1.2, 0.72, 0.25]}>
          <sphereGeometry args={[0.055, 10, 8]} />
          <meshBasicMaterial color="#f2a2a8" transparent opacity={0.45} depthWrite={false} />
        </mesh>

        {/* 头饰：轻松熊 SDF 弯垂圣诞帽 / 熊妹 SDF 驯鹿白毛兜帽 + 分叉鹿角 */}
        {!isKori && hatConeGeo && hatBrimGeo ? (
          <group position={[-0.12, 0.275, 0.01]} rotation={[0.04, 0, 0.36]} scale={[-0.76, 0.76, 0.76]}>
            <mesh geometry={hatBrimGeo} castShadow>
              <meshPhysicalMaterial color="#f2ede6" vertexColors roughness={0.95} sheen={0.82} sheenColor="#ffffff" />
            </mesh>
            <mesh geometry={hatConeGeo} castShadow>
              <meshPhysicalMaterial color="#d44440" vertexColors roughness={0.88} sheen={0.72} sheenColor="#ffaba8" />
            </mesh>
            <mesh position={[0.405, 0.055, 0.025]}>
              <sphereGeometry args={[0.095, 14, 12]} />
              <meshPhysicalMaterial color="#f2ede6" roughness={0.95} sheen={0.85} sheenColor="#ffffff" />
            </mesh>
          </group>
        ) : (
          koriHoodGeo &&
          antlerGeo && (
            <group>
              <mesh geometry={koriHoodGeo} castShadow receiveShadow>
                <meshPhysicalMaterial color="#f4efe8" vertexColors roughness={0.95} sheen={0.82} sheenColor="#ffffff" />
              </mesh>
              <mesh position={[0, 0.375, 0.22]}>
                <sphereGeometry args={[0.048, 14, 12]} />
                <meshStandardMaterial color="#d92e28" roughness={0.32} emissive="#660c08" emissiveIntensity={0.22} />
              </mesh>
              <mesh geometry={antlerGeo} position={[-0.16, 0.36, 0.02]} scale={[-1, 1, 1]} rotation={[0, 0, 0.22]} castShadow>
                <meshPhysicalMaterial color="#96633d" vertexColors roughness={0.88} sheen={0.55} sheenColor="#d9b08c" />
              </mesh>
              <mesh geometry={antlerGeo} position={[0.16, 0.36, 0.02]} rotation={[0, 0, -0.22]} castShadow>
                <meshPhysicalMaterial color="#96633d" vertexColors roughness={0.88} sheen={0.55} sheenColor="#d9b08c" />
              </mesh>
            </group>
          )
        )}
      </group>
    </group>
  );
};

// ============================================================================
// 7. 角落生物五小只（SDF 超软糯团子 + 绒毛天鹅绒质感 + 眨眼 + 弯垂迷你圣诞帽）
// ============================================================================

const SumikkoModel = ({
  variant,
  leftArmRef,
  rightArmRef,
  eyesRef,
}: {
  variant: 'shirokuma' | 'penguin' | 'tonkatsu' | 'neko' | 'tokage';
  leftArmRef: React.RefObject<THREE.Group>;
  rightArmRef: React.RefObject<THREE.Group>;
  eyesRef: React.RefObject<THREE.Group>;
}) => {
  const bodyGeo = useMemo(() => getSumikkoSculptGeo(), []);
  const hatConeGeo = useMemo(() => getLuluHatConeGeo(), []);
  const hatBrimGeo = useMemo(() => getLuluHatBrimGeo(), []);
  const polkaTex = useMemo(() => getPolkaFuroshikiTexture(), []);
  const tonkatsuTex = useMemo(() => getTonkatsuTexture(), []);
  const furoshikiGeo = useMemo(() => (variant === 'shirokuma' ? getChiikawaCapeGeo() : null), [variant]);

  const bodyColors: Record<typeof variant, string> = {
    shirokuma: '#fcf9f2',
    penguin: '#cde38c',
    tonkatsu: '#cf914e',
    neko: '#f8f0da',
    tokage: '#8cc6e6',
  };
  const baseCol = bodyColors[variant];

  return (
    <group scale={[1.18, 1.18, 1.18]}>
      {/* SDF 软糯麻薯团子主身 */}
      <mesh geometry={bodyGeo} castShadow receiveShadow>
        {variant === 'tonkatsu' ? (
          <meshPhysicalMaterial
            color="#ffffff"
            map={tonkatsuTex}
            vertexColors
            roughness={0.92}
            sheen={0.55}
            sheenColor="#f5cfa0"
          />
        ) : (
          <meshPhysicalMaterial
            color={baseCol}
            vertexColors
            roughness={0.88}
            sheen={0.72}
            sheenRoughness={0.65}
            sheenColor="#ffffff"
          />
        )}
      </mesh>

      {/* 小短圆手 */}
      <group ref={leftArmRef} position={[-0.38, 0.45, 0.13]}>
        <mesh scale={[1.15, 0.8, 0.88]}>
          <sphereGeometry args={[0.078, 12, 10]} />
          <meshPhysicalMaterial color={baseCol} roughness={0.88} sheen={0.68} sheenColor="#ffffff" />
        </mesh>
      </group>
      <group ref={rightArmRef} position={[0.38, 0.45, 0.13]}>
        <mesh scale={[1.15, 0.8, 0.88]}>
          <sphereGeometry args={[0.078, 12, 10]} />
          <meshPhysicalMaterial color={baseCol} roughness={0.88} sheen={0.68} sheenColor="#ffffff" />
        </mesh>
      </group>

      {/* 极简萌系圆豆眼（含原地眨眼）+ 柔和腮红 */}
      <group ref={eyesRef} position={[0, 0.66, 0]}>
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * 0.125, 0, 0.365]} scale={[1, 1, 0.6]}>
            <sphereGeometry args={[0.029, 12, 10]} />
            <meshPhysicalMaterial color="#2b201c" roughness={0.12} clearcoat={0.8} />
          </mesh>
        ))}
      </group>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.215, 0.595, 0.355]} scale={[1.15, 0.68, 0.25]}>
          <sphereGeometry args={[0.044, 10, 8]} />
          <meshBasicMaterial color="#f5a2b2" transparent opacity={0.48} depthWrite={false} />
        </mesh>
      ))}

      {variant === 'shirokuma' && furoshikiGeo && (
        <>
          <mesh position={[-0.22, 0.94, 0.02]} scale={[1, 0.95, 0.7]}>
            <sphereGeometry args={[0.088, 12, 10]} />
            <meshPhysicalMaterial color="#fcf9f2" roughness={0.88} sheen={0.7} sheenColor="#ffffff" />
          </mesh>
          <mesh position={[0.22, 0.94, 0.02]} scale={[1, 0.95, 0.7]}>
            <sphereGeometry args={[0.088, 12, 10]} />
            <meshPhysicalMaterial color="#fcf9f2" roughness={0.88} sheen={0.7} sheenColor="#ffffff" />
          </mesh>
          {/* SDF 褶皱粉白波点小裹布披肩 */}
          <mesh geometry={furoshikiGeo} scale={[1.05, 0.72, 1.05]} position={[0, 0.08, 0]} castShadow>
            <meshPhysicalMaterial color="#ffffff" map={polkaTex} vertexColors roughness={0.86} sheen={0.65} sheenColor="#fff0f4" />
          </mesh>
          <mesh position={[0, 0.51, 0.39]} scale={[1.3, 0.7, 0.65]}>
            <sphereGeometry args={[0.062, 10, 10]} />
            <meshPhysicalMaterial color="#ffffff" map={polkaTex} roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.615, 0.39]} scale={[1.1, 0.75, 0.55]}>
            <sphereGeometry args={[0.024, 10, 8]} />
            <meshStandardMaterial color="#3b2b25" roughness={0.5} />
          </mesh>
        </>
      )}

      {variant === 'penguin' && (
        <>
          <mesh position={[0, 0.615, 0.398]} scale={[1.25, 0.72, 0.85]}>
            <sphereGeometry args={[0.036, 10, 10]} />
            <meshStandardMaterial color="#f5a133" roughness={0.52} />
          </mesh>
          <mesh position={[-0.14, 0.06, 0.14]} scale={[1.1, 0.5, 1.35]}>
            <sphereGeometry args={[0.075, 10, 8]} />
            <meshStandardMaterial color="#f5a133" roughness={0.6} />
          </mesh>
          <mesh position={[0.14, 0.06, 0.14]} scale={[1.1, 0.5, 1.35]}>
            <sphereGeometry args={[0.075, 10, 8]} />
            <meshStandardMaterial color="#f5a133" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.50, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.385, 0.048, 12, 24]} />
            <meshPhysicalMaterial color="#d4353c" roughness={0.92} sheen={0.7} sheenColor="#ffaba8" />
          </mesh>
        </>
      )}

      {variant === 'tonkatsu' && (
        <>
          <mesh position={[0, 0.625, 0.39]} scale={[1.15, 0.95, 0.62]}>
            <sphereGeometry args={[0.046, 12, 10]} />
            <meshPhysicalMaterial color="#f49ca8" roughness={0.72} sheen={0.5} sheenColor="#ffe0e5" />
          </mesh>
          <mesh position={[0, 0.49, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.388, 0.046, 12, 24]} />
            <meshPhysicalMaterial color="#2a7a42" roughness={0.92} sheen={0.65} sheenColor="#a5e8b8" />
          </mesh>
        </>
      )}

      {variant === 'neko' && (
        <>
          <mesh position={[-0.21, 0.94, 0.02]} rotation={[0, 0, 0.25]}>
            <coneGeometry args={[0.088, 0.18, 12]} />
            <meshPhysicalMaterial color="#d6a76c" roughness={0.86} sheen={0.65} sheenColor="#fff0d8" />
          </mesh>
          <mesh position={[0.21, 0.94, 0.02]} rotation={[0, 0, -0.25]}>
            <coneGeometry args={[0.088, 0.18, 12]} />
            <meshPhysicalMaterial color="#9da1a8" roughness={0.86} sheen={0.65} sheenColor="#e8eaee" />
          </mesh>
          <mesh position={[-0.25, 0.52, 0.26]} scale={[0.9, 1.1, 0.45]}>
            <sphereGeometry args={[0.14, 12, 10]} />
            <meshPhysicalMaterial color="#d6a76c" roughness={0.88} sheen={0.6} sheenColor="#fff0d8" />
          </mesh>
          <mesh position={[0.26, 0.44, 0.24]} scale={[0.9, 1.0, 0.45]}>
            <sphereGeometry args={[0.13, 12, 10]} />
            <meshPhysicalMaterial color="#a6aab0" roughness={0.88} sheen={0.6} sheenColor="#e8eaee" />
          </mesh>
          {[-1, 1].map((side) => (
            <group key={side} position={[side * 0.265, 0.59, 0.31]} rotation={[0, side * 0.55, 0]}>
              <mesh position={[0, 0.022, 0]} rotation={[0, 0, Math.PI / 2 + side * 0.1]}>
                <capsuleGeometry args={[0.004, 0.075, 4, 6]} />
                <meshStandardMaterial color="#4a3830" roughness={0.6} />
              </mesh>
              <mesh position={[0, -0.018, 0]} rotation={[0, 0, Math.PI / 2 - side * 0.1]}>
                <capsuleGeometry args={[0.004, 0.075, 4, 6]} />
                <meshStandardMaterial color="#4a3830" roughness={0.6} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 0.48, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.388, 0.044, 12, 24]} />
            <meshPhysicalMaterial color="#c92832" roughness={0.92} sheen={0.7} sheenColor="#ffaba8" />
          </mesh>
        </>
      )}

      {variant === 'tokage' && (
        <>
          <mesh position={[0, 0.42, 0.32]} scale={[0.88, 1.05, 0.45]}>
            <sphereGeometry args={[0.25, 16, 14]} />
            <meshPhysicalMaterial color="#fcf9f0" roughness={0.9} sheen={0.65} sheenColor="#ffffff" />
          </mesh>
          {[0.76, 0.58, 0.40].map((fy, idx) => (
            <mesh key={idx} position={[0, fy, -0.39]} scale={[0.45, 0.9, 1.05]}>
              <sphereGeometry args={[0.068, 10, 8]} />
              <meshPhysicalMaterial color="#589cc4" roughness={0.82} sheen={0.55} sheenColor="#c8ecff" />
            </mesh>
          ))}
          <mesh position={[0, 0.20, -0.46]} rotation={[-0.3, 0, 0]} scale={[0.75, 0.72, 1.45]}>
            <sphereGeometry args={[0.12, 12, 10]} />
            <meshPhysicalMaterial color="#8cc6e6" roughness={0.86} sheen={0.65} sheenColor="#d8f2ff" />
          </mesh>
          <mesh position={[0, 0.50, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.385, 0.044, 12, 24]} />
            <meshPhysicalMaterial color="#f6e7c8" roughness={0.92} sheen={0.65} sheenColor="#ffffff" />
          </mesh>
        </>
      )}

      {/* SDF 弯垂迷你圣诞小红帽 */}
      <group position={[0.04, 0.97, 0.02]} rotation={[0.05, 0, -0.18]} scale={[0.48, 0.48, 0.48]}>
        <mesh geometry={hatBrimGeo} castShadow>
          <meshPhysicalMaterial color="#f2ede6" vertexColors roughness={0.95} sheen={0.8} sheenColor="#ffffff" />
        </mesh>
        <mesh geometry={hatConeGeo} castShadow>
          <meshPhysicalMaterial color="#c91d26" vertexColors roughness={0.88} sheen={0.72} sheenColor="#ffaba8" />
        </mesh>
        <mesh position={[0.405, 0.055, 0.025]}>
          <sphereGeometry args={[0.098, 12, 10]} />
          <meshPhysicalMaterial color="#f2ede6" roughness={0.95} sheen={0.85} sheenColor="#ffffff" />
        </mesh>
      </group>
    </group>
  );
};

// ============================================================================
// 8. 统一萌系 3D 角色组件（弹性体积守恒挤压拉伸 + 次级滞后歪头 + 周期眨眼 + 欢快摇摆步态）
// ============================================================================

export const CuteCharacterFigure = ({
  characterId,
  action = 'idle',
  phase = 0,
  scale = 1,
  withLantern = false,
  isMovingRef,
  isRunningRef,
}: {
  characterId: CharacterId;
  action?: CharacterAction;
  phase?: number;
  scale?: number;
  withLantern?: boolean;
  isMovingRef?: React.MutableRefObject<boolean>;
  isRunningRef?: React.MutableRefObject<boolean>;
}) => {
  const bodyRef = useRef<THREE.Group>(null);
  const shadowRef = useRef<THREE.Mesh>(null);
  const headRef = useRef<THREE.Group>(null);
  const eyesRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const shadowTex = useMemo(() => getContactShadowTexture(), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const effectiveAction: CharacterAction = isMovingRef
      ? isMovingRef.current
        ? isRunningRef?.current
          ? 'run'
          : 'walk'
        : 'idle'
      : action;

    // 1. 自然随机相位眨眼（每 4.2 秒轻快眨眼一次，立刻摆脱玩偶僵硬感）
    if (eyesRef.current) {
      const blinkCycle = (t + phase * 1.73) % 4.2;
      let eyeSy = 1;
      if (blinkCycle < 0.14) {
        const u = blinkCycle / 0.14;
        eyeSy = 1 - Math.sin(u * Math.PI) * 0.9;
      }
      eyesRef.current.scale.y = eyeSy;
    }

    // 2. 分层程序化动作（呼吸缩放、小碎步弹性起跳 + 左右压重心侧倾 + 扭腰微摆 + 丰富生活微表情！）
    let liftY = 0;
    if (effectiveAction === 'walk' || effectiveAction === 'run') {
      const isRun = effectiveAction === 'run';
      const freq = isRun ? 10.6 : 6.8;
      const amp = isRun ? 0.56 : 0.36;
      const stride = Math.sin(t * freq + phase);
      const strideLag = Math.sin(t * freq + phase - 0.55);
      const hop = Math.abs(stride);
      const squashY = 1 + (hop - 0.42) * (isRun ? 0.16 : 0.1);
      const squashXZ = 1 / Math.sqrt(Math.max(0.75, squashY));
      liftY = hop * (isRun ? 0.16 : 0.09);

      if (bodyRef.current) {
        bodyRef.current.position.y = THREE.MathUtils.damp(bodyRef.current.position.y, liftY, 16, dt);
        bodyRef.current.scale.set(squashXZ, squashY, squashXZ);
        bodyRef.current.rotation.z = stride * (isRun ? 0.13 : 0.092);
        bodyRef.current.rotation.x = THREE.MathUtils.damp(
          bodyRef.current.rotation.x,
          isRun ? 0.13 + hop * 0.045 : 0.055 + hop * 0.025,
          12,
          dt
        );
        bodyRef.current.rotation.y = strideLag * (isRun ? 0.11 : 0.075);
      }
      if (leftLegRef.current) leftLegRef.current.rotation.x = stride * amp;
      if (rightLegRef.current) rightLegRef.current.rotation.x = -stride * amp;
      if (leftArmRef.current) {
        leftArmRef.current.rotation.x = -stride * amp * 0.78;
        leftArmRef.current.rotation.z = 0.14 + Math.max(0, -stride) * 0.18;
      }
      if (rightArmRef.current) {
        rightArmRef.current.rotation.x = withLantern ? -0.4 + stride * 0.12 : stride * amp * 0.78;
        rightArmRef.current.rotation.z = -0.14 - Math.max(0, stride) * 0.18;
      }
      if (headRef.current) {
        headRef.current.rotation.y = Math.sin(t * 1.3 + phase) * 0.14;
        headRef.current.rotation.z = -strideLag * (isRun ? 0.085 : 0.06);
        headRef.current.rotation.x = -0.04 + strideLag * 0.035;
      }
    } else if (effectiveAction === 'skate') {
      const glide = Math.sin(t * 2.6 + phase * 2.0);
      const glideLag = Math.sin(t * 2.6 + phase * 2.0 - 0.5);
      const sy = 1 + Math.abs(glide) * 0.06;
      const sxz = 1 / Math.sqrt(sy);
      liftY = Math.abs(glide) * 0.048;
      if (bodyRef.current) {
        bodyRef.current.position.y = liftY;
        bodyRef.current.scale.set(sxz, sy, sxz);
        bodyRef.current.rotation.z = glide * 0.13;
        bodyRef.current.rotation.x = 0.06;
        bodyRef.current.rotation.y = glideLag * 0.09;
      }
      if (leftLegRef.current) leftLegRef.current.rotation.x = glide * 0.45;
      if (rightLegRef.current) rightLegRef.current.rotation.x = -glide * 0.45;
      if (leftArmRef.current) {
        leftArmRef.current.rotation.z = 0.34 + Math.abs(glide) * 0.18;
        leftArmRef.current.rotation.x = -glide * 0.32;
      }
      if (rightArmRef.current) {
        rightArmRef.current.rotation.z = -0.34 - Math.abs(glide) * 0.18;
        rightArmRef.current.rotation.x = glide * 0.32;
      }
      if (headRef.current) {
        headRef.current.rotation.y = glideLag * 0.22;
        headRef.current.rotation.z = -glideLag * 0.07;
      }
    } else if (effectiveAction === 'warmHands' || effectiveAction === 'rubHands') {
      const isRub = effectiveAction === 'rubHands';
      const sway = Math.sin(t * (isRub ? 5.2 : 2.2) + phase);
      const shiver = isRub ? Math.sin(t * 14.5 + phase) * 0.025 : 0;
      const sy = 1 + Math.sin(t * (isRub ? 6.5 : 4.4) + phase) * 0.032;
      const sxz = 1 / Math.sqrt(sy);
      liftY = Math.abs(sway) * (isRub ? 0.045 : 0.028);
      if (bodyRef.current) {
        bodyRef.current.position.y = liftY;
        bodyRef.current.scale.set(sxz, sy, sxz);
        bodyRef.current.rotation.z = sway * (isRub ? 0.068 : 0.048) + shiver;
        bodyRef.current.rotation.x = isRub ? 0.09 + Math.abs(sway) * 0.03 : 0.05;
        bodyRef.current.rotation.y = shiver * 1.4;
      }
      if (leftArmRef.current) leftArmRef.current.rotation.x = -0.72 + sway * 0.12;
      if (rightArmRef.current) rightArmRef.current.rotation.x = -0.72 - sway * 0.12;
      if (headRef.current) {
        headRef.current.rotation.y = Math.sin(t * 0.95 + phase) * 0.26;
        headRef.current.rotation.z = -sway * 0.055;
        headRef.current.rotation.x = -0.05;
      }
    } else if (effectiveAction === 'chat') {
      // 围树聊天节奏点头 + 开心小晃 + 偶发激动小蹦跳
      const talkCycle = (t * 0.65 + phase) % 3.2;
      const isSpeaking = talkCycle < 1.5;
      const nod = isSpeaking ? Math.sin(t * 7.8 + phase) * 0.075 : Math.sin(t * 1.8 + phase) * 0.02;
      const hop = isSpeaking ? Math.max(0, Math.sin(t * 5.2 + phase)) * 0.042 : 0;
      const sy = 1 + (isSpeaking ? Math.sin(t * 7.8 + phase) * 0.038 : Math.sin(t * 2.1 + phase) * 0.022);
      const sxz = 1 / Math.sqrt(sy);
      liftY = hop;
      if (bodyRef.current) {
        bodyRef.current.position.y = liftY;
        bodyRef.current.scale.set(sxz, sy, sxz);
        bodyRef.current.rotation.x = nod;
        bodyRef.current.rotation.z = Math.sin(t * 2.6 + phase) * (isSpeaking ? 0.068 : 0.032);
        bodyRef.current.rotation.y = Math.sin(t * 1.4 + phase) * 0.12;
      }
    } else if (effectiveAction === 'lookUp') {
      // 站在小桥或湖畔仰望星空与烟花：微微后仰 + 陶醉慢摇
      const breath = Math.sin(t * 1.7 + phase);
      const sy = 1 + breath * 0.026;
      const sxz = 1 / Math.sqrt(sy);
      liftY = Math.max(0, breath) * 0.015;
      if (bodyRef.current) {
        bodyRef.current.position.y = liftY;
        bodyRef.current.scale.set(sxz, sy, sxz);
        bodyRef.current.rotation.x = THREE.MathUtils.damp(bodyRef.current.rotation.x, -0.17 + breath * 0.025, 5, dt);
        bodyRef.current.rotation.z = Math.sin(t * 0.9 + phase) * 0.04;
        bodyRef.current.rotation.y = Math.sin(t * 0.55 + phase) * 0.18;
      }
    } else if (effectiveAction === 'wave') {
      // 见玩家走近时开心点头打招呼
      const cheer = Math.sin(t * 6.4 + phase);
      const sy = 1 + cheer * 0.055;
      const sxz = 1 / Math.sqrt(sy);
      liftY = Math.abs(cheer) * 0.07;
      if (bodyRef.current) {
        bodyRef.current.position.y = liftY;
        bodyRef.current.scale.set(sxz, sy, sxz);
        bodyRef.current.rotation.z = cheer * 0.088;
        bodyRef.current.rotation.x = Math.sin(t * 6.4 + phase) * 0.05;
        bodyRef.current.rotation.y = Math.sin(t * 3.2 + phase) * 0.08;
      }
    } else if (effectiveAction === 'vendor') {
      const wave = Math.sin(t * 3.1 + phase);
      const sy = 1 + wave * 0.028;
      const sxz = 1 / Math.sqrt(sy);
      liftY = Math.abs(wave) * 0.03;
      if (bodyRef.current) {
        bodyRef.current.position.y = liftY;
        bodyRef.current.scale.set(sxz, sy, sxz);
        bodyRef.current.rotation.z = wave * 0.04;
        bodyRef.current.rotation.y = Math.sin(t * 1.6 + phase) * 0.08;
      }
      if (rightArmRef.current) {
        rightArmRef.current.rotation.z = -0.58 - wave * 0.26;
        rightArmRef.current.rotation.x = -0.25;
      }
      if (headRef.current) {
        headRef.current.rotation.y = Math.sin(t * 0.85 + phase) * 0.24;
        headRef.current.rotation.z = Math.sin(t * 1.4 + phase) * 0.06;
      }
    } else {
      // 呆萌 Q 弹呼吸 + 微微左右摇摆 + 每 6.5 秒一次好奇歪头小跳
      const breath = Math.sin(t * 2.1 + phase);
      const sway = Math.sin(t * 1.15 + phase);
      const idleCycle = (t + phase * 1.9) % 6.5;
      const miniHop = idleCycle < 0.45 ? Math.sin((idleCycle / 0.45) * Math.PI) * 0.065 : 0;
      const sy = 1 + breath * 0.032 + miniHop * 0.55;
      const sxz = 1 / Math.sqrt(sy);
      liftY = Math.max(0, breath) * 0.014 + miniHop;
      if (bodyRef.current) {
        bodyRef.current.position.y = liftY;
        bodyRef.current.scale.set(sxz, sy, sxz);
        bodyRef.current.rotation.z = sway * 0.045;
        bodyRef.current.rotation.x = THREE.MathUtils.damp(bodyRef.current.rotation.x, 0, 8, dt);
        bodyRef.current.rotation.y = THREE.MathUtils.damp(
          bodyRef.current.rotation.y,
          Math.sin(t * 0.72 + phase) * 0.08,
          6,
          dt
        );
      }
      if (leftLegRef.current) leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, 0, 0.15);
      if (rightLegRef.current) rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, 0, 0.15);
      if (leftArmRef.current) {
        leftArmRef.current.rotation.x = breath * 0.09;
        leftArmRef.current.rotation.z = 0.08 + Math.max(0, breath) * 0.08;
      }
      if (rightArmRef.current) {
        rightArmRef.current.rotation.x = withLantern ? -0.38 + breath * 0.04 : -breath * 0.09;
        rightArmRef.current.rotation.z = -0.08 - Math.max(0, breath) * 0.08;
      }
      if (headRef.current) {
        headRef.current.rotation.y = Math.sin(t * 0.82 + phase * 1.6) * 0.24;
        headRef.current.rotation.z = Math.sin(t * 1.15 + phase - 0.45) * 0.075;
        headRef.current.rotation.x = Math.sin(t * 0.65 + phase) * 0.04;
      }
    }

    // 3. 脚底雪地接触阴影随跳跃高度反向微缩与渐淡（彻底消除浮空塑料感！）
    if (shadowRef.current) {
      const sc = THREE.MathUtils.clamp(1.0 - liftY * 1.35, 0.68, 1.04);
      shadowRef.current.scale.set(sc, sc, 1);
      const mat = shadowRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = THREE.MathUtils.clamp(0.76 - liftY * 1.6, 0.35, 0.78);
    }
  });

  const useGlb = hasGlbCharacter(characterId);

  return (
    <group scale={[scale, scale, scale]}>
      {/* 脚底柔和雪地接触阴影（让每个角色稳稳踩实雪面！） */}
      <mesh ref={shadowRef} position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.18, 1.18]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={0.76} depthWrite={false} />
      </mesh>
      <group ref={bodyRef}>
        {useGlb ? (
          <GlbCharacterModel key={`glb-${characterId}`} characterId={characterId} action={action} />
        ) : (
          <>
            {(characterId === 'lulu' || characterId === 'lumei') && (
              <LuluOrLumeiModel
                key={characterId}
                isLumei={characterId === 'lumei'}
                leftArmRef={leftArmRef}
                rightArmRef={rightArmRef}
                leftLegRef={leftLegRef}
                rightLegRef={rightLegRef}
                headRef={headRef}
                eyesRef={eyesRef}
              />
            )}
            {(characterId === 'chiikawa' || characterId === 'hachiware' || characterId === 'usagi') && (
              <ChiikawaTrioModel
                key={characterId}
                variant={characterId}
                leftArmRef={leftArmRef}
                rightArmRef={rightArmRef}
                leftLegRef={leftLegRef}
                rightLegRef={rightLegRef}
                headRef={headRef}
                eyesRef={eyesRef}
              />
            )}
            {(characterId === 'rilakkuma' || characterId === 'korilakkuma') && (
              <RilakkumaPairModel
                key={characterId}
                isKori={characterId === 'korilakkuma'}
                leftArmRef={leftArmRef}
                rightArmRef={rightArmRef}
                leftLegRef={leftLegRef}
                rightLegRef={rightLegRef}
                headRef={headRef}
                eyesRef={eyesRef}
              />
            )}
            {(characterId === 'shirokuma' ||
              characterId === 'penguin' ||
              characterId === 'tonkatsu' ||
              characterId === 'neko' ||
              characterId === 'tokage') && (
              <SumikkoModel
                key={characterId}
                variant={characterId}
                leftArmRef={leftArmRef}
                rightArmRef={rightArmRef}
                eyesRef={eyesRef}
              />
            )}
          </>
        )}

        {/* 探索模式主角随身迷你暖金提灯（柔和克制暖光，绝不过曝发白） */}
        {withLantern && (
          <group position={[0.56, 0.58, 0.32]}>
            <mesh>
              <cylinderGeometry args={[0.065, 0.052, 0.16, 6]} />
              <meshStandardMaterial
                color="#fff1c4"
                emissive="#ffa838"
                emissiveIntensity={1.65}
                toneMapped={false}
              />
            </mesh>
            <mesh position={[0, 0.1, 0]}>
              <coneGeometry args={[0.082, 0.075, 6]} />
              <meshStandardMaterial color="#181d26" metalness={0.8} roughness={0.4} />
            </mesh>
          </group>
        )}
      </group>
    </group>
  );
};
