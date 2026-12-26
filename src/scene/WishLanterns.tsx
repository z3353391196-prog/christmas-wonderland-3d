import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export interface WishLanternData {
  id: string;
  text: string;
  createdAt: number;
  startX: number;
  startZ: number;
  hue: string;
}

function createWishLabelTexture(text: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 128);

  // 柔和发光暖金胶囊背景
  ctx.fillStyle = 'rgba(24, 14, 10, 0.62)';
  ctx.strokeStyle = 'rgba(255, 212, 128, 0.78)';
  ctx.lineWidth = 3;
  const r = 36;
  ctx.beginPath();
  ctx.roundRect(16, 26, 480, 76, r);
  ctx.fill();
  ctx.stroke();

  ctx.font = 'bold 30px "Microsoft YaHei", "PingFang SC", Georgia, serif';
  ctx.fillStyle = '#fff1cc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const trimmed = text.length > 16 ? `${text.slice(0, 15)}…` : text;
  ctx.fillText(`✦ ${trimmed}`, 256, 65);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const SingleWishLantern = ({ item, index }: { item: WishLanternData; index: number }) => {
  const grpRef = useRef<THREE.Group>(null);
  const labelTex = useMemo(() => createWishLabelTexture(item.text), [item.text]);

  useFrame((state) => {
    if (!grpRef.current) return;
    const elapsed = (Date.now() - item.createdAt) / 1000;
    const t = state.clock.elapsedTime;
    // 缓缓升上夜空并随高空晚风轻柔盘旋，升高到 44m 后柔和循环漂浮在星空层
    const rise = Math.min(elapsed * 1.45, 34);
    const hover = elapsed > 23 ? Math.sin((elapsed - 23) * 0.55) * 2.2 : 0;
    const y = 3.0 + rise + hover;
    const swayX = Math.sin(t * 0.48 + index * 1.9) * (1.8 + Math.min(elapsed * 0.14, 4.2));
    const swayZ = Math.cos(t * 0.36 + index * 2.3) * (1.6 + Math.min(elapsed * 0.12, 3.8));

    grpRef.current.position.set(item.startX + swayX, y, item.startZ + swayZ);
    grpRef.current.rotation.y = Math.sin(t * 0.4 + index) * 0.35;
    grpRef.current.rotation.z = Math.sin(t * 0.8 + index) * 0.08;
  });

  return (
    <group ref={grpRef} position={[item.startX, 3.0, item.startZ]}>
      {/* 孔明灯暖光灯笼纸罩 */}
      <mesh>
        <cylinderGeometry args={[0.56, 0.36, 1.12, 10, 1, false]} />
        <meshStandardMaterial
          color={item.hue}
          emissive="#ff9630"
          emissiveIntensity={2.35}
          roughness={0.6}
          transparent
          opacity={0.92}
          toneMapped={false}
        />
      </mesh>
      {/* 灯笼底部金边骨架 */}
      <mesh position={[0, -0.56, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.36, 0.025, 8, 16]} />
        <meshStandardMaterial color="#c48a38" metalness={0.5} roughness={0.4} />
      </mesh>
      {/* 内部炽热烛芯 */}
      <mesh position={[0, -0.35, 0]}>
        <sphereGeometry args={[0.14, 10, 10]} />
        <meshBasicMaterial color="#fff8d6" toneMapped={false} />
      </mesh>
      {/* 心愿漂浮铭牌 */}
      <sprite position={[0, 1.15, 0]} scale={[4.4, 1.1, 1]}>
        <spriteMaterial map={labelTex} transparent depthWrite={false} />
      </sprite>
    </group>
  );
};

/**
 * 远空常驻的 14 盏温柔漂浮背景天灯（让圣诞夜空更具诗意层次）
 */
const AmbientSkyLanterns = () => {
  const lanterns = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => {
        const ang = (i / 14) * Math.PI * 2 + 0.35;
        const rad = 24 + (i % 4) * 11;
        return {
          baseX: Math.cos(ang) * rad,
          baseZ: Math.sin(ang) * rad - 16,
          baseY: 16 + (i % 5) * 6.5,
          speed: 0.25 + (i % 4) * 0.09,
          phase: i * 1.43,
          scale: 0.72 + (i % 3) * 0.22,
        };
      }),
    []
  );

  const refs = useRef<(THREE.Group | null)[]>([]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    lanterns.forEach((l, i) => {
      const grp = refs.current[i];
      if (!grp) return;
      const yOffset = ((t * l.speed + l.phase * 3) % 28);
      grp.position.set(
        l.baseX + Math.sin(t * 0.3 + l.phase) * 2.4,
        14 + yOffset,
        l.baseZ + Math.cos(t * 0.26 + l.phase) * 2.0
      );
      grp.rotation.z = Math.sin(t * 0.7 + l.phase) * 0.08;
    });
  });

  return (
    <group>
      {lanterns.map((l, i) => (
        <group
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          scale={[l.scale, l.scale, l.scale]}
        >
          <mesh>
            <cylinderGeometry args={[0.45, 0.3, 0.92, 8]} />
            <meshStandardMaterial
              color="#ffe2a8"
              emissive="#ff9c38"
              emissiveIntensity={2.0}
              transparent
              opacity={0.86}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
};

export const WishLanterns = ({ items }: { items: WishLanternData[] }) => (
  <group>
    <AmbientSkyLanterns />
    {items.map((item, idx) => (
      <SingleWishLantern key={item.id} item={item} index={idx} />
    ))}
  </group>
);
