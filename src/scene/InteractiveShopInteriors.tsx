import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createShopSignTexture, createSnowPBR, createTimberWoodPBR } from './pbrTextures';
import { CuteCharacterFigure } from './CuteCharacters';
import { COMIC_BLIND_BOX_CARDS, INTERIOR_SHOP_SPOTS, type InteriorShopId } from './interactionState';

export interface InteriorInteractionCallbacks {
  activeInterior: InteriorShopId | null;
  onEnterShop: (id: InteriorShopId) => void;
  onOpenBlindBox: () => void;
  onSpinGashapon: () => void;
  onOpenComicBoard: () => void;
  onInspectApparel: (line: 'wizard' | 'santa' | 'doll') => void;
}

/**
 * 程序化绘制小店精装织花地毯贴图（酒红金边/奶油雪花纹，提升室内高级感）
 */
function createBoutiqueRugTexture(primary: string, border: string): THREE.CanvasTexture {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, s, s);

  ctx.strokeStyle = border;
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, s - 28, s - 28);
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, s - 56, s - 56);

  // 中心八瓣圣诞雪花金纹
  ctx.save();
  ctx.translate(s / 2, s / 2);
  ctx.strokeStyle = border;
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -56);
    ctx.moveTo(0, -34);
    ctx.lineTo(-14, -46);
    ctx.moveTo(0, -34);
    ctx.lineTo(14, -46);
    ctx.stroke();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 吊顶精致复古黄铜吊灯（金属灯盘 + 吊杆 + 喇叭形灯罩 + 发光暖金爱迪生钨丝泡）
 */
const VintagePendantLamp = ({ position }: { position: [number, number, number] }) => (
  <group position={position}>
    <mesh position={[0, 0.36, 0]}>
      <cylinderGeometry args={[0.14, 0.14, 0.04, 12]} />
      <meshStandardMaterial color="#3c2a1a" metalness={0.7} roughness={0.35} />
    </mesh>
    <mesh position={[0, 0.14, 0]}>
      <cylinderGeometry args={[0.015, 0.015, 0.44, 6]} />
      <meshStandardMaterial color="#b88e42" metalness={0.85} roughness={0.25} />
    </mesh>
    <mesh position={[0, -0.1, 0]}>
      <coneGeometry args={[0.26, 0.2, 16, 1, true]} />
      <meshStandardMaterial
        color="#d4a652"
        metalness={0.82}
        roughness={0.25}
        side={THREE.DoubleSide}
      />
    </mesh>
    <mesh position={[0, -0.16, 0]}>
      <sphereGeometry args={[0.095, 10, 10]} />
      <meshStandardMaterial
        color="#fff6d8"
        emissive="#ffbe4a"
        emissiveIntensity={3.2}
        toneMapped={false}
      />
    </mesh>
  </group>
);

/**
 * 透明落地玻璃精装外壳 + 建筑级室内硬装（实木护墙板、踢脚线、顶角线、裸露木桁架、黄铜吊灯、可推开 3D 木门）
 */
