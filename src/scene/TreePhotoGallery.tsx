import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { USER_PHOTOS, type MemoryPhoto } from './photoConfig';

const TREE_BASE_Y = 1.58;
const TREE_HEIGHT = 21.8;
const BASE_RADIUS = 6.75;
const FRAME_ASPECT = 3 / 4; // 竖版相框比例（人像友好）

function getCanopyRadius(hNorm: number): number {
  const clamped = THREE.MathUtils.clamp(hNorm, 0, 1);
  return BASE_RADIUS * Math.pow(1 - clamped, 0.86) + 0.25 * (1 - clamped);
}

/**
 * 按经典心形曲线生成 18 个零重叠 3D 玫瑰金照片爱心墙槽位（外环 12 张 + 内环 6 张）
 */
const HEART_WALL_CENTER = new THREE.Vector3(0, 10.6, 11.8);

interface SlotPose {
  pos: THREE.Vector3;
  rotY: number;
  rotZ: number;
  scale: number;
}

function buildHeartSlots(): SlotPose[] {
  const slots: SlotPose[] = [];
  // 外心环 12 张
  const outerCount = 12;
  for (let i = 0; i < outerCount; i++) {
    const t = (i / outerCount) * Math.PI * 2;
    const s = Math.sin(t);
    const hx = 16 * s * s * s * 0.47;
    const hy = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.39;
    const zCurve = -Math.abs(hx) * 0.08 + 0.25;
    slots.push({
      pos: new THREE.Vector3(HEART_WALL_CENTER.x + hx, HEART_WALL_CENTER.y + hy + 0.3, HEART_WALL_CENTER.z + zCurve),
      rotY: -hx * 0.025,
      rotZ: Math.sin(t) * 0.04,
      scale: 1.58,
    });
  }
  // 内心环 6 张（精选高光位）
  const innerCoords: [number, number, number][] = [
    [-2.4, 2.15, 0.55],
    [2.4, 2.15, 0.55],
    [0, 0.65, 0.82],
    [-2.7, -0.55, 0.45],
    [2.7, -0.55, 0.45],
    [0, -2.25, 0.58],
  ];
  innerCoords.forEach(([x, y, z]) => {
    slots.push({
      pos: new THREE.Vector3(HEART_WALL_CENTER.x + x, HEART_WALL_CENTER.y + y, HEART_WALL_CENTER.z + z),
      rotY: -x * 0.028,
      rotZ: 0,
      scale: 1.66,
    });
  });
  return slots;
}

function buildTreeSlots(count: number): SlotPose[] {
  const slots: SlotPose[] = [];
  for (let i = 0; i < count; i++) {
    const frac = (i + 0.5) / count;
    const hNorm = 0.1 + frac * 0.72;
    const y = TREE_BASE_Y + 1.5 + hNorm * (TREE_HEIGHT - 2.6);
    // 黄金角分布，360° 环绕圣诞树零重叠（略外移 0.88m 防止松枝遮挡相框正面）
    const angle = i * 2.39996 + 0.4;
    const r = getCanopyRadius(hNorm) + 0.88;
    slots.push({
      pos: new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r),
      rotY: Math.atan2(Math.cos(angle), Math.sin(angle)),
      rotZ: Math.sin(i * 1.7) * 0.06,
      scale: 1.18 - hNorm * 0.2,
    });
  }
  return slots;
}

/**
 * 保持人像不拉伸、不裁切头顶的 cover 纹理裁剪
 */
function applyCoverFraming(tex: THREE.Texture, frameAspect = FRAME_ASPECT) {
  const img = tex.image as HTMLImageElement | undefined;
  if (!img?.width || !img?.height) return;
  const imgAspect = img.width / img.height;
  tex.repeat.set(1, 1);
  tex.offset.set(0, 0);
  if (imgAspect > frameAspect) {
    tex.repeat.x = frameAspect / imgAspect;
    tex.offset.x = (1 - tex.repeat.x) / 2;
  } else {
    tex.repeat.y = imgAspect / frameAspect;
    tex.offset.y = (1 - tex.repeat.y) * 0.62;
  }
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
}

