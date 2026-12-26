import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createMasonryStonePBR, createSnowPBR, createTimberWoodPBR } from './pbrTextures';
import { audioEngine } from '../utils/audioEngine';

const SNOW_BURST_COUNT = 140;

/**
 * 程序化绘制哥特教堂彩绘玻璃玫瑰窗贴图（红宝石/蓝宝石/暖金八瓣星花，支持内外双面透光）
 */
function createChurchRoseWindowTexture(): THREE.CanvasTexture {
  const s = 512;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  const cx = s / 2;
  const cy = s / 2;
  const r = s * 0.46;

  ctx.clearRect(0, 0, s, s);
  const bg = ctx.createRadialGradient(cx, cy, 10, cx, cy, r);
  bg.addColorStop(0, '#fff7d4');
  bg.addColorStop(0.32, '#ffb84d');
  bg.addColorStop(0.62, '#cc2b5e');
  bg.addColorStop(0.86, '#2756b8');
  bg.addColorStop(1, '#182b66');
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = bg;
  ctx.fill();

  const colors = ['#ffd866', '#ff5e8c', '#4fd4ff', '#6cf0a8', '#ff9d4a', '#b97aff'];
  for (let i = 0; i < 12; i++) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((i / 12) * Math.PI * 2);
    ctx.beginPath();
    ctx.moveTo(0, -32);
    ctx.quadraticCurveTo(32, -r * 0.54, 0, -r * 0.92);
    ctx.quadraticCurveTo(-32, -r * 0.54, 0, -32);
    ctx.fillStyle = colors[i % colors.length];
    ctx.globalAlpha = 0.88;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#1e1612';
    ctx.stroke();
    ctx.restore();
  }

  [0.97, 0.72, 0.44, 0.18].forEach((f, idx) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r * f, 0, Math.PI * 2);
    ctx.lineWidth = idx === 0 ? 10 : 5;
    ctx.strokeStyle = idx % 2 === 0 ? '#f6d174' : '#211814';
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 哥特彩绘尖拱花窗贴图（教堂侧面与钟楼双面透光）
 */
function createLancetStainedGlassTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#ffdf7a');
  grad.addColorStop(0.35, '#ff7d66');
  grad.addColorStop(0.7, '#3f84e5');
  grad.addColorStop(1, '#ffb85c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  // 菱形铅条格栅
  ctx.strokeStyle = '#241b16';
  ctx.lineWidth = 6;
  for (let y = 0; y <= 512; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  for (let x = 64; x < 256; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  ctx.strokeStyle = '#f5ce74';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 246, 502);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 门前可逐一点亮的 3D 玻璃烛灯（石柱基座 + 透明玻璃罩 + 摇曳烛火与实时暖光）
 */
const InteractiveGlassCandleLantern = ({
  position,
  lit,
  onToggle,
}: {
  position: [number, number, number];
  lit: boolean;
  onToggle: () => void;
}) => {
  const flameRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!lit) return;
    const t = state.clock.elapsedTime;
    const flick = 0.88 + Math.sin(t * 12 + position[0] * 3) * 0.14 + Math.cos(t * 7.5) * 0.08;
    if (flameRef.current) {
      flameRef.current.scale.set(1, flick, 1);
    }
  });

  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* 雕花石座 */}
      <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.24, 0.3, 0.56, 8]} />
        <meshStandardMaterial color="#7e8492" roughness={0.9} />
      </mesh>
      {/* 铸铁灯座与顶盖 */}
      <mesh position={[0, 0.6, 0]}>
        <cylinderGeometry args={[0.21, 0.23, 0.08, 8]} />
        <meshStandardMaterial color="#1f2530" metalness={0.82} roughness={0.38} />
      </mesh>
      {/* 透明 3D 玻璃罩 */}
      <mesh position={[0, 0.9, 0]}>
        <cylinderGeometry args={[0.17, 0.16, 0.52, 8]} />
        <meshStandardMaterial
          color={lit ? '#fff6dc' : '#bfd4ee'}
          transparent
          opacity={lit ? 0.36 : 0.45}
          roughness={0.14}
          metalness={0.08}
        />
      </mesh>
      {/* 罩内白蜡烛芯 */}
      <mesh position={[0, 0.78, 0]}>
        <cylinderGeometry args={[0.055, 0.06, 0.26, 8]} />
        <meshStandardMaterial color="#fff3dc" roughness={0.75} />
      </mesh>
      {/* 点亮后摇曳烛火（共享教堂门廊暖光点光源，避免 6 盏独立动态光源拖累像素着色） */}
      {lit && (
        <mesh ref={flameRef} position={[0, 0.98, 0]}>
          <coneGeometry args={[0.052, 0.18, 7]} />
          <meshStandardMaterial
            color="#fff8cc"
            emissive="#ffae2e"
            emissiveIntensity={4.2}
            toneMapped={false}
          />
        </mesh>
      )}
      {/* 铁艺灯顶与雪帽 */}
      <mesh position={[0, 1.22, 0]}>
        <coneGeometry args={[0.24, 0.22, 8]} />
        <meshStandardMaterial color="#1d232e" metalness={0.82} roughness={0.4} />
      </mesh>
      <mesh position={[0, 1.32, 0]}>
        <sphereGeometry args={[0.06, 8, 8]} />
        <meshStandardMaterial color="#e6f0ff" roughness={0.85} />
      </mesh>
    </group>
  );
};