const TransparentBoutiqueShell = ({
  id,
  pos,
  rotY,
  title,
  subtitle,
  signBg,
  wallColor,
  wainscotColor,
  roofColor,
  isOpen,
  onEnter,
  children,
}: {
  id: InteriorShopId;
  pos: [number, number, number];
  rotY: number;
  title: string;
  subtitle: string;
  signBg: string;
  wallColor: string;
  wainscotColor: string;
  roofColor: string;
  isOpen: boolean;
  onEnter: () => void;
  children: React.ReactNode;
}) => {
  const timberPBR = useMemo(() => createTimberWoodPBR(3, 3), []);
  const snowPBR = useMemo(() => createSnowPBR(3), []);
  const signTex = useMemo(() => createShopSignTexture(title, subtitle, signBg), [title, subtitle, signBg]);
  const doorPivotRef = useRef<THREE.Group>(null);
  const doorSpillMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const doorSpillMeshRef = useRef<THREE.Mesh>(null);
  const kineticDisplayRef = useRef<THREE.Group>(null);

  const w = 7.6;
  const d = 6.4;
  const h = 4.45;

  const roofGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-w * 0.56, 0);
    s.lineTo(w * 0.56, 0);
    s.lineTo(0, 2.85);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: d + 0.95, bevelEnabled: false });
    g.translate(0, 0, -(d + 0.95) * 0.5);
    return g;
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    if (doorPivotRef.current) {
      const targetAngle = isOpen ? -Math.PI * 0.45 : 0;
      doorPivotRef.current.rotation.y = THREE.MathUtils.lerp(
        doorPivotRef.current.rotation.y,
        targetAngle,
        Math.min(1, dt * 7.5)
      );
      const openRatio = Math.min(1, Math.abs(doorPivotRef.current.rotation.y) / (Math.PI * 0.45));
      if (doorSpillMatRef.current) {
        doorSpillMatRef.current.opacity = 0.14 + openRatio * 0.3 + Math.sin(t * 2.4) * 0.02;
      }
      if (doorSpillMeshRef.current) {
        doorSpillMeshRef.current.scale.set(1 + openRatio * 0.38, 1 + openRatio * 0.72, 1);
      }
    }
    if (kineticDisplayRef.current) {
      kineticDisplayRef.current.rotation.y = t * 0.65;
      kineticDisplayRef.current.position.y = 1.24 + Math.sin(t * 2.2) * 0.06;
    }
  });

  return (
    <group
      name={`interior-shop-${id}`}
      position={pos}
      rotation={[0, rotY, 0]}
      onClick={(e) => {
        if (isOpen) return;
        e.stopPropagation();
        onEnter();
      }}
      onPointerOver={() => {
        if (!isOpen) document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* 1. 精装实木地板 + 温暖天花板 + 三面实墙 */}
      <mesh position={[0, 0.12, 0]} receiveShadow>
        <boxGeometry args={[w + 0.34, 0.24, d + 0.34]} />
        <meshStandardMaterial
          map={timberPBR.map}
          normalMap={timberPBR.normalMap}
          color="#8c5e3c"
          roughness={0.72}
        />
      </mesh>
      <mesh position={[0, h, 0]}>
        <boxGeometry args={[w, 0.22, d]} />
        <meshStandardMaterial color="#f5ebd8" roughness={0.86} />
      </mesh>
      {/* 背墙 / 左墙 / 右墙 */}
      <mesh position={[0, 0.24 + (h - 0.24) * 0.5, -d * 0.5 + 0.12]} receiveShadow>
        <boxGeometry args={[w, h - 0.24, 0.24]} />
        <meshStandardMaterial color={wallColor} roughness={0.85} />
      </mesh>
      <mesh position={[-w * 0.5 + 0.12, 0.24 + (h - 0.24) * 0.5, 0]} receiveShadow>
        <boxGeometry args={[0.24, h - 0.24, d]} />
        <meshStandardMaterial color={wallColor} roughness={0.85} />
      </mesh>
      <mesh position={[w * 0.5 - 0.12, 0.24 + (h - 0.24) * 0.5, 0]} receiveShadow>
        <boxGeometry args={[0.24, h - 0.24, d]} />
        <meshStandardMaterial color={wallColor} roughness={0.85} />
      </mesh>

      {/* 1.5 极致建筑级室内硬装：三面实木护墙板 + 踢脚线 + 墙脚零开销接触 AO 暗缝 + 顶角线 + 裸露天花木梁 + 黄铜吊灯！ */}
      {/* 墙脚接触阴影（Ambient Occlusion 渐变暗边，瞬间消除室内“飘浮感”！） */}
      <mesh position={[0, 0.244, -d * 0.5 + 0.52]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w - 0.5, 0.55]} />
        <meshBasicMaterial color="#0b0806" transparent opacity={0.28} depthWrite={false} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh
          key={`ao-${side}`}
          position={[side * (w * 0.5 - 0.52), 0.244, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[0.55, d - 0.5]} />
          <meshBasicMaterial color="#0b0806" transparent opacity={0.26} depthWrite={false} />
        </mesh>
      ))}
      {/* 背墙护墙板与腰线 */}
      <mesh position={[0, 0.72, -d * 0.5 + 0.27]}>
        <boxGeometry args={[w - 0.48, 0.96, 0.06]} />
        <meshStandardMaterial color={wainscotColor} roughness={0.76} />
      </mesh>
      <mesh position={[0, 1.22, -d * 0.5 + 0.3]}>
        <boxGeometry args={[w - 0.44, 0.08, 0.1]} />
        <meshStandardMaterial color="#5c3820" roughness={0.72} />
      </mesh>
      <mesh position={[0, h - 0.18, -d * 0.5 + 0.28]}>
        <boxGeometry args={[w - 0.4, 0.14, 0.12]} />
        <meshStandardMaterial color="#5c3820" roughness={0.75} />
      </mesh>
      {/* 左右墙护墙板与顶角线 */}
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * (w * 0.5 - 0.27), 0.72, 0]}>
            <boxGeometry args={[0.06, 0.96, d - 0.48]} />
            <meshStandardMaterial color={wainscotColor} roughness={0.76} />
          </mesh>
          <mesh position={[side * (w * 0.5 - 0.3), 1.22, 0]}>
            <boxGeometry args={[0.1, 0.08, d - 0.44]} />
            <meshStandardMaterial color="#5c3820" roughness={0.72} />
          </mesh>
          <mesh position={[side * (w * 0.5 - 0.28), h - 0.18, 0]}>
            <boxGeometry args={[0.12, 0.14, d - 0.4]} />
            <meshStandardMaterial color="#5c3820" roughness={0.75} />
          </mesh>
        </group>
      ))}
      {/* 裸露深色原木天花梁（4 根横梁）+ 2 盏复古黄铜吊灯 */}
      {[-2.1, -0.7, 0.7, 2.1].map((bz, i) => (
        <mesh key={i} position={[0, h - 0.18, bz]}>
          <boxGeometry args={[w - 0.36, 0.18, 0.16]} />
          <meshStandardMaterial color="#4e2e1a" roughness={0.82} />
        </mesh>
      ))}
      <VintagePendantLamp position={[-1.55, h - 0.56, 0.15]} />
      <VintagePendantLamp position={[1.55, h - 0.56, 0.15]} />

      {/* 2. 正立面精致雕花木窗框 + 透明落地大玻璃窗 */}
      <mesh position={[-2.24, 0.48, d * 0.5 - 0.08]}>
        <boxGeometry args={[2.86, 0.6, 0.24]} />
        <meshStandardMaterial color="#422618" roughness={0.8} />
      </mesh>
      <mesh position={[2.24, 0.48, d * 0.5 - 0.08]}>
        <boxGeometry args={[2.86, 0.6, 0.24]} />
        <meshStandardMaterial color="#422618" roughness={0.8} />
      </mesh>
      <mesh position={[0, h - 0.36, d * 0.5 - 0.06]}>
        <boxGeometry args={[w + 0.18, 0.72, 0.28]} />
        <meshStandardMaterial map={timberPBR.map} color="#3e2416" roughness={0.82} />
      </mesh>
      {[-3.68, -0.84, 0.84, 3.68].map((px, i) => (
        <mesh key={i} position={[px, h * 0.5, d * 0.5 - 0.06]}>
          <boxGeometry args={[0.24, h, 0.26]} />
          <meshStandardMaterial color="#3c2215" roughness={0.82} />
        </mesh>
      ))}
      {/* 左右高透落地玻璃橱窗（内置窗台木板） */}
      {[-2.26, 2.26].map((gx, gi) => (
        <group key={gi} position={[gx, 2.22, d * 0.5 - 0.06]}>
          <mesh>
            <planeGeometry args={[2.64, 2.92]} />
            <meshStandardMaterial
              color="#d8eeff"
              transparent
              opacity={0.14}
              roughness={0.08}
              metalness={0.08}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[0, 0.48, 0.02]}>
            <boxGeometry args={[2.66, 0.055, 0.06]} />
            <meshStandardMaterial color="#4a2b1a" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0, 0.02]}>
            <boxGeometry args={[0.055, 2.94, 0.06]} />
            <meshStandardMaterial color="#4a2b1a" roughness={0.8} />
          </mesh>
        </group>
      ))}

      {/* 3. 中央可丝滑推开 3D 玻璃木门 + 黄铜门把手 + 门顶黄铜小门铃 */}
      <group ref={doorPivotRef} position={[-0.74, 0.24, d * 0.5 - 0.06]}>
        <group position={[0.74, 1.52, 0]}>
          <mesh position={[0, -0.94, 0]}>
            <boxGeometry args={[1.44, 1.08, 0.12]} />
            <meshStandardMaterial color="#58301c" roughness={0.78} />
          </mesh>
          {[-0.66, 0.66].map((dx, i) => (
            <mesh key={i} position={[dx, 0.48, 0]}>
              <boxGeometry args={[0.14, 1.9, 0.12]} />
              <meshStandardMaterial color="#58301c" roughness={0.78} />
            </mesh>
          ))}
          <mesh position={[0, 1.44, 0]}>
            <boxGeometry args={[1.46, 0.18, 0.12]} />
            <meshStandardMaterial color="#58301c" roughness={0.78} />
          </mesh>
          <mesh position={[0, 0.48, 0]}>
            <planeGeometry args={[1.18, 1.78]} />
            <meshStandardMaterial color="#d8eeff" transparent opacity={0.16} roughness={0.08} depthWrite={false} />
          </mesh>
          {/* 黄铜门把手与门牌 */}
          <mesh position={[0.53, -0.14, 0.1]}>
            <sphereGeometry args={[0.075, 10, 10]} />
            <meshStandardMaterial color="#f5ce68" metalness={0.88} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0.28, 0.06]}>
            <boxGeometry args={[0.52, 0.22, 0.03]} />
            <meshStandardMaterial color="#a61e2a" roughness={0.5} />
          </mesh>
        </group>
      </group>
      <mesh position={[0.45, 3.35, d * 0.5 - 0.22]}>
        <coneGeometry args={[0.095, 0.17, 10]} />
        <meshStandardMaterial color="#f5cf6b" emissive="#ffb838" emissiveIntensity={0.7} metalness={0.88} roughness={0.22} />
      </mesh>

      {/* 4. 积雪斜屋顶 + 发光雕花木招牌 + 圣诞花环蝴蝶结 + 屋檐冰棱与暖灯 */}
      <mesh geometry={roofGeo} position={[0, h + 0.08, 0]} castShadow>
        <meshStandardMaterial color={roofColor} roughness={0.8} />
      </mesh>
      <mesh geometry={roofGeo} position={[0, h + 0.34, 0]} scale={[1.02, 0.96, 1.01]}>
        <meshStandardMaterial map={snowPBR.map} color="#e8f2ff" roughness={0.86} />
      </mesh>
      <mesh position={[0, h + 0.38, d * 0.5 + 0.26]}>
        <planeGeometry args={[4.6, 0.96]} />
        <meshStandardMaterial map={signTex} emissiveMap={signTex} emissive="#ffe2a8" emissiveIntensity={0.92} />
      </mesh>
      {[-2.9, 2.9].map((wx, i) => (
        <group key={i} position={[wx, h - 0.14, d * 0.5 + 0.18]}>
          <mesh>
            <torusGeometry args={[0.4, 0.13, 8, 18]} />
            <meshStandardMaterial color="#18522e" roughness={0.86} />
          </mesh>
          <mesh position={[0, 0.36, 0.1]}>
            <boxGeometry args={[0.36, 0.18, 0.1]} />
            <meshStandardMaterial color="#d41e2e" roughness={0.45} />
          </mesh>
        </group>
      ))}
      {Array.from({ length: 13 }).map((_, bi) => {
        const bx = (bi / 12 - 0.5) * (w + 0.2);
        return (
          <group key={bi} position={[bx, h - 0.54, d * 0.5 + 0.15]}>
            <mesh>
              <sphereGeometry args={[0.085, 6, 6]} />
              <meshStandardMaterial
                color={bi % 3 === 0 ? '#ff7c98' : '#fff3c8'}
                emissive={bi % 3 === 0 ? '#ff4274' : '#ffbb3c'}
                emissiveIntensity={2.8}
                toneMapped={false}
              />
            </mesh>
            {/* 屋檐晶莹小冰棱 */}
            {bi % 2 === 0 && (
              <mesh position={[0.16, -0.22, -0.02]} rotation={[Math.PI, 0, 0]}>
                <coneGeometry args={[0.032, 0.28 + (bi % 3) * 0.08, 5]} />
                <meshStandardMaterial color="#dff4ff" transparent opacity={0.78} roughness={0.12} />
              </mesh>
            )}
          </group>
        );
      })}

      {/* 温暖室内主照明：仅推门入店时点亮真实点光源，在室外远观由暖顶灯+IBl 提亮以节省 4 盏前向渲染点光源 */}
      {isOpen && (
        <pointLight position={[0, h - 0.72, 0.2]} color="#ffd594" intensity={42} distance={16} decay={1.6} />
      )}

      {/* 门扉暖光溢雪光毯（推门瞬间暖琥珀光自然倾泻到门外冷蓝雪地，拉出电影级内外温差！） */}
      <mesh
        ref={doorSpillMeshRef}
        position={[0, 0.105, d * 0.5 + 1.55]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[2.5, 3.1]} />
        <meshBasicMaterial
          ref={doorSpillMatRef}
          color="#ffb952"
          transparent
          opacity={0.14}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* 左橱窗内可从街外透视的微动发光摆件（缓慢旋转的迷你圣诞树与彩礼盒剪影） */}
      <group position={[-2.25, 0.24, d * 0.5 - 0.85]}>
        <mesh position={[0, 0.4, 0]}>
          <cylinderGeometry args={[0.42, 0.48, 0.8, 12]} />
          <meshStandardMaterial color="#58341c" roughness={0.78} />
        </mesh>
        <group ref={kineticDisplayRef} position={[0, 1.24, 0]}>
          <mesh>
            <coneGeometry args={[0.34, 0.76, 10]} />
            <meshStandardMaterial color="#1a6e3e" emissive="#0d3d22" emissiveIntensity={0.35} roughness={0.78} />
          </mesh>
          <mesh position={[0, 0.45, 0]}>
            <octahedronGeometry args={[0.1, 0]} />
            <meshStandardMaterial color="#fff3b8" emissive="#ffc040" emissiveIntensity={3.2} toneMapped={false} />
          </mesh>
          {[0, 1, 2].map((gi) => {
            const a = (gi / 3) * Math.PI * 2;
            return (
              <mesh key={gi} position={[Math.cos(a) * 0.28, -0.26, Math.sin(a) * 0.28]}>
                <boxGeometry args={[0.16, 0.16, 0.16]} />
                <meshStandardMaterial
                  color={gi === 0 ? '#e63946' : gi === 1 ? '#ffd166' : '#4cc9f0'}
                  emissive={gi === 0 ? '#7a121a' : gi === 1 ? '#8c6218' : '#1b5f7a'}
                  emissiveIntensity={0.45}
                  roughness={0.45}
                />
              </mesh>
            );
          })}
        </group>
      </group>

      {/* 极致精细 3D 室内陈设 */}
      {children}
    </group>
  );
};