const SinglePhotoFrame = ({
  photo,
  treeSlot,
  heartSlot,
  heartMode,
  phase,
  onSelect,
}: {
  photo: MemoryPhoto;
  treeSlot: SlotPose;
  heartSlot: SlotPose | null;
  heartMode: boolean;
  phase: number;
  onSelect: (photoIndex: number) => void;
}) => {
  const grpRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const [texture, setTexture] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    let alive = true;
    const loader = new THREE.TextureLoader();
    loader.load(photo.thumbUrl, (tex) => {
      if (!alive) {
        tex.dispose();
        return;
      }
      applyCoverFraming(tex, FRAME_ASPECT);
      tex.anisotropy = 8;
      setTexture(tex);
    });
    return () => {
      alive = false;
    };
  }, [photo.thumbUrl]);

  useEffect(() => {
    return () => {
      texture?.dispose();
    };
  }, [texture]);

  useFrame((state, delta) => {
    const grp = grpRef.current;
    if (!grp) return;
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const useHeart = heartMode && heartSlot !== null;
    const target = useHeart ? heartSlot! : treeSlot;

    const bob = Math.sin(t * 1.45 + phase) * (useHeart ? 0.08 : 0.06);
    const targetX = target.pos.x;
    const targetY = target.pos.y + bob;
    const targetZ = target.pos.z;

    grp.position.x = THREE.MathUtils.damp(grp.position.x, targetX, 3.6, dt);
    grp.position.y = THREE.MathUtils.damp(grp.position.y, targetY, 3.6, dt);
    grp.position.z = THREE.MathUtils.damp(grp.position.z, targetZ, 3.6, dt);

    // 最短角度插值
    let diffY = target.rotY - grp.rotation.y;
    while (diffY > Math.PI) diffY -= Math.PI * 2;
    while (diffY < -Math.PI) diffY += Math.PI * 2;
    grp.rotation.y += diffY * Math.min(1, dt * 4.5);
    grp.rotation.z = THREE.MathUtils.damp(
      grp.rotation.z,
      target.rotZ + Math.sin(t * 1.1 + phase) * 0.025,
      4.0,
      dt
    );

    const hiddenInHeart = heartMode && heartSlot === null;
    const goalScale = hiddenInHeart ? 0.001 : target.scale * (hovered ? 1.12 : 1.0);
    const curS = THREE.MathUtils.damp(grp.scale.x, goalScale, 6.0, dt);
    grp.scale.setScalar(curS);
    grp.visible = curS > 0.02;
  });

  const frameW = 1.05;
  const frameH = frameW / FRAME_ASPECT;

  return (
    <group
      ref={grpRef}
      position={[treeSlot.pos.x, treeSlot.pos.y, treeSlot.pos.z]}
      rotation={[0, treeSlot.rotY, treeSlot.rotZ]}
      scale={[treeSlot.scale, treeSlot.scale, treeSlot.scale]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(photo.id - 1);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* 玫瑰金立体外框 */}
      <mesh castShadow>
        <boxGeometry args={[frameW + 0.14, frameH + 0.14, 0.075]} />
        <meshStandardMaterial
          color={hovered ? '#ffdf9e' : '#e6b87a'}
          metalness={0.86}
          roughness={0.22}
          emissive={hovered ? '#b86d28' : '#7a481e'}
          emissiveIntensity={hovered ? 0.65 : 0.36}
        />
      </mesh>
      {/* 奶油色装裱内卡纸 */}
      <mesh position={[0, 0, 0.025]}>
        <boxGeometry args={[frameW + 0.05, frameH + 0.05, 0.036]} />
        <meshStandardMaterial
          color="#f5ece0"
          emissive="#f5e6d0"
          emissiveIntensity={0.24}
          roughness={0.88}
        />
      </mesh>
      {/* 正面高清照片（不同 key 强制 Three.js 在贴图加载完成瞬间重新编译含 USE_MAP + USE_EMISSIVEMAP 的着色器，彻底根治白框/黑框！） */}
      <mesh position={[0, 0, 0.048]}>
        <planeGeometry args={[frameW - 0.03, frameH - 0.03]} />
        {texture ? (
          <meshStandardMaterial
            key="photo-loaded"
            map={texture}
            emissiveMap={texture}
            emissive="#ffffff"
            emissiveIntensity={0.68}
            roughness={0.42}
            metalness={0.02}
          />
        ) : (
          <meshStandardMaterial
            key="photo-loading"
            color="#3a3048"
            emissive="#2a2238"
            emissiveIntensity={0.25}
            roughness={0.7}
          />
        )}
      </mesh>
      {/* 背面优雅玫瑰金铭背（防绕到树后穿帮） */}
      <mesh position={[0, 0, -0.042]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[frameW, frameH]} />
        <meshStandardMaterial color="#59222e" roughness={0.65} metalness={0.25} />
      </mesh>
      {/* 顶部小暖金挂扣与迷你顶灯 */}
      <mesh position={[0, frameH * 0.5 + 0.09, 0]}>
        <sphereGeometry args={[0.045, 10, 8]} />
        <meshStandardMaterial
          color="#fff1c4"
          emissive="#ffbe55"
          emissiveIntensity={1.6}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
};

