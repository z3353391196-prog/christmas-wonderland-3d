import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createShopSignTexture, createStripedAwningTexture, createTimberWoodPBR } from './pbrTextures';

export const SWEET_POTATO_CART_POS: [number, number, number] = [12.4, 0.06, 10.2];
export const SWEET_POTATO_CART_ROT_Y = -1.15;

/**
 * 精致 3D 烤红薯小推车（带大木辐条车轮、红光炭火烤炉、整齐码放的流蜜烤红薯 3D 模型与持续上升热气粒子）
 */
export const SweetPotatoCart = ({
  position = SWEET_POTATO_CART_POS,
  rotationY = SWEET_POTATO_CART_ROT_Y,
  onInteract,
}: {
  position?: [number, number, number];
  rotationY?: number;
  onInteract?: () => void;
}) => {
  const timberPBR = useMemo(() => createTimberWoodPBR(2, 2), []);
  const awningTex = useMemo(() => createStripedAwningTexture('#b0261e', '#f7ebd4'), []);
  const signTex = useMemo(
    () => createShopSignTexture('ROASTED SWEET POTATO', 'Hot & Honey-Glazed · 15 Coins', '#4a1b14'),
    []
  );

  const coalMeshRef = useRef<THREE.Mesh>(null);
  const steamRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const pulse = 0.85 + Math.sin(t * 9.2) * 0.15 + Math.cos(t * 5.8) * 0.08;
    if (coalMeshRef.current) {
      const m = coalMeshRef.current.material as THREE.MeshStandardMaterial;
      m.emissiveIntensity = 3.2 * pulse;
    }
    if (steamRef.current) {
      steamRef.current.children.forEach((child, idx) => {
        const life = (t * 0.52 + idx * 0.18) % 1;
        child.position.y = 1.62 + life * 1.45;
        child.position.x = Math.sin(t * 1.8 + idx * 1.6) * (0.08 + life * 0.16);
        child.position.z = Math.cos(t * 1.4 + idx) * (0.06 + life * 0.12);
        const s = 0.45 + life * 0.9;
        child.scale.setScalar(s);
        const mat = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
        mat.opacity = Math.sin(life * Math.PI) * 0.34;
      });
    }
  });

  // 炉顶托盘整齐排列的 7 颗烤红薯 + 2 颗掰开露金黄蜜芯的红薯
  const potatoes = useMemo(
    () => [
      { pos: [-0.34, 1.54, 0.14] as [number, number, number], rot: [0.1, 0.2, 1.45] as [number, number, number], split: false },
      { pos: [-0.12, 1.55, 0.22] as [number, number, number], rot: [0.05, -0.3, 1.52] as [number, number, number], split: false },
      { pos: [0.12, 1.55, 0.16] as [number, number, number], rot: [0.12, 0.4, 1.48] as [number, number, number], split: true },
      { pos: [0.34, 1.54, 0.2] as [number, number, number], rot: [0.08, -0.2, 1.5] as [number, number, number], split: false },
      { pos: [-0.22, 1.55, -0.06] as [number, number, number], rot: [0.06, 0.15, 1.55] as [number, number, number], split: false },
      { pos: [0.04, 1.56, -0.08] as [number, number, number], rot: [0.1, -0.1, 1.46] as [number, number, number], split: true },
      { pos: [0.28, 1.55, -0.04] as [number, number, number], rot: [0.08, 0.25, 1.5] as [number, number, number], split: false },
    ],
    []
  );

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={(e) => {
        if (!onInteract) return;
        e.stopPropagation();
        onInteract();
      }}
      onPointerOver={() => {
        if (onInteract) document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* 1. 复古推车木车架与把手 */}
      <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.55, 0.22, 1.38]} />
        <meshStandardMaterial map={timberPBR.map} color="#6b4026" roughness={0.86} />
      </mesh>
      {/* 两侧推手木柄 */}
      {[-0.45, 0.45].map((hz, i) => (
        <mesh key={i} position={[1.62, 0.88, hz]} rotation={[0, 0, 0.22]}>
          <cylinderGeometry args={[0.045, 0.05, 0.92, 8]} />
          <meshStandardMaterial color="#4a2a18" roughness={0.85} />
        </mesh>
      ))}
      {/* 前支架腿 */}
      {[-0.48, 0.48].map((lz, i) => (
        <mesh key={i} position={[1.08, 0.36, lz]}>
          <cylinderGeometry args={[0.045, 0.055, 0.72, 8]} />
          <meshStandardMaterial color="#232832" metalness={0.78} roughness={0.45} />
        </mesh>
      ))}

      {/* 2. 两侧大木辐条车轮 */}
      {[-0.78, 0.78].map((wz, side) => (
        <group key={side} position={[-0.38, 0.56, wz]}>
          <mesh castShadow>
            <torusGeometry args={[0.52, 0.06, 8, 20]} />
            <meshStandardMaterial color="#3c2214" roughness={0.82} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.1, 0.1, 0.12, 10]} />
            <meshStandardMaterial color="#262c38" metalness={0.8} roughness={0.4} />
          </mesh>
          {[0, 1, 2, 3].map((sp) => (
            <mesh key={sp} rotation={[0, 0, (sp / 4) * Math.PI]}>
              <boxGeometry args={[0.98, 0.055, 0.05]} />
              <meshStandardMaterial color="#4e2e1a" roughness={0.84} />
            </mesh>
          ))}
        </group>
      ))}

      {/* 3. 核心铁皮圆筒大烤炉（炉门透出炽热红光炭火！） */}
      <group position={[-0.25, 1.15, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.58, 0.62, 0.82, 18]} />
          <meshStandardMaterial color="#2c2928" metalness={0.72} roughness={0.48} />
        </mesh>
        {/* 烤炉箍铁环 */}
        {[-0.24, 0.24].map((ry, i) => (
          <mesh key={i} position={[0, ry, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.61, 0.032, 6, 18]} />
            <meshStandardMaterial color="#b5833c" metalness={0.75} roughness={0.35} />
          </mesh>
        ))}
        {/* 炉膛开口与红彤彤炭火 */}
        <mesh ref={coalMeshRef} position={[0, -0.14, 0.56]}>
          <boxGeometry args={[0.42, 0.28, 0.12]} />
          <meshStandardMaterial
            color="#ff5e1a"
            emissive="#ff3300"
            emissiveIntensity={3.2}
            toneMapped={false}
          />
        </mesh>

        {/* 小铁烟囱 */}
        <mesh position={[-0.36, 0.85, -0.35]}>
          <cylinderGeometry args={[0.075, 0.09, 1.25, 10]} />
          <meshStandardMaterial color="#232224" metalness={0.75} roughness={0.5} />
        </mesh>
      </group>

      {/* 4. 炉顶保温烤架 + 整齐摆放的 7 颗焦香流蜜烤红薯 3D 模型 */}
      <mesh position={[0.0, 1.48, 0.04]} castShadow>
        <boxGeometry args={[1.18, 0.06, 0.72]} />
        <meshStandardMaterial color="#3c2a20" roughness={0.82} />
      </mesh>
      {potatoes.map((p, idx) => (
        <group key={idx} position={p.pos} rotation={p.rot}>
          {/* 焦糖紫红烤红薯外皮 */}
          <mesh castShadow>
            <capsuleGeometry args={[0.078, 0.18, 8, 12]} />
            <meshStandardMaterial color="#6e2c26" roughness={0.76} />
          </mesh>
          {/* 掰开流蜜的金黄热红薯芯 */}
          {p.split && (
            <mesh position={[0, 0.06, 0.055]} scale={[0.85, 0.72, 0.55]}>
              <sphereGeometry args={[0.088, 10, 10]} />
              <meshStandardMaterial
                color="#ffbe38"
                emissive="#ff8814"
                emissiveIntensity={0.65}
                roughness={0.38}
              />
            </mesh>
          )}
        </group>
      ))}

      {/* 旁侧复古保温纸袋盒与金秤 */}
      <mesh position={[0.82, 1.04, 0.12]} castShadow>
        <boxGeometry args={[0.42, 0.42, 0.46]} />
        <meshStandardMaterial color="#c4945a" roughness={0.88} />
      </mesh>

      {/* 5. 持续袅袅上升的热气粒子 */}
      <group ref={steamRef} position={[0, 0, 0.05]}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <mesh key={i}>
            <sphereGeometry args={[0.14, 8, 8]} />
            <meshBasicMaterial color="#fff7eb" transparent opacity={0.25} depthWrite={false} />
          </mesh>
        ))}
      </group>

      {/* 6. 四根雨棚柱 + 红白条纹积雪小顶棚 + 暖光招牌 */}
      {[
        [-1.16, -0.6],
        [1.16, -0.6],
        [-1.16, 0.6],
        [1.16, 0.6],
      ].map(([px, pz], i) => (
        <mesh key={i} position={[px, 1.72, pz]}>
          <cylinderGeometry args={[0.045, 0.05, 1.9, 8]} />
          <meshStandardMaterial color="#3c2416" roughness={0.85} />
        </mesh>
      ))}
      <mesh position={[0, 2.75, 0.34]} rotation={[0.38, 0, 0]} castShadow>
        <boxGeometry args={[2.75, 0.09, 0.96]} />
        <meshStandardMaterial map={awningTex} roughness={0.82} />
      </mesh>
      <mesh position={[0, 2.75, -0.34]} rotation={[-0.38, 0, 0]} castShadow>
        <boxGeometry args={[2.75, 0.09, 0.96]} />
        <meshStandardMaterial map={awningTex} roughness={0.82} />
      </mesh>
      <mesh position={[0, 2.46, 0.78]}>
        <planeGeometry args={[2.3, 0.56]} />
        <meshStandardMaterial
          map={signTex}
          emissiveMap={signTex}
          emissive="#ffe2a8"
          emissiveIntensity={0.82}
        />
      </mesh>
      {/* 檐下暖金串灯 */}
      {[-0.95, -0.48, 0, 0.48, 0.95].map((bx, i) => (
        <mesh key={i} position={[bx, 2.18, 0.72]}>
          <sphereGeometry args={[0.06, 6, 6]} />
          <meshStandardMaterial color="#fff3cc" emissive="#ffb438" emissiveIntensity={3.2} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
};