/**
 * 重点室内 1：盲盒 & 扭蛋潮玩馆「极致精装 3D 室内」
 * - 带木托架与嵌入灯带的多层盲盒展柜（24 个精模盲盒 + 开盖展示盒 + 价签牌 + 节日彩旗）
 * - 透明精装手办柜（4 只旋转微缩 3D 盲盒角色 + 底座灯圈）
 * - 2 台复古精模圆顶发光扭蛋机（镀铬投币口、十字旋钮、出球挡板、双色半透明胶囊球）
 * - 精装实木收银台（复古按键收银机+屏幕、包装纸卷、丝带轴、台面按铃、礼袋与小圣诞树）
 * - 9 宫格奇境漫画墙：**真实加载全部 9 张定制奇境漫画卡贴图（card_01..09.webp）+ 鎏金画框与画廊射灯！**
 */
const BlindBoxShopInterior = ({
  onOpenBlindBox,
  onSpinGashapon,
  onOpenComicBoard,
}: {
  onOpenBlindBox: () => void;
  onSpinGashapon: () => void;
  onOpenComicBoard: () => void;
}) => {
  const showcaseRef = useRef<THREE.Group>(null);
  const rugTex = useMemo(() => createBoutiqueRugTexture('#6e1f32', '#f3ce78'), []);
  const boxColors = ['#e03c4b', '#ff8cb2', '#f5c24c', '#4cc2e8', '#52c288', '#a67cff'];

  // 非阻塞加载全部 9 张定制奇境漫画盲盒贴图，真实悬挂于店内 9 宫格画框墙上！
  const comicTextures = useMemo(() => {
    const loader = new THREE.TextureLoader();
    return COMIC_BLIND_BOX_CARDS.map((card) => {
      const tex = loader.load(card.url);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    });
  }, []);

  useFrame((state) => {
    if (showcaseRef.current) {
      showcaseRef.current.rotation.y = state.clock.elapsedTime * 0.55;
    }
  });

  return (
    <group>
      {/* 精装织花红金地毯 */}
      <mesh position={[0, 0.248, 0.35]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[4.4, 3.2]} />
        <meshStandardMaterial map={rugTex} roughness={0.92} />
      </mesh>

      {/* 室内横挂节日彩色小三角旗 */}
      {Array.from({ length: 11 }).map((_, fi) => {
        const fx = -2.6 + fi * 0.52;
        const fy = 3.55 - Math.sin((fi / 10) * Math.PI) * 0.34;
        return (
          <mesh key={fi} position={[fx, fy, -0.3]} rotation={[0, 0, Math.PI]}>
            <coneGeometry args={[0.16, 0.28, 3]} />
            <meshStandardMaterial color={boxColors[fi % boxColors.length]} roughness={0.65} />
          </mesh>
        );
      })}

      {/* 1. 左墙：极致精装多层实木盲盒货架（带木托架、嵌入式暖灯条、价签立牌与开盖展盒） */}
      <group
        position={[-3.05, 0.24, -0.15]}
        rotation={[0, Math.PI / 2, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onOpenBlindBox();
        }}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        {/* 雕花背板 + 顶眉招牌 + 两侧立柱 */}
        <mesh position={[0, 1.62, -0.24]}>
          <boxGeometry args={[3.9, 3.24, 0.08]} />
          <meshStandardMaterial color="#8c5f3c" roughness={0.8} />
        </mesh>
        <mesh position={[0, 3.24, 0.04]}>
          <boxGeometry args={[4.02, 0.16, 0.62]} />
          <meshStandardMaterial color="#58341c" roughness={0.75} />
        </mesh>
        {[-1.92, 0, 1.92].map((sx, i) => (
          <mesh key={i} position={[sx, 1.62, 0]}>
            <boxGeometry args={[0.09, 3.2, 0.54]} />
            <meshStandardMaterial color="#6e4528" roughness={0.78} />
          </mesh>
        ))}

        {/* 4 层带暖光 LED 灯带与价签的盲盒陈列层 */}
        {[0.58, 1.3, 2.02, 2.74].map((sy, row) => (
          <group key={row} position={[0, sy, 0]}>
            <mesh>
              <boxGeometry args={[3.84, 0.07, 0.52]} />
              <meshStandardMaterial color="#a8754b" roughness={0.75} />
            </mesh>
            {/* 层板下方嵌入式暖光 LED 灯条 */}
            <mesh position={[0, -0.045, 0.18]}>
              <boxGeometry args={[3.65, 0.02, 0.035]} />
              <meshStandardMaterial color="#fff6d6" emissive="#ffd16b" emissiveIntensity={2.0} toneMapped={false} />
            </mesh>
            {/* 木质三角托架 */}
            {[-1.4, 1.4].map((bx, bi) => (
              <mesh key={bi} position={[bx, -0.12, 0.02]} rotation={[0.45, 0, 0]}>
                <boxGeometry args={[0.06, 0.2, 0.24]} />
                <meshStandardMaterial color="#5c381f" roughness={0.8} />
              </mesh>
            ))}
            {/* 每层 6 个精致盲盒（带折耳盖、丝带与彩色封面圆标，首盒做开盖斜掀展示！） */}
            {Array.from({ length: 6 }).map((_, col) => {
              const colHex = boxColors[(row * 3 + col) % boxColors.length];
              const bx = -1.5 + col * 0.6;
              const isOpenDisplay = col === 0 && row === 1;
              return (
                <group key={col} position={[bx, 0.23, 0.04]}>
                  <mesh castShadow>
                    <boxGeometry args={[0.36, 0.38, 0.28]} />
                    <meshStandardMaterial color={colHex} roughness={0.42} />
                  </mesh>
                  {/* 盒顶封口折盖（第 1 盒斜开展示） */}
                  <mesh
                    position={[0, isOpenDisplay ? 0.24 : 0.195, isOpenDisplay ? -0.1 : 0]}
                    rotation={[isOpenDisplay ? -0.85 : 0, 0, 0]}
                  >
                    <boxGeometry args={[0.36, 0.03, 0.28]} />
                    <meshStandardMaterial color={colHex} roughness={0.42} />
                  </mesh>
                  {/* 烫金丝带十字包装条 + 封面徽章 */}
                  <mesh position={[0, 0, 0.144]}>
                    <planeGeometry args={[0.06, 0.37]} />
                    <meshBasicMaterial color="#ffe48f" />
                  </mesh>
                  <mesh position={[0, 0.04, 0.146]}>
                    <circleGeometry args={[0.085, 12]} />
                    <meshBasicMaterial color="#fff6de" />
                  </mesh>
                  {/* 层板前缘小价签牌 */}
                  <mesh position={[0, -0.2, 0.265]}>
                    <planeGeometry args={[0.2, 0.065]} />
                    <meshBasicMaterial color="#fff9eb" />
                  </mesh>
                </group>
              );
            })}
          </group>
        ))}
      </group>

      {/* 2. 中央精装透明玻璃手办展示台（内含 4 只旋转 3D 盲盒角色 + 底座发光金环 + 顶棚射灯） */}
      <group
        position={[-0.6, 0.24, -0.35]}
        onClick={(e) => {
          e.stopPropagation();
          onOpenBlindBox();
        }}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        {/* 奶油实木雕花底柜 + 黄铜拉手抽屉 */}
        <mesh position={[0, 0.46, 0]} castShadow>
          <boxGeometry args={[2.24, 0.92, 1.18]} />
          <meshStandardMaterial color="#f2e4ce" roughness={0.68} />
        </mesh>
        {[-0.55, 0.55].map((dx, i) => (
          <group key={i} position={[dx, 0.46, 0.6]}>
            <mesh>
              <boxGeometry args={[0.92, 0.62, 0.03]} />
              <meshStandardMaterial color="#e6d3b5" roughness={0.72} />
            </mesh>
            <mesh position={[0, 0.08, 0.04]}>
              <sphereGeometry args={[0.045, 8, 8]} />
              <meshStandardMaterial color="#ebc462" metalness={0.86} roughness={0.22} />
            </mesh>
          </group>
        ))}
        {/* 玻璃罩 + 四角黄铜竖框 */}
        <mesh position={[0, 1.44, 0]}>
          <boxGeometry args={[2.16, 1.04, 1.1]} />
          <meshStandardMaterial color="#e8f6ff" transparent opacity={0.18} roughness={0.08} depthWrite={false} />
        </mesh>
        {[-1.08, 1.08].map((cx) =>
          [-0.55, 0.55].map((cz) => (
            <mesh key={`${cx}-${cz}`} position={[cx, 1.44, cz]}>
              <cylinderGeometry args={[0.022, 0.022, 1.05, 6]} />
              <meshStandardMaterial color="#eac262" metalness={0.85} roughness={0.22} />
            </mesh>
          ))
        )}
        <mesh position={[0, 1.96, 0]}>
          <boxGeometry args={[2.2, 0.06, 1.14]} />
          <meshStandardMaterial color="#58341c" roughness={0.75} />
        </mesh>
        <mesh position={[0, 1.92, 0]}>
          <boxGeometry args={[2.0, 0.03, 0.08]} />
          <meshStandardMaterial color="#fff4d6" emissive="#ffd170" emissiveIntensity={2.4} toneMapped={false} />
        </mesh>
        {/* 底座旋转发光金环 + 4 只真实 3D 盲盒展品 */}
        <mesh position={[0, 0.94, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.74, 0.84, 32]} />
          <meshStandardMaterial color="#ffe49c" emissive="#ffc048" emissiveIntensity={1.6} toneMapped={false} />
        </mesh>
        <group ref={showcaseRef} position={[0, 0.94, 0]}>
          <group position={[-0.58, 0, 0.18]}>
            <CuteCharacterFigure characterId="lulu" scale={0.44} />
          </group>
          <group position={[0.58, 0, 0.18]}>
            <CuteCharacterFigure characterId="lumei" scale={0.44} />
          </group>
          <group position={[-0.22, 0, -0.22]}>
            <CuteCharacterFigure characterId="chiikawa" scale={0.44} />
          </group>
          <group position={[0.26, 0, -0.22]}>
            <CuteCharacterFigure characterId="rilakkuma" scale={0.42} />
          </group>
        </group>
      </group>

      {/* 3. 右侧：2 台精模圆顶发光 3D 扭蛋机（镀铬投币槽 + 十字手摇旋钮 + 出蛋翻板 + 双色胶囊球！） */}
      <group
        position={[2.6, 0.24, 0.45]}
        rotation={[0, -Math.PI * 0.42, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSpinGashapon();
        }}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        {[-0.68, 0.68].map((gx, gi) => (
          <group key={gi} position={[gx, 0, 0]}>
            {/* 复古底座脚与双色烤漆机身 */}
            <mesh position={[0, 0.08, 0]}>
              <boxGeometry args={[1.0, 0.16, 0.92]} />
              <meshStandardMaterial color="#2b303d" metalness={0.6} roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.7, 0]} castShadow>
              <boxGeometry args={[0.92, 1.08, 0.84]} />
              <meshStandardMaterial color={gi === 0 ? '#d9293b' : '#f0b636'} roughness={0.34} metalness={0.14} />
            </mesh>
            {/* 正面奶油饰板 + 镀铬圆盘 + 立体十字扭蛋转柄 */}
            <mesh position={[0, 0.82, 0.43]}>
              <boxGeometry args={[0.74, 0.56, 0.04]} />
              <meshStandardMaterial color="#fff4df" roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.84, 0.47]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.17, 0.17, 0.06, 18]} />
              <meshStandardMaterial color="#d8e2ee" metalness={0.9} roughness={0.16} />
            </mesh>
            <mesh position={[0, 0.84, 0.52]}>
              <boxGeometry args={[0.28, 0.065, 0.06]} />
              <meshStandardMaterial color="#f5d472" metalness={0.86} roughness={0.2} />
            </mesh>
            <mesh position={[0, 0.84, 0.52]}>
              <boxGeometry args={[0.065, 0.28, 0.06]} />
              <meshStandardMaterial color="#f5d472" metalness={0.86} roughness={0.2} />
            </mesh>
            {/* 底部弧形出蛋口凹槽与透明挡板 */}
            <mesh position={[0, 0.34, 0.43]}>
              <boxGeometry args={[0.42, 0.3, 0.08]} />
              <meshStandardMaterial color="#181c26" roughness={0.55} />
            </mesh>
            {/* 高透玻璃球仓 + 四角镀铬支柱 */}
            <mesh position={[0, 1.76, 0]}>
              <boxGeometry args={[0.88, 1.04, 0.8]} />
              <meshStandardMaterial color="#eef8ff" transparent opacity={0.22} roughness={0.08} depthWrite={false} />
            </mesh>
            {[-0.43, 0.43].map((px) =>
              [-0.39, 0.39].map((pz) => (
                <mesh key={`${px}-${pz}`} position={[px, 1.76, pz]}>
                  <cylinderGeometry args={[0.025, 0.025, 1.06, 6]} />
                  <meshStandardMaterial color="#e8eef6" metalness={0.88} roughness={0.18} />
                </mesh>
              ))
            )}
            {/* 仓内 15 颗双色分半发光扭蛋胶囊（上半透明白 + 下半糖果色！） */}
            {Array.from({ length: 15 }).map((_, bi) => {
              const cx = ((bi % 3) - 1) * 0.22 + (bi % 2) * 0.03;
              const cy = 1.38 + Math.floor(bi / 3) * 0.175;
              const cz = (((bi * 7) % 3) - 1) * 0.19;
              const c = boxColors[(bi + gi * 2) % boxColors.length];
              return (
                <group key={bi} position={[cx, cy, cz]} rotation={[bi * 0.6, bi * 1.1, 0]}>
                  <mesh>
                    <sphereGeometry args={[0.11, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
                    <meshStandardMaterial color="#fffdf5" transparent opacity={0.76} roughness={0.14} />
                  </mesh>
                  <mesh>
                    <sphereGeometry args={[0.11, 10, 8, 0, Math.PI * 2, Math.PI * 0.48, Math.PI * 0.52]} />
                    <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.65} roughness={0.28} />
                  </mesh>
                </group>
              );
            })}
            {/* 复古皇冠发光顶盖 */}
            <mesh position={[0, 2.34, 0]}>
              <boxGeometry args={[0.96, 0.18, 0.88]} />
              <meshStandardMaterial color={gi === 0 ? '#b81d2c' : '#d69924'} roughness={0.36} />
            </mesh>
            <mesh position={[0, 2.52, 0]}>
              <sphereGeometry args={[0.16, 12, 12]} />
              <meshStandardMaterial color="#fff5d4" emissive="#ffc44a" emissiveIntensity={2.2} toneMapped={false} />
            </mesh>
          </group>
        ))}
      </group>

      {/* 4. 后左：极致精装复古收银台（按键收银机 + 屏幕 + 包装纸卷 + 丝带轴 + 礼物纸袋 + 桌铃 + 桌树） */}
      <group position={[-1.55, 0.24, -2.28]}>
        <mesh position={[0, 0.54, 0]} castShadow>
          <boxGeometry args={[2.35, 1.08, 0.94]} />
          <meshStandardMaterial color="#684128" roughness={0.78} />
        </mesh>
        {/* 柜台雕花台面 */}
        <mesh position={[0, 1.11, 0.04]}>
          <boxGeometry args={[2.46, 0.08, 1.06]} />
          <meshStandardMaterial color="#f5ead6" roughness={0.55} />
        </mesh>
        {/* 复古黄铜收银机（机身 + 倾斜键区 + 弹出显示屏） */}
        <group position={[-0.58, 1.15, 0.05]}>
          <mesh position={[0, 0.14, 0]}>
            <boxGeometry args={[0.52, 0.26, 0.44]} />
            <meshStandardMaterial color="#d8a24a" metalness={0.72} roughness={0.28} />
          </mesh>
          <mesh position={[0, 0.34, -0.1]}>
            <boxGeometry args={[0.36, 0.16, 0.08]} />
            <meshStandardMaterial color="#1f2836" emissive="#4ce898" emissiveIntensity={0.85} />
          </mesh>
          <mesh position={[0, 0.22, 0.14]} rotation={[-0.5, 0, 0]}>
            <boxGeometry args={[0.42, 0.04, 0.22]} />
            <meshStandardMaterial color="#fff5de" roughness={0.5} />
          </mesh>
        </group>
        {/* 台面黄铜按铃 */}
        <mesh position={[0.04, 1.19, 0.22]}>
          <sphereGeometry args={[0.075, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
          <meshStandardMaterial color="#f5cf68" metalness={0.9} roughness={0.18} />
        </mesh>
        {/* 彩色包装纸卷与红丝带卷 */}
        {['#c92232', '#26804c', '#f2bd48'].map((rc, ri) => (
          <mesh key={ri} position={[0.34 + ri * 0.12, 1.32, -0.22]} rotation={[0.15, 0, -0.1]}>
            <cylinderGeometry args={[0.042, 0.042, 0.42, 8]} />
            <meshStandardMaterial color={rc} roughness={0.6} />
          </mesh>
        ))}
        {/* 迷你装点小圣诞树（带金星） */}
        <group position={[0.88, 1.15, 0.04]}>
          <mesh position={[0, 0.1, 0]}>
            <cylinderGeometry args={[0.12, 0.1, 0.16, 10]} />
            <meshStandardMaterial color="#a6242c" roughness={0.65} />
          </mesh>
          <mesh position={[0, 0.38, 0]}>
            <coneGeometry args={[0.24, 0.56, 10]} />
            <meshStandardMaterial color="#1a6e3e" roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.7, 0]}>
            <octahedronGeometry args={[0.07, 0]} />
            <meshStandardMaterial color="#ffe888" emissive="#ffbe38" emissiveIntensity={2.4} toneMapped={false} />
          </mesh>
        </group>
        {/* 柜台旁手提礼物袋 */}
        <mesh position={[1.38, 0.28, 0.22]}>
          <boxGeometry args={[0.32, 0.52, 0.18]} />
          <meshStandardMaterial color="#d42438" roughness={0.65} />
        </mesh>
      </group>

      {/* 5. 后右：9 宫格「真实定制奇境漫画」鎏金画框展示墙（带画廊顶灯，点击直接抽卡查看高清大图！） */}
      <group
        position={[1.48, 2.22, -2.92]}
        onClick={(e) => {
          e.stopPropagation();
          onOpenComicBoard();
        }}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        {/* 深胡桃木鎏金展板底框 */}
        <mesh>
          <boxGeometry args={[2.95, 2.68, 0.1]} />
          <meshStandardMaterial color="#4a2816" roughness={0.78} />
        </mesh>
        <mesh position={[0, 1.42, 0.18]}>
          <boxGeometry args={[2.3, 0.05, 0.05]} />
          <meshStandardMaterial color="#f0c864" metalness={0.85} roughness={0.22} />
        </mesh>
        {/* 画廊顶部 3 盏暖光画框射灯 */}
        {[-0.85, 0, 0.85].map((lx, li) => (
          <mesh key={li} position={[lx, 1.38, 0.24]}>
            <sphereGeometry args={[0.065, 8, 8]} />
            <meshStandardMaterial color="#fff6d6" emissive="#ffbe48" emissiveIntensity={2.6} toneMapped={false} />
          </mesh>
        ))}
        {/* 真实 9 张奇境主题漫画卡（3×3 鎏金画框 + 真实 WebP 插画贴图！） */}
        {comicTextures.map((tex, idx) => {
          const r = Math.floor(idx / 3);
          const c = idx % 3;
          return (
            <group key={idx} position={[-0.88 + c * 0.88, 0.8 - r * 0.8, 0.07]}>
              {/* 鎏金画框 */}
              <mesh>
                <boxGeometry args={[0.62, 0.74, 0.04]} />
                <meshStandardMaterial color="#ecc462" metalness={0.78} roughness={0.26} />
              </mesh>
              {/* 真实漫画画芯 */}
              <mesh position={[0, 0, 0.025]}>
                <planeGeometry args={[0.53, 0.65]} />
                <meshStandardMaterial
                  map={tex}
                  emissiveMap={tex}
                  emissive="#ffffff"
                  emissiveIntensity={0.58}
                  roughness={0.45}
                />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
};

/**
 * 精致木质衣架 + 黄铜挂钩组件（彻底告别圆锥塑料衣！）
 */
const WoodenCoatHanger = ({ y = 0 }: { y?: number }) => (
  <group position={[0, y, 0]}>
    {/* 黄铜弯钩 */}
    <mesh position={[0, 0.1, 0]}>
      <torusGeometry args={[0.045, 0.012, 6, 12, Math.PI * 1.4]} />
      <meshStandardMaterial color="#f0c862" metalness={0.88} roughness={0.2} />
    </mesh>
    {/* 左右斜木肩臂 */}
    <mesh position={[-0.12, -0.02, 0]} rotation={[0, 0, 0.42]}>
      <boxGeometry args={[0.26, 0.032, 0.032]} />
      <meshStandardMaterial color="#8c5a34" roughness={0.72} />
    </mesh>
    <mesh position={[0.12, -0.02, 0]} rotation={[0, 0, -0.42]}>
      <boxGeometry args={[0.26, 0.032, 0.032]} />
      <meshStandardMaterial color="#8c5a34" roughness={0.72} />
    </mesh>
  </group>
);

/**
 * 重点室内 2：圣诞精品服装屋「极致精装 3D 室内」
 * - 织花红金大圆地毯 + 顶棚轨道暖光射灯 + 墙面叠放毛衣储物格
 * - 左墙：立体剪裁 3D 魔法学院长袍（木衣架 + 双肩 + 双袖 + 彩衬门襟 + 带流苏双色条纹围巾！）
 * - 后墙：立体剪裁红白毛绒圣诞大衣 & 斗篷（双袖 + 白色毛绒领口/袖口/下摆 + 黑金扣腰带！）
 * - 右侧：精致迷你娃衣双层丝绒展台（5 件带袖迷你娃衣 + 迷你帽子/蝴蝶结/小靴子托盘 + 迷你人台）
 * - 后左：巴洛克雕花金框拱形全身镜（顶冠雕花 + 镜侧暖光化妆灯泡）+ 簇绒红丝绒圆凳
 * - 后右：黄铜弯杆 + 褶皱红丝绒试衣帘 + 金流苏束带
 */
const ClothingBoutiqueInterior = ({
  onInspectApparel,
}: {
  onInspectApparel: (line: 'wizard' | 'santa' | 'doll') => void;
}) => {
  const rugTex = useMemo(() => createBoutiqueRugTexture('#881c2c', '#f5d484'), []);

  return (
    <group>
      {/* 精装织花圆形地毯 + 簇绒红丝绒试衣圆凳 */}
      <mesh position={[0, 0.252, 0.15]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[2.25, 36]} />
        <meshStandardMaterial map={rugTex} roughness={0.92} />
      </mesh>
      <group position={[-0.35, 0.24, 0.15]}>
        {/* 圆凳底部接触 AO 柔影 */}
        <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.56, 20]} />
          <meshBasicMaterial color="#0a0605" transparent opacity={0.34} depthWrite={false} />
        </mesh>
        <mesh position={[0, 0.26, 0]} castShadow>
          <cylinderGeometry args={[0.46, 0.44, 0.34, 20]} />
          <meshPhysicalMaterial color="#a61e30" roughness={0.78} sheen={0.9} sheenRoughness={0.42} sheenColor="#ff9db0" />
        </mesh>
        <mesh position={[0, 0.44, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.43, 0.045, 8, 22]} />
          <meshStandardMaterial color="#f0c864" metalness={0.8} roughness={0.25} />
        </mesh>
        {[0, 1, 2, 3].map((li) => {
          const a = (li / 4) * Math.PI * 2 + 0.4;
          return (
            <mesh key={li} position={[Math.cos(a) * 0.34, 0.08, Math.sin(a) * 0.34]}>
              <cylinderGeometry args={[0.032, 0.025, 0.16, 8]} />
              <meshStandardMaterial color="#e5bc5c" metalness={0.85} roughness={0.22} />
            </mesh>
          );
        })}
      </group>

      {/* 顶棚轨道暖光射灯 */}
      <mesh position={[0, 4.02, -0.15]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.025, 0.025, 4.4, 8]} />
        <meshStandardMaterial color="#252832" metalness={0.82} roughness={0.35} />
      </mesh>
      {[-1.8, -0.6, 0.6, 1.8].map((sx, i) => (
        <group key={i} position={[sx, 3.92, -0.15]} rotation={[0.25, 0, 0]}>
          <mesh>
            <cylinderGeometry args={[0.08, 0.13, 0.24, 10]} />
            <meshStandardMaterial color="#252832" metalness={0.8} roughness={0.32} />
          </mesh>
          <mesh position={[0, -0.13, 0]}>
            <sphereGeometry args={[0.085, 8, 8]} />
            <meshStandardMaterial color="#fff4d4" emissive="#ffc45c" emissiveIntensity={3.0} toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* 1. 左墙：极致立体剪裁魔法学院风长袍 & 条纹流苏围巾（实木龙门衣架 + 上层毛衣叠放架） */}
      <group
        position={[-2.78, 0.24, 0.05]}
        rotation={[0, Math.PI / 2, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onInspectApparel('wizard');
        }}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        {/* 实木双柱龙门架 + 上层叠放羊绒衫搁板 */}
        {[-1.6, 1.6].map((px, i) => (
          <group key={i} position={[px, 0, 0]}>
            <mesh position={[0, 1.38, 0]}>
              <cylinderGeometry args={[0.055, 0.068, 2.76, 10]} />
              <meshStandardMaterial color="#58341c" roughness={0.78} />
            </mesh>
            <mesh position={[0, 0.06, 0]}>
              <boxGeometry args={[0.18, 0.12, 0.62]} />
              <meshStandardMaterial color="#4a2b16" roughness={0.8} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 2.74, 0]}>
          <boxGeometry args={[3.45, 0.08, 0.52]} />
          <meshStandardMaterial color="#6e4326" roughness={0.78} />
        </mesh>
        {/* 上层整齐叠放的红金/绿银/奶油羊绒衫 */}
        {[-1.1, -0.35, 0.4, 1.1].map((sx, si) =>
          [0, 1, 2].map((st) => (
            <mesh key={`${si}-${st}`} position={[sx, 2.84 + st * 0.11, 0]}>
              <boxGeometry args={[0.52, 0.095, 0.38]} />
              <meshStandardMaterial
                color={['#9e1c28', '#f2e4cc', '#185c3a', '#e8b648'][(si + st) % 4]}
                roughness={0.9}
              />
            </mesh>
          ))
        )}
        {/* 黄铜挂衣横杆 */}
        <mesh position={[0, 2.38, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.036, 0.036, 3.22, 10]} />
          <meshStandardMaterial color="#e8be5e" metalness={0.86} roughness={0.22} />
        </mesh>

        {/* 4 件精致立体剪裁学院长袍（木衣架 + 双肩 + 双长袖 + 学院徽章 + 双色条纹流苏围巾） */}
        {[
          { x: -1.12, robe: '#221b22', lining: '#a61c28', stripe: '#f2c146' },
          { x: -0.38, robe: '#271e24', lining: '#b8202c', stripe: '#f6cb52' },
          { x: 0.38, robe: '#1a2320', lining: '#195e3c', stripe: '#cfdbe8' },
          { x: 1.12, robe: '#1d2624', lining: '#1d6c44', stripe: '#dce8f4' },
        ].map((g, idx) => (
          <group key={idx} position={[g.x, 2.26, 0]}>
            <WoodenCoatHanger y={0.04} />
            {/* 立体宽肩 + 垂坠重磅毛呢长袍身（带真实织物 sheen 绒光！） */}
            <mesh position={[0, -0.1, 0]}>
              <boxGeometry args={[0.48, 0.16, 0.2]} />
              <meshPhysicalMaterial color={g.robe} roughness={0.8} sheen={0.72} sheenRoughness={0.5} sheenColor="#9ea8c4" />
            </mesh>
            <mesh position={[0, -0.82, 0]} castShadow>
              <cylinderGeometry args={[0.21, 0.34, 1.32, 12]} />
              <meshPhysicalMaterial color={g.robe} roughness={0.82} sheen={0.75} sheenRoughness={0.48} sheenColor="#9ea8c4" />
            </mesh>
            {/* 左右立体垂袖 */}
            {[-0.25, 0.25].map((ax, ai) => (
              <mesh key={ai} position={[ax, -0.52, 0]} rotation={[0, 0, ai === 0 ? 0.14 : -0.14]}>
                <cylinderGeometry args={[0.075, 0.11, 0.78, 8]} />
                <meshStandardMaterial color={g.robe} roughness={0.86} />
              </mesh>
            ))}
            {/* 翻领亮色里衬 + 胸口学院金徽章 */}
            <mesh position={[0, -0.78, 0.22]}>
              <boxGeometry args={[0.14, 1.3, 0.06]} />
              <meshStandardMaterial color={g.lining} roughness={0.78} />
            </mesh>
            <mesh position={[-0.12, -0.34, 0.21]}>
              <circleGeometry args={[0.055, 10]} />
              <meshStandardMaterial color={g.stripe} metalness={0.75} roughness={0.28} />
            </mesh>
            {/* 立体双色学院条纹围巾 + 底部流苏 */}
            <mesh position={[0.14, -0.45, 0.25]}>
              <boxGeometry args={[0.13, 0.88, 0.045]} />
              <meshStandardMaterial color={g.lining} roughness={0.88} />
            </mesh>
            {[-0.22, -0.48, -0.74].map((sy, si) => (
              <mesh key={si} position={[0.14, sy, 0.28]}>
                <boxGeometry args={[0.135, 0.1, 0.02]} />
                <meshStandardMaterial color={g.stripe} roughness={0.85} />
              </mesh>
            ))}
            <mesh position={[0.14, -0.92, 0.25]}>
              <boxGeometry args={[0.12, 0.08, 0.03]} />
              <meshStandardMaterial color={g.stripe} roughness={0.9} />
            </mesh>
          </group>
        ))}
      </group>

      {/* 2. 后墙中央：立体红白毛绒圣诞大衣 & 圣诞斗篷精装展架 */}
      <group
        position={[0.32, 0.24, -2.42]}
        onClick={(e) => {
          e.stopPropagation();
          onInspectApparel('santa');
        }}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        {[-1.65, 1.65].map((px, i) => (
          <mesh key={i} position={[px, 1.35, 0]}>
            <cylinderGeometry args={[0.055, 0.065, 2.7, 10]} />
            <meshStandardMaterial color="#58341c" roughness={0.78} />
          </mesh>
        ))}
        <mesh position={[0, 2.66, 0]}>
          <boxGeometry args={[3.5, 0.08, 0.5]} />
          <meshStandardMaterial color="#6e4326" roughness={0.78} />
        </mesh>
        {/* 顶层陈列 3 顶蓬松圣诞帽与礼盒 */}
        {[-0.95, 0, 0.95].map((hx, hi) => (
          <group key={hi} position={[hx, 2.74, 0]}>
            <mesh position={[0, 0.04, 0]}>
              <torusGeometry args={[0.17, 0.05, 8, 16]} />
              <meshStandardMaterial color="#fff8ef" roughness={0.95} />
            </mesh>
            <mesh position={[0, 0.22, 0]} rotation={[0, 0, 0.18]}>
              <coneGeometry args={[0.16, 0.38, 12]} />
              <meshStandardMaterial color="#c91c2b" roughness={0.8} />
            </mesh>
            <mesh position={[-0.06, 0.42, 0]}>
              <sphereGeometry args={[0.055, 8, 8]} />
              <meshStandardMaterial color="#fff8ef" roughness={0.95} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 2.38, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.036, 0.036, 3.3, 10]} />
          <meshStandardMaterial color="#f0c864" metalness={0.86} roughness={0.22} />
        </mesh>

        {/* 2 件立体双袖红白毛绒圣诞大衣 + 2 件大毛领圣诞斗篷 */}
        {[-1.14, -0.38, 0.38, 1.14].map((cx, idx) => {
          const isCape = idx >= 2;
          return (
            <group key={idx} position={[cx, 2.26, 0]}>
              <WoodenCoatHanger y={0.04} />
              <mesh position={[0, isCape ? -0.54 : -0.76, 0]} castShadow>
                <cylinderGeometry args={[0.18, isCape ? 0.43 : 0.33, isCape ? 0.96 : 1.36, 14]} />
                <meshPhysicalMaterial color="#c61b2a" roughness={0.72} sheen={0.92} sheenRoughness={0.4} sheenColor="#ff9eb2" />
              </mesh>
              {/* 大衣双袖 + 白色毛绒袖口 */}
              {!isCape &&
                [-0.24, 0.24].map((ax, ai) => (
                  <group key={ai} position={[ax, -0.48, 0]} rotation={[0, 0, ai === 0 ? 0.16 : -0.16]}>
                    <mesh>
                      <cylinderGeometry args={[0.07, 0.09, 0.72, 8]} />
                      <meshStandardMaterial color="#c61b2a" roughness={0.76} />
                    </mesh>
                    <mesh position={[0, -0.36, 0]} rotation={[Math.PI / 2, 0, 0]}>
                      <torusGeometry args={[0.09, 0.036, 6, 12]} />
                      <meshStandardMaterial color="#fffaf2" roughness={0.95} />
                    </mesh>
                  </group>
                ))}
              {/* 白色厚毛领 + 门襟白毛条 + 下摆毛边 */}
              <mesh position={[0, -0.09, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.2, 0.072, 8, 18]} />
                <meshStandardMaterial color="#fffaf2" roughness={0.95} />
              </mesh>
              <mesh position={[0, isCape ? -0.54 : -0.74, 0.23]}>
                <boxGeometry args={[0.09, isCape ? 0.92 : 1.3, 0.05]} />
                <meshStandardMaterial color="#fffaf2" roughness={0.95} />
              </mesh>
              <mesh position={[0, isCape ? -1.02 : -1.42, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[isCape ? 0.43 : 0.33, 0.074, 8, 20]} />
                <meshStandardMaterial color="#fffaf2" roughness={0.95} />
              </mesh>
              {/* 黑腰带与金色方扣 / 斗篷红蝴蝶结金铃铛 */}
              {!isCape ? (
                <group position={[0, -0.74, 0]}>
                  <mesh rotation={[Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[0.265, 0.032, 6, 18]} />
                    <meshStandardMaterial color="#1a1c22" roughness={0.5} />
                  </mesh>
                  <mesh position={[0, 0, 0.29]}>
                    <boxGeometry args={[0.14, 0.12, 0.04]} />
                    <meshStandardMaterial color="#f5ca52" metalness={0.88} roughness={0.2} />
                  </mesh>
                </group>
              ) : (
                <mesh position={[0, -0.18, 0.25]}>
                  <sphereGeometry args={[0.065, 8, 8]} />
                  <meshStandardMaterial color="#f5ca52" metalness={0.86} roughness={0.2} />
                </mesh>
              )}
            </group>
          );
        })}
      </group>

      {/* 3. 右侧：精致迷你小尺寸娃衣精品展台（带袖迷你娃衣 + 迷你配饰丝绒盘 + 小人台） */}
      <group
        position={[2.52, 0.24, 0.25]}
        rotation={[0, -Math.PI * 0.48, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onInspectApparel('doll');
        }}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        <mesh position={[0, 0.44, 0]} castShadow>
          <boxGeometry args={[2.5, 0.88, 1.02]} />
          <meshStandardMaterial color="#f4e6d2" roughness={0.72} />
        </mesh>
        {/* 丝绒桌面铺垫 */}
        <mesh position={[0, 0.89, 0]}>
          <boxGeometry args={[2.38, 0.03, 0.92]} />
          <meshStandardMaterial color="#9c2234" roughness={0.92} />
        </mesh>
        {/* 迷你衣架龙门框 */}
        {[-1.05, 1.05].map((px, i) => (
          <mesh key={i} position={[px, 1.34, -0.12]}>
            <cylinderGeometry args={[0.03, 0.036, 0.9, 8]} />
            <meshStandardMaterial color="#a67448" roughness={0.75} />
          </mesh>
        ))}
        <mesh position={[0, 1.76, -0.12]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.024, 0.024, 2.15, 8]} />
          <meshStandardMaterial color="#f0ca68" metalness={0.84} roughness={0.22} />
        </mesh>
        {/* 5 件超精致迷你带袖 Q 版娃衣 + 迷你衣架 */}
        {['#ff9eb8', '#d42232', '#7ac4e8', '#ffd25a', '#2ca664'].map((col, idx) => (
          <group key={idx} position={[-0.8 + idx * 0.4, 1.62, -0.12]}>
            <mesh position={[0, 0.08, 0]}>
              <torusGeometry args={[0.026, 0.008, 5, 10, Math.PI * 1.4]} />
              <meshStandardMaterial color="#f0ca68" metalness={0.85} roughness={0.22} />
            </mesh>
            <mesh position={[0, -0.16, 0]}>
              <cylinderGeometry args={[0.095, 0.16, 0.34, 12]} />
              <meshStandardMaterial color={col} roughness={0.78} />
            </mesh>
            {[-0.12, 0.12].map((ax, ai) => (
              <mesh key={ai} position={[ax, -0.09, 0]} rotation={[0, 0, ai === 0 ? 0.38 : -0.38]}>
                <cylinderGeometry args={[0.034, 0.042, 0.16, 6]} />
                <meshStandardMaterial color={col} roughness={0.78} />
              </mesh>
            ))}
            <mesh position={[0, -0.33, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.16, 0.028, 6, 14]} />
              <meshStandardMaterial color="#fff8ef" roughness={0.94} />
            </mesh>
          </group>
        ))}
        {/* 桌面迷你配饰展示区：小圣诞帽、蝴蝶结、迷你小靴子 */}
        {[-0.75, -0.25, 0.25, 0.75].map((mx, mi) => (
          <mesh key={mi} position={[mx, 0.99, 0.24]}>
            <coneGeometry args={[0.085, 0.18, 10]} />
            <meshStandardMaterial color={['#e02438', '#ff9eb8', '#2ea668', '#f5c852'][mi]} roughness={0.75} />
          </mesh>
        ))}
      </group>

      {/* 4. 后左：巴洛克拱形雕花金框 3D 全身镜（顶冠雕花 + 镜侧 6 颗暖光灯泡！） */}
      <group position={[-2.25, 0.24, -2.38]} rotation={[0, 0.42, 0]}>
        <mesh position={[0, 1.38, 0]} castShadow>
          <boxGeometry args={[1.18, 2.48, 0.1]} />
          <meshStandardMaterial color="#e6be64" metalness={0.84} roughness={0.22} />
        </mesh>
        {/* 镜顶巴洛克弧形皇冠雕花 */}
        <mesh position={[0, 2.66, 0]}>
          <cylinderGeometry args={[0.56, 0.56, 0.1, 20, 1, false, 0, Math.PI]} />
          <meshStandardMaterial color="#ecc468" metalness={0.84} roughness={0.22} />
        </mesh>
        <mesh position={[0, 1.38, 0.06]}>
          <planeGeometry args={[0.96, 2.24]} />
          <meshStandardMaterial color="#dceeff" metalness={0.94} roughness={0.06} />
        </mesh>
        {/* 镜框两侧暖光好莱坞化妆灯 */}
        {[-0.54, 0.54].map((lx) =>
          [0.65, 1.38, 2.1].map((ly) => (
            <mesh key={`${lx}-${ly}`} position={[lx, ly, 0.08]}>
              <sphereGeometry args={[0.055, 8, 8]} />
              <meshStandardMaterial color="#fff6d8" emissive="#ffc454" emissiveIntensity={2.6} toneMapped={false} />
            </mesh>
          ))
        )}
      </group>

      {/* 5. 后右：黄铜弧形帘轨 + 多褶红丝绒试衣帘 + 金色束带 */}
      <group position={[2.68, 0.24, -2.18]}>
        <mesh position={[0, 2.9, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.9, 0.032, 8, 24, Math.PI * 1.15]} />
          <meshStandardMaterial color="#f0ca68" metalness={0.86} roughness={0.22} />
        </mesh>
        {Array.from({ length: 7 }).map((_, di) => {
          const a = (di / 6) * Math.PI * 1.05 + 0.1;
          return (
            <mesh key={di} position={[Math.cos(a) * 0.88, 1.46, Math.sin(a) * 0.88]}>
              <cylinderGeometry args={[0.13, 0.15, 2.86, 10]} />
              <meshPhysicalMaterial
                color={di % 2 === 0 ? '#8e1726' : '#a41d2e'}
                roughness={0.82}
                sheen={0.92}
                sheenRoughness={0.38}
                sheenColor="#ff96aa"
              />
            </mesh>
          );
        })}
      </group>
    </group>
  );
};

/**
 * 配套透明玻璃 3D 街铺：星光圣诞烘焙屋精装室内（曲面甜品冷柜 + 树根蛋糕/草莓蛋糕/姜饼屋 + 黑板菜单 + 砖窑烤炉）
 */
const BakeryInterior = () => (
  <group>
    <group position={[0, 0.24, 0.85]}>
      <mesh position={[0, 0.48, 0]} castShadow>
        <boxGeometry args={[3.6, 0.96, 1.16]} />
        <meshStandardMaterial color="#f4e6d0" roughness={0.72} />
      </mesh>
      <mesh position={[0, 1.34, 0]}>
        <boxGeometry args={[3.5, 0.76, 1.08]} />
        <meshStandardMaterial color="#eef8ff" transparent opacity={0.18} roughness={0.08} depthWrite={false} />
      </mesh>
      {/* 三层草莓奶油圣诞蛋糕 */}
      <group position={[-1.12, 0.98, 0]}>
        <mesh position={[0, 0.14, 0]}>
          <cylinderGeometry args={[0.34, 0.36, 0.26, 18]} />
          <meshStandardMaterial color="#fff6eb" roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.36, 0]}>
          <cylinderGeometry args={[0.23, 0.25, 0.22, 18]} />
          <meshStandardMaterial color="#ff9eb6" roughness={0.65} />
        </mesh>
        <mesh position={[0, 0.51, 0]}>
          <sphereGeometry args={[0.075, 8, 8]} />
          <meshStandardMaterial color="#e01e2b" roughness={0.32} />
        </mesh>
      </group>
      {/* 法式巧克力圣诞树根蛋糕 Bûche de Noël */}
      <group position={[-0.22, 1.1, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.14, 0.15, 0.62, 12]} />
          <meshStandardMaterial color="#582c1a" roughness={0.76} />
        </mesh>
        <mesh position={[0, 0.13, 0]}>
          <boxGeometry args={[0.56, 0.04, 0.16]} />
          <meshStandardMaterial color="#fff9ef" roughness={0.85} />
        </mesh>
      </group>
      {/* 姜饼屋与藤编牛角包篮 */}
      <group position={[0.62, 1.06, 0]}>
        <mesh position={[0, 0.15, 0]}>
          <boxGeometry args={[0.46, 0.32, 0.42]} />
          <meshStandardMaterial color="#a86232" roughness={0.82} />
        </mesh>
        <mesh position={[0, 0.42, 0]} rotation={[0, Math.PI / 4, 0]}>
          <coneGeometry args={[0.38, 0.28, 4]} />
          <meshStandardMaterial color="#fff5ea" roughness={0.86} />
        </mesh>
      </group>
      {[1.18, 1.44].map((px, i) => (
        <mesh key={i} position={[px, 1.08, 0]} rotation={[0.2, i * 0.5, 0.8]}>
          <capsuleGeometry args={[0.09, 0.2, 6, 10]} />
          <meshStandardMaterial color="#d89238" roughness={0.66} />
        </mesh>
      ))}
    </group>
    {/* 后墙暖火红砖烤炉 + 墙面复古黑板菜单 */}
    <mesh position={[0, 1.38, -2.42]}>
      <boxGeometry args={[2.7, 2.3, 1.12]} />
      <meshStandardMaterial color="#7a3e30" roughness={0.88} />
    </mesh>
    <mesh position={[0, 1.14, -1.84]}>
      <circleGeometry args={[0.56, 18, 0, Math.PI]} />
      <meshStandardMaterial color="#ff922e" emissive="#ff5e14" emissiveIntensity={3.0} toneMapped={false} />
    </mesh>
    <mesh position={[-2.3, 2.3, -2.92]}>
      <boxGeometry args={[1.5, 1.1, 0.06]} />
      <meshStandardMaterial color="#1d2b24" roughness={0.92} />
    </mesh>
  </group>
);

/**
 * 配套透明玻璃 3D 街铺：冬日星光花艺馆精装室内（阶梯木花架 + 圣诞红/玫瑰花束 + 屋梁悬垂干花束）
 */
const FloristInterior = () => (
  <group>
    {[-1.48, 1.48].map((fx, side) => (
      <group key={side} position={[fx, 0.24, 0.52]}>
        <mesh position={[0, 0.36, 0]}>
          <boxGeometry args={[1.95, 0.72, 1.24]} />
          <meshStandardMaterial color="#6e482c" roughness={0.8} />
        </mesh>
        {[-0.58, 0, 0.58].map((px, pi) => (
          <group key={pi} position={[px, 0.72, 0]}>
            <mesh position={[0, 0.15, 0]}>
              <cylinderGeometry args={[0.17, 0.13, 0.3, 10]} />
              <meshStandardMaterial color="#b45a3c" roughness={0.8} />
            </mesh>
            <mesh position={[0, 0.42, 0]}>
              <dodecahedronGeometry args={[0.24, 0]} />
              <meshStandardMaterial
                color={pi === 1 ? '#d41c2c' : side === 0 ? '#ff94b2' : '#267844'}
                roughness={0.72}
              />
            </mesh>
          </group>
        ))}
      </group>
    ))}
    {/* 屋梁悬垂干花束 */}
    {[-1.8, -0.6, 0.6, 1.8].map((dx, di) => (
      <mesh key={di} position={[dx, 3.62, -0.7]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.18, 0.52, 8]} />
        <meshStandardMaterial color={di % 2 === 0 ? '#c96b82' : '#d8a664'} roughness={0.88} />
      </mesh>
    ))}
    {/* 后墙三联圣诞花环与包花丝带台 */}
    {[-1.55, 0, 1.55].map((wx, i) => (
      <group key={i} position={[wx, 2.35, -2.9]}>
        <mesh>
          <torusGeometry args={[0.56, 0.16, 8, 20]} />
          <meshStandardMaterial color="#1b5e36" roughness={0.84} />
        </mesh>
        <mesh position={[0, 0.52, 0.1]}>
          <boxGeometry args={[0.38, 0.2, 0.08]} />
          <meshStandardMaterial color="#d41e2e" roughness={0.45} />
        </mesh>
      </group>
    ))}
  </group>
);

/**
 * 4 栋透明落地玻璃、可推门 360° 探索极致精装 3D 室内的特色街边小店集合
 */
export const InteractiveShopInteriors = ({
  activeInterior,
  onEnterShop,
  onOpenBlindBox,
  onSpinGashapon,
  onOpenComicBoard,
  onInspectApparel,
}: InteriorInteractionCallbacks) => {
  const blindboxSpot = INTERIOR_SHOP_SPOTS[0];
  const boutiqueSpot = INTERIOR_SHOP_SPOTS[1];
  const bakerySpot = INTERIOR_SHOP_SPOTS[2];
  const floristSpot = INTERIOR_SHOP_SPOTS[3];

  return (
    <group>
      <TransparentBoutiqueShell
        id="blindbox"
        pos={blindboxSpot.pos}
        rotY={blindboxSpot.rotY}
        title="BLIND BOX & GASHAPON"
        subtitle="3D Figurines · Gashapon · Couple Comics"
        signBg="#4a1932"
        wallColor="#f8edd8"
        wainscotColor="#a6744c"
        roofColor="#6b1d2e"
        isOpen={activeInterior === 'blindbox'}
        onEnter={() => onEnterShop('blindbox')}
      >
        <BlindBoxShopInterior
          onOpenBlindBox={onOpenBlindBox}
          onSpinGashapon={onSpinGashapon}
          onOpenComicBoard={onOpenComicBoard}
        />
      </TransparentBoutiqueShell>

      <TransparentBoutiqueShell
        id="boutique"
        pos={boutiqueSpot.pos}
        rotY={boutiqueSpot.rotY}
        title="CHRISTMAS BOUTIQUE"
        subtitle="Wizard Robes · Santa Coats · Mini Doll Outfits"
        signBg="#193448"
        wallColor="#f7efe2"
        wainscotColor="#7c563a"
        roofColor="#1c3554"
        isOpen={activeInterior === 'boutique'}
        onEnter={() => onEnterShop('boutique')}
      >
        <ClothingBoutiqueInterior onInspectApparel={onInspectApparel} />
      </TransparentBoutiqueShell>

      <TransparentBoutiqueShell
        id="bakery"
        pos={bakerySpot.pos}
        rotY={bakerySpot.rotY}
        title="STARLIGHT BAKERY"
        subtitle="Strawberry Cakes & Warm Croissants"
        signBg="#4d2414"
        wallColor="#f8edd8"
        wainscotColor="#94623d"
        roofColor="#68241d"
        isOpen={activeInterior === 'bakery'}
        onEnter={() => onEnterShop('bakery')}
      >
        <BakeryInterior />
      </TransparentBoutiqueShell>

      <TransparentBoutiqueShell
        id="florist"
        pos={floristSpot.pos}
        rotY={floristSpot.rotY}
        title="WINTER FLORIST"
        subtitle="Poinsettias · Holly Wreaths · Bouquets"
        signBg="#173c2a"
        wallColor="#eff5e8"
        wainscotColor="#6e5438"
        roofColor="#194430"
        isOpen={activeInterior === 'florist'}
        onEnter={() => onEnterShop('florist')}
      >
        <FloristInterior />
      </TransparentBoutiqueShell>
    </group>
  );
};