/**
 * 玫瑰金 3D 发光心形丝带环绕特效（仅在爱心照片墙模式下绽放）
 */
const RoseGoldHeartRibbons = ({ visible }: { visible: boolean }) => {
  const grpRef = useRef<THREE.Group>(null);

  const { outerTube, innerTube, sparkPositions } = useMemo(() => {
    const buildCurve = (sx: number, sy: number, zOff: number) => {
      const pts: THREE.Vector3[] = [];
      const steps = 80;
      for (let i = 0; i <= steps; i++) {
        const t = (i / steps) * Math.PI * 2;
        const s = Math.sin(t);
        const x = 16 * s * s * s * sx;
        const y = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * sy;
        pts.push(new THREE.Vector3(x, y + 0.3, zOff));
      }
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 96, 0.085, 8, true);
    };

    const count = 240;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const t = (i / count) * Math.PI * 2;
      const s = Math.sin(t);
      const jitter = 0.85 + ((i * 19) % 10) * 0.04;
      pos[i * 3] = 16 * s * s * s * 0.57 * jitter;
      pos[i * 3 + 1] = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.47 * jitter + 0.3;
      pos[i * 3 + 2] = -0.65 + ((i * 7) % 5) * 0.14;
    }

    return {
      outerTube: buildCurve(0.56, 0.46, -0.55),
      innerTube: buildCurve(0.53, 0.435, -0.7),
      sparkPositions: pos,
    };
  }, []);

  useFrame((state, delta) => {
    if (!grpRef.current) return;
    const dt = Math.min(delta, 0.05);
    const goal = visible ? 1 : 0.001;
    const s = THREE.MathUtils.damp(grpRef.current.scale.x, goal, 4.2, dt);
    grpRef.current.scale.setScalar(s);
    grpRef.current.visible = s > 0.02;
    grpRef.current.position.y = HEART_WALL_CENTER.y + Math.sin(state.clock.elapsedTime * 1.4) * 0.14;
  });

  return (
    <group ref={grpRef} position={[HEART_WALL_CENTER.x, HEART_WALL_CENTER.y, HEART_WALL_CENTER.z]} scale={[0.001, 0.001, 0.001]}>
      <mesh geometry={outerTube}>
        <meshStandardMaterial
          color="#ffd4c8"
          emissive="#ff85a8"
          emissiveIntensity={2.2}
          roughness={0.2}
          toneMapped={false}
        />
      </mesh>
      <mesh geometry={innerTube}>
        <meshStandardMaterial
          color="#ffe8b6"
          emissive="#ffb668"
          emissiveIntensity={1.8}
          roughness={0.25}
          toneMapped={false}
        />
      </mesh>
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[sparkPositions, 3]} />
        </bufferGeometry>
        <pointsMaterial color="#ffc4d6" size={0.24} transparent opacity={0.85} depthWrite={false} />
      </points>
      {visible && (
        <pointLight position={[0, 0.5, 3.8]} color="#ffbeaa" intensity={28} distance={22} decay={1.6} />
      )}
    </group>
  );
};

export const TreePhotoGallery = ({
  heartMode,
  heartPage = 0,
  onSelectPhoto,
}: {
  heartMode: boolean;
  heartPage?: 0 | 1;
  onSelectPhoto: (photoIndex: number) => void;
}) => {
  const photos = USER_PHOTOS;
  const treeSlots = useMemo(() => buildTreeSlots(photos.length), [photos.length]);
  const heartSlots = useMemo(() => buildHeartSlots(), []);

  // 第 1 组展示前 18 张，第 2 组展示后 18 张（覆盖全部 30 张照片）
  const pageOffset = heartPage === 0 ? 0 : Math.max(0, photos.length - heartSlots.length);

  return (
    <group>
      <RoseGoldHeartRibbons visible={heartMode} />
      {photos.map((photo, idx) => {
        const slotIdx = idx - pageOffset;
        const heartSlot =
          slotIdx >= 0 && slotIdx < heartSlots.length ? heartSlots[slotIdx] : null;
        return (
          <SinglePhotoFrame
            key={photo.id}
            photo={photo}
            treeSlot={treeSlots[idx]}
            heartSlot={heartSlot}
            heartMode={heartMode}
            phase={idx * 0.68}
            onSelect={onSelectPhoto}
          />
        );
      })}
    </group>
  );
};