/**
 * 教堂广场积雪木长椅
 */
const ChurchSnowBench = ({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
      <boxGeometry args={[2.4, 0.1, 0.62]} />
      <meshStandardMaterial color="#4c301f" roughness={0.86} />
    </mesh>
    <mesh position={[0, 0.88, -0.25]} rotation={[-0.16, 0, 0]} castShadow>
      <boxGeometry args={[2.4, 0.48, 0.08]} />
      <meshStandardMaterial color="#4c301f" roughness={0.86} />
    </mesh>
    {/* 椅背与座面边缘薄雪 */}
    <mesh position={[0, 1.14, -0.28]}>
      <boxGeometry args={[2.36, 0.08, 0.14]} />
      <meshStandardMaterial color="#e4eefc" roughness={0.86} />
    </mesh>
    {[-0.96, 0.96].map((lx, i) => (
      <mesh key={i} position={[lx, 0.25, 0]}>
        <boxGeometry args={[0.1, 0.5, 0.58]} />
        <meshStandardMaterial color="#1a202c" metalness={0.8} roughness={0.45} />
      </mesh>
    ))}
  </group>
);

export const CHURCH_WORLD_POS: [number, number, number] = [-39.5, 0, -39.5];
export const CHURCH_WORLD_ROT_Y = 0.25;

/**
 * 尖顶石砌圣诞教堂 & 高耸可敲响互动钟楼：
 * - 哥特石砌尖拱门 + 内外双面透光彩绘玫瑰窗 + 两侧彩绘花窗
 * - 高耸钟楼悬吊可物理摆动 3D 铸铜大钟（点击或整点敲响带回音铜钟并震落屋檐积雪粒子！）
 * - 门前 6 盏可逐一点亮的 3D 玻璃烛灯 + 2 张积雪木长椅
 */
export const ChristmasChurch = ({
  onNotify,
}: {
  onNotify?: (msg: string) => void;
}) => {
  const stonePBR = useMemo(() => createMasonryStonePBR(4, 4), []);
  const snowPBR = useMemo(() => createSnowPBR(4), []);
  const timberPBR = useMemo(() => createTimberWoodPBR(2, 2), []);
  const roseTex = useMemo(() => createChurchRoseWindowTexture(), []);
  const lancetTex = useMemo(() => createLancetStainedGlassTexture(), []);

  // 门前 6 盏玻璃烛灯状态（默认亮 2 盏引导玩家逐一点亮其余 4 盏）
  const [litCandles, setLitCandles] = useState<boolean[]>([true, false, false, false, false, true]);

  // 钟摆物理状态 + 震落屋檐积雪粒子系统 + 敲钟惊起金色魔法小光点（8 枚惊鸟/星萤）
  const bellRef = useRef<THREE.Group>(null);
  const bellEnergyRef = useRef(0);
  const snowPointsRef = useRef<THREE.Points>(null);
  const sparkRefs = useRef<(THREE.Mesh | null)[]>([]);
  const sparkState = useRef(
    Array.from({ length: 8 }, () => ({ active: false, life: 0, maxLife: 3.4, angle: 0, radius: 1.5, y: 15, speed: 1 }))
  );
  const lastHourRef = useRef(new Date().getHours());

  const { snowGeo, snowPos, snowVel, snowLife } = useMemo(() => {
    const pos = new Float32Array(SNOW_BURST_COUNT * 3);
    const vel = new Float32Array(SNOW_BURST_COUNT * 3);
    const life = new Float32Array(SNOW_BURST_COUNT);
    pos.fill(-9999);
    life.fill(0);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return { snowGeo: geo, snowPos: pos, snowVel: vel, snowLife: life };
  }, []);

  const ringBellAndShakeSnow = (reason: 'click' | 'hourly') => {
    bellEnergyRef.current = 1.0;
    audioEngine.playChurchBell();
    // 从钟楼檐口与主堂屋檐震落 140 粒 3D 积雪粒子！
    for (let i = 0; i < SNOW_BURST_COUNT; i++) {
      const fromTower = i < 70;
      if (fromTower) {
        const a = (i / 70) * Math.PI * 2;
        snowPos[i * 3] = Math.cos(a) * (2.4 + Math.random() * 0.8);
        snowPos[i * 3 + 1] = 17.2 + Math.random() * 1.5;
        snowPos[i * 3 + 2] = 4.6 + Math.sin(a) * (2.4 + Math.random() * 0.8);
      } else {
        const side = i % 2 === 0 ? -1 : 1;
        snowPos[i * 3] = side * (4.8 + Math.random() * 0.6);
        snowPos[i * 3 + 1] = 8.4 + Math.random() * 1.2;
        snowPos[i * 3 + 2] = (Math.random() - 0.5) * 13;
      }
      snowVel[i * 3] = (Math.random() - 0.5) * 2.2;
      snowVel[i * 3 + 1] = -0.8 - Math.random() * 2.2;
      snowVel[i * 3 + 2] = (Math.random() - 0.5) * 2.2;
      snowLife[i] = 1.8 + Math.random() * 1.4;
    }
    snowGeo.attributes.position.needsUpdate = true;
    // 惊起 8 枚金色星萤光点从钟楼拱窗螺旋飞向夜空！
    sparkState.current.forEach((sp, idx) => {
      sp.active = true;
      sp.life = 0;
      sp.maxLife = 3.0 + (idx % 4) * 0.55;
      sp.angle = (idx / 8) * Math.PI * 2;
      sp.radius = 1.6 + (idx % 3) * 0.4;
      sp.y = 15.8 + (idx % 3) * 0.7;
      sp.speed = 1.4 + (idx % 3) * 0.45;
    });
    onNotify?.(
      reason === 'hourly'
        ? '🔔 整点钟声响起！教堂铜钟回荡冬夜，屋檐积雪震落、惊起漫天金色小光点～'
        : '🔔 当——！铜钟摆动回响全镇，震落屋檐积雪并惊起钟楼里的金色星萤！'
    );
  };

  // 整点自动敲响教堂大铜钟
  useEffect(() => {
    const timer = window.setInterval(() => {
      const h = new Date().getHours();
      if (h !== lastHourRef.current) {
        lastHourRef.current = h;
        ringBellAndShakeSnow('hourly');
      }
    }, 15000);
    return () => window.clearInterval(timer);
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    // 1. 铜钟物理摆动（平时微风轻晃，敲响时大幅度阻尼摆动）
    if (bellRef.current) {
      if (bellEnergyRef.current > 0.005) {
        bellEnergyRef.current *= Math.pow(0.58, dt);
        bellRef.current.rotation.z = Math.sin(t * 6.8) * 0.68 * bellEnergyRef.current;
      } else {
        bellRef.current.rotation.z = Math.sin(t * 1.1) * 0.03;
      }
    }

    // 2. 更新震落的屋檐积雪粒子
    let anySnow = false;
    for (let i = 0; i < SNOW_BURST_COUNT; i++) {
      if (snowLife[i] <= 0) continue;
      anySnow = true;
      snowLife[i] -= dt;
      snowVel[i * 3 + 1] -= 4.2 * dt;
      snowPos[i * 3] += snowVel[i * 3] * dt;
      snowPos[i * 3 + 1] += snowVel[i * 3 + 1] * dt;
      snowPos[i * 3 + 2] += snowVel[i * 3 + 2] * dt;
      if (snowPos[i * 3 + 1] < 0.08 || snowLife[i] <= 0) {
        snowLife[i] = 0;
        snowPos[i * 3 + 1] = -999;
      }
    }
    if (anySnow && snowPointsRef.current) {
      snowGeo.attributes.position.needsUpdate = true;
    }

    // 3. 更新敲钟惊起的金色魔法小光点（盘旋飞升渐隐）
    sparkState.current.forEach((sp, idx) => {
      const m = sparkRefs.current[idx];
      if (!m) return;
      if (!sp.active) {
        m.visible = false;
        return;
      }
      sp.life += dt;
      if (sp.life >= sp.maxLife) {
        sp.active = false;
        m.visible = false;
        return;
      }
      const prog = sp.life / sp.maxLife;
      const a = sp.angle + sp.life * sp.speed * 1.45;
      const r = sp.radius + prog * 11.5;
      m.visible = true;
      m.position.set(
        Math.cos(a) * r,
        sp.y + prog * 7.8 + Math.sin(t * 7 + idx * 1.7) * 0.45,
        4.6 + Math.sin(a) * r
      );
      const sc = Math.sin(prog * Math.PI) * (0.85 + Math.sin(t * 14 + idx) * 0.25);
      m.scale.setScalar(Math.max(0.01, sc));
    });
  });

  // 主堂陡坡人字屋顶几何体
  const naveRoofGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-5.2, 0);
    s.lineTo(5.2, 0);
    s.lineTo(0, 6.2);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 14.6, bevelEnabled: false });
    g.translate(0, 0, -7.3);
    return g;
  }, []);

  const candlePositions: [number, number, number][] = [
    [-3.8, 0.05, 8.6],
    [-2.7, 0.05, 10.2],
    [-1.9, 0.05, 11.8],
    [3.8, 0.05, 8.6],
    [2.7, 0.05, 10.2],
    [1.9, 0.05, 11.8],
  ];

  const litCount = litCandles.filter(Boolean).length;

  return (
    <group position={CHURCH_WORLD_POS} rotation={[0, CHURCH_WORLD_ROT_Y, 0]}>
      {/* 0. 第 3 层高台地标底座（抬升 1.65m 石砌高台 + 宽阔拾级而上的覆雪石阶与暖灯石柱，打造 3A 错层远景天际线！） */}
      <group>
        <mesh position={[0, 0.82, 0.6]} receiveShadow>
          <boxGeometry args={[14.8, 1.65, 21.8]} />
          <meshStandardMaterial map={stonePBR.map} normalMap={stonePBR.normalMap} color="#798192" roughness={0.92} />
        </mesh>
        {/* 高台边缘覆雪压顶石线 */}
        <mesh position={[0, 1.68, 0.6]} receiveShadow>
          <boxGeometry args={[15.1, 0.14, 22.1]} />
          <meshStandardMaterial map={snowPBR.map} color="#e5effe" roughness={0.86} />
        </mesh>
        {/* 7 级宽阔覆雪石阶从平地拾级而上 */}
        {Array.from({ length: 7 }).map((_, si) => (
          <mesh key={`terrace-step-${si}`} position={[0, 0.12 + si * 0.23, 14.3 - si * 0.56]} receiveShadow>
            <boxGeometry args={[6.8 - si * 0.16, 0.24, 0.68]} />
            <meshStandardMaterial map={stonePBR.map} color="#969dac" roughness={0.9} />
          </mesh>
        ))}
        {/* 石阶两侧石砌矮护墙与暖灯柱顶 */}
        {[-3.65, 3.65].map((sx, sideIdx) => (
          <group key={sideIdx} position={[sx, 0, 13.8]}>
            <mesh position={[0, 0.65, 0]} receiveShadow>
              <boxGeometry args={[0.62, 1.3, 0.62]} />
              <meshStandardMaterial map={stonePBR.map} color="#82899a" roughness={0.9} />
            </mesh>
            <mesh position={[0, 1.44, 0]}>
              <sphereGeometry args={[0.2, 8, 8]} />
              <meshStandardMaterial color="#fff4ce" emissive="#ffb940" emissiveIntensity={2.6} toneMapped={false} />
            </mesh>
          </group>
        ))}
      </group>

      {/* 高台之上的全部教堂主体、钟楼、烛灯与长椅（抬高 +1.65m） */}
      <group position={[0, 1.65, 0]}>
      {/* 1. 石砌基台与宽阔门前台阶 */}
      <mesh position={[0, 0.4, 0]} receiveShadow>
        <boxGeometry args={[11.2, 0.8, 16.2]} />
        <meshStandardMaterial map={stonePBR.map} normalMap={stonePBR.normalMap} color="#8e94a0" roughness={0.92} />
      </mesh>
      {[0, 1, 2].map((s) => (
        <mesh key={s} position={[0, 0.14 + s * 0.24, 9.2 - s * 0.55]} receiveShadow>
          <boxGeometry args={[5.8 - s * 0.4, 0.24, 0.7]} />
          <meshStandardMaterial map={stonePBR.map} color="#9aa0ac" roughness={0.9} />
        </mesh>
      ))}

      {/* 2. 主堂石砌主体 + 哥特外扶壁 */}
      <mesh position={[0, 4.7, -0.5]} castShadow receiveShadow>
        <boxGeometry args={[9.4, 7.8, 14.2]} />
        <meshStandardMaterial
          map={stonePBR.map}
          normalMap={stonePBR.normalMap}
          color="#b5b2ac"
          roughness={0.9}
        />
      </mesh>
      {[-4.85, 4.85].map((bx, side) =>
        [-5.2, -1.8, 1.6, 5.0].map((bz, bi) => (
          <mesh key={`${side}-${bi}`} position={[bx, 3.8, bz]} castShadow>
            <boxGeometry args={[0.68, 6.8, 0.72]} />
            <meshStandardMaterial map={stonePBR.map} color="#9d9ba0" roughness={0.92} />
          </mesh>
        ))
      )}

      {/* 3. 主堂陡坡深石板屋顶 + 厚实白雪 */}
      <mesh geometry={naveRoofGeo} position={[0, 8.6, -0.5]} castShadow>
        <meshStandardMaterial color="#252c3f" roughness={0.82} />
      </mesh>
      <mesh geometry={naveRoofGeo} position={[0, 8.88, -0.5]} scale={[1.02, 0.96, 1.01]}>
        <meshStandardMaterial map={snowPBR.map} color="#e6f0ff" roughness={0.86} />
      </mesh>

      {/* 4. 哥特尖券拱门门廊 + 双扇暖光雕花木门 */}
      <group position={[0, 0.8, 6.75]}>
        <mesh position={[-1.95, 2.3, 0.25]}>
          <boxGeometry args={[0.85, 4.6, 1.1]} />
          <meshStandardMaterial map={stonePBR.map} color="#9da0aa" roughness={0.9} />
        </mesh>
        <mesh position={[1.95, 2.3, 0.25]}>
          <boxGeometry args={[0.85, 4.6, 1.1]} />
          <meshStandardMaterial map={stonePBR.map} color="#9da0aa" roughness={0.9} />
        </mesh>
        {/* 拱门顶三角石楣 */}
        <mesh position={[0, 5.1, 0.25]} rotation={[0, 0, Math.PI / 4]}>
          <boxGeometry args={[3.4, 3.4, 0.95]} />
          <meshStandardMaterial map={stonePBR.map} color="#a4a6ae" roughness={0.9} />
        </mesh>
        {/* 门洞暖金透光门缝与橡木大门 */}
        <mesh position={[0, 2.1, -0.04]}>
          <boxGeometry args={[3.1, 4.2, 0.22]} />
          <meshStandardMaterial map={timberPBR.map} color="#5e3622" roughness={0.82} />
        </mesh>
        <mesh position={[0, 2.1, 0.1]}>
          <planeGeometry args={[0.14, 4.0]} />
          <meshBasicMaterial color="#ffd788" toneMapped={false} />
        </mesh>
        {/* 门楣圣诞花环 */}
        <mesh position={[0, 4.45, 0.78]}>
          <torusGeometry args={[0.62, 0.18, 8, 20]} />
          <meshStandardMaterial color="#17522e" roughness={0.88} />
        </mesh>
      </group>

      {/* 5. 内外双面透光彩绘玻璃玫瑰窗 + 穿过冬夜空气的柔和丁达尔暖光柱（法则 4 空间体积光！） */}
      {[6.72, -7.72].map((rz, idx) => (
        <group key={idx} position={[0, 10.6, rz]}>
          <mesh>
            <circleGeometry args={[2.05, 32]} />
            <meshStandardMaterial
              map={roseTex}
              emissiveMap={roseTex}
              emissive="#ffe2a8"
              emissiveIntensity={1.65}
              side={THREE.DoubleSide}
              transparent
              toneMapped={false}
            />
          </mesh>
          <mesh>
            <torusGeometry args={[2.12, 0.18, 10, 32]} />
            <meshStandardMaterial color="#8f929c" roughness={0.86} />
          </mesh>
        </group>
      ))}
      {/* 正面玫瑰窗斜向倾泻入雪地的温暖体积光束（轻量 Additive 软光锥，零性能开销） */}
      <mesh position={[0, 7.6, 11.4]} rotation={[-1.08, 0, 0]}>
        <cylinderGeometry args={[1.6, 4.4, 11.2, 20, 1, true]} />
        <meshBasicMaterial
          color="#ffcb7a"
          transparent
          opacity={0.085}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* 两侧高耸彩绘玻璃尖拱花窗（内外双面透光） */}
      {[-4.76, 4.76].map((wx, side) =>
        [-3.5, 0, 3.5].map((wz, wi) => (
          <mesh
            key={`${side}-${wi}`}
            position={[wx, 4.9, wz]}
            rotation={[0, side === 0 ? -Math.PI / 2 : Math.PI / 2, 0]}
          >
            <planeGeometry args={[1.65, 3.9]} />
            <meshStandardMaterial
              map={lancetTex}
              emissiveMap={lancetTex}
              emissive="#ffd482"
              emissiveIntensity={1.35}
              side={THREE.DoubleSide}
              toneMapped={false}
            />
          </mesh>
        ))
      )}

      {/* 6. 高耸石砌镂空钟楼 + 可点击物理摆动 3D 铸铜大钟（点击钟楼敲钟并震落屋檐积雪！） */}
      <group
        position={[0, 0.8, 4.6]}
        onClick={(e) => {
          e.stopPropagation();
          ringBellAndShakeSnow('click');
        }}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        {/* 钟楼石砌塔身（从主堂顶部拔起） */}
        <mesh position={[0, 11.4, 0]} castShadow>
          <boxGeometry args={[4.4, 6.6, 4.4]} />
          <meshStandardMaterial map={stonePBR.map} color="#b4b0a8" roughness={0.9} />
        </mesh>
        {/* 镂空钟室四根石柱（可清晰看见内部摆动的大铜钟！） */}
        {[
          [-1.85, -1.85],
          [1.85, -1.85],
          [-1.85, 1.85],
          [1.85, 1.85],
        ].map(([px, pz], i) => (
          <mesh key={i} position={[px, 16.5, pz]} castShadow>
            <boxGeometry args={[0.62, 3.6, 0.62]} />
            <meshStandardMaterial map={stonePBR.map} color="#a4a29e" roughness={0.9} />
          </mesh>
        ))}
        {/* 钟室横梁与 3D 物理摆动铸铜大钟 */}
        <mesh position={[0, 18.0, 0]}>
          <boxGeometry args={[4.1, 0.34, 0.36]} />
          <meshStandardMaterial map={timberPBR.map} color="#3c2416" roughness={0.82} />
        </mesh>
        <group ref={bellRef} position={[0, 17.8, 0]}>
          {/* 钟冠 */}
          <mesh position={[0, -0.35, 0]}>
            <cylinderGeometry args={[0.25, 0.45, 0.45, 12]} />
            <meshStandardMaterial color="#c89438" metalness={0.86} roughness={0.28} />
          </mesh>
          {/* 钟身（经典青铜弧钟） */}
          <mesh position={[0, -1.05, 0]} castShadow>
            <cylinderGeometry args={[0.45, 1.05, 1.25, 16]} />
            <meshStandardMaterial color="#d49e3e" emissive="#5e3c0c" emissiveIntensity={0.35} metalness={0.88} roughness={0.25} />
          </mesh>
          {/* 钟舌 */}
          <mesh position={[0, -1.78, 0]}>
            <sphereGeometry args={[0.22, 10, 10]} />
            <meshStandardMaterial color="#f5cf72" metalness={0.9} roughness={0.22} />
          </mesh>
        </group>

        {/* 高耸尖顶石塔帽 + 厚雪 + 鎏金十字星冠 */}
        <mesh position={[0, 18.4, 0]}>
          <boxGeometry args={[4.85, 0.45, 4.85]} />
          <meshStandardMaterial map={snowPBR.map} color="#e6f0ff" roughness={0.86} />
        </mesh>
        <mesh position={[0, 22.1, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[3.4, 7.0, 4]} />
          <meshStandardMaterial color="#1f2c46" roughness={0.8} />
        </mesh>
        <mesh position={[0, 23.0, 0]} rotation={[0, Math.PI / 4, 0]}>
          <coneGeometry args={[2.1, 4.6, 4]} />
          <meshStandardMaterial map={snowPBR.map} color="#e8f1ff" roughness={0.86} />
        </mesh>
        {/* 教堂顶鎏金十字架 */}
        <mesh position={[0, 26.5, 0]}>
          <boxGeometry args={[0.16, 2.0, 0.16]} />
          <meshStandardMaterial color="#f6d272" emissive="#ffb938" emissiveIntensity={1.6} metalness={0.85} roughness={0.22} toneMapped={false} />
        </mesh>
        <mesh position={[0, 26.85, 0]}>
          <boxGeometry args={[1.15, 0.16, 0.16]} />
          <meshStandardMaterial color="#f6d272" emissive="#ffb938" emissiveIntensity={1.6} metalness={0.85} roughness={0.22} toneMapped={false} />
        </mesh>
      </group>

      {/* 7. 敲钟震落的屋檐 3D 积雪粒子 */}
      <points ref={snowPointsRef} geometry={snowGeo} frustumCulled={false}>
        <pointsMaterial color="#f2f8ff" size={0.34} transparent opacity={0.9} depthWrite={false} />
      </points>

      {/* 8. 门前 6 盏可逐一点亮的 3D 玻璃烛灯 */}
      {candlePositions.map((cp, idx) => (
        <InteractiveGlassCandleLantern
          key={idx}
          position={cp}
          lit={litCandles[idx]}
          onToggle={() => {
            setLitCandles((prev) => {
              const next = [...prev];
              next[idx] = !next[idx];
              const count = next.filter(Boolean).length;
              audioEngine.playCandleLight();
              onNotify?.(
                next[idx]
                  ? `🕯️ 已点亮教堂门前第 ${idx + 1} 盏玻璃烛灯（已点亮 ${count}/6 盏）`
                  : `🕯️ 轻吹熄了第 ${idx + 1} 盏玻璃烛灯（当前点亮 ${count}/6 盏）`
              );
              return next;
            });
          }}
        />
      ))}

      {/* 9. 教堂门前两张积雪实木长椅 */}
      <ChurchSnowBench position={[-5.2, 0.05, 9.6]} rotationY={0.35} />
      <ChurchSnowBench position={[5.2, 0.05, 9.6]} rotationY={-0.35} />

      {/* 教堂门廊温暖照明（随点亮烛灯数递增暖意） */}
      <pointLight position={[0, 5.2, 8.8]} color="#ffbe62" intensity={26 + litCount * 4} distance={22} decay={1.6} />

      {/* 敲钟惊起的 8 枚盘旋金色星萤小光点 */}
      {Array.from({ length: 8 }).map((_, idx) => (
        <mesh
          key={`bell-spark-${idx}`}
          ref={(el) => {
            sparkRefs.current[idx] = el;
          }}
          visible={false}
        >
          <octahedronGeometry args={[0.22, 0]} />
          <meshStandardMaterial
            color="#fff6cc"
            emissive="#ffca48"
            emissiveIntensity={3.6}
            toneMapped={false}
          />
        </mesh>
      ))}
      </group>
    </group>
  );
};
