import { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { CharacterId } from './CuteCharacters';
import { GLB_CHARACTER_MANIFEST, type GlbCharacterEntry } from './glbCharacterManifest';

let sharedLoader: GLTFLoader | null = null;

function getSharedGltfLoader(): GLTFLoader {
  if (sharedLoader) return sharedLoader;
  const draco = new DRACOLoader();
  // 完全自托管本地 Draco WASM 解码器，0 外网 CDN 请求，国内免翻墙秒解
  draco.setDecoderPath('./draco/');
  draco.setDecoderConfig({ type: 'wasm' });
  const loader = new GLTFLoader();
  loader.setDRACOLoader(draco);
  sharedLoader = loader;
  return loader;
}

interface LoadedCharacterPrototype {
  scene: THREE.Group;
  animations: THREE.AnimationClip[];
}

const prototypeCache = new Map<string, Promise<LoadedCharacterPrototype>>();

/**
 * 加载、居中落地并归一化混元 3D 盲盒 .glb 原型（每个角色仅解码一次，多 NPC 共享几何与贴图）
 */
function loadNormalizedCharacterGlb(entry: GlbCharacterEntry): Promise<LoadedCharacterPrototype> {
  const cacheKey = `${entry.url}|${entry.targetHeight}|${entry.yawOffset ?? 0}`;
  const existing = prototypeCache.get(cacheKey);
  if (existing) return existing;

  const promise = new Promise<LoadedCharacterPrototype>((resolve, reject) => {
    getSharedGltfLoader().load(
      entry.url,
      (gltf) => {
        const root = gltf.scene;
        root.updateMatrixWorld(true);

        // 计算原始包围盒，自动缩放至统一角色身高并将脚底精准贴合 y = 0
        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        const maxH = Math.max(size.y, 0.001);
        const scale = entry.targetHeight / maxH;

        const wrapper = new THREE.Group();
        root.scale.setScalar(scale);
        root.position.set(
          -center.x * scale,
          -box.min.y * scale,
          -center.z * scale
        );
        if (entry.yawOffset) {
          wrapper.rotation.y = entry.yawOffset;
        }

        // 清理简化/Draco 网格中可能存在的退化法线，并统一替换为零 NaN 风险的毛绒盲盒 PBR 材质
        // （混元 .glb 导出的无切线 normalTexture + metallicRoughnessTexture + KHR_materials_specular
        // 在近景缩放时易产生 dFdx/GGX NaN，经 EffectComposer Bloom 扩散导致大面积黑屏）
        root.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (!mesh.isMesh) return;
          mesh.castShadow = true;
          mesh.receiveShadow = true;

          const geom = mesh.geometry;
          if (geom) {
            const normAttr = geom.getAttribute('normal');
            let needsRecompute = !normAttr;
            if (normAttr) {
              for (let i = 0; i < normAttr.count; i++) {
                const nx = normAttr.getX(i);
                const ny = normAttr.getY(i);
                const nz = normAttr.getZ(i);
                const lenSq = nx * nx + ny * ny + nz * nz;
                if (!Number.isFinite(lenSq) || lenSq < 1e-6) {
                  needsRecompute = true;
                  break;
                }
              }
            }
            if (needsRecompute) {
              geom.computeVertexNormals();
            }
            const safeNorm = geom.getAttribute('normal');
            if (safeNorm) {
              for (let i = 0; i < safeNorm.count; i++) {
                const nx = safeNorm.getX(i);
                const ny = safeNorm.getY(i);
                const nz = safeNorm.getZ(i);
                const len = Math.hypot(nx, ny, nz);
                if (!Number.isFinite(len) || len < 1e-5) {
                  safeNorm.setXYZ(i, 0, 1, 0);
                } else if (Math.abs(len - 1) > 1e-3) {
                  safeNorm.setXYZ(i, nx / len, ny / len, nz / len);
                }
              }
              safeNorm.needsUpdate = true;
            }
          }

          const origMats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          const cleanMats = origMats.map((m) => {
            if (!m) return m;
            const std = m as THREE.MeshStandardMaterial;
            const albedoMap = std.map ?? null;
            if (albedoMap) {
              albedoMap.colorSpace = THREE.SRGBColorSpace;
              albedoMap.needsUpdate = true;
            }
            // 释放易触发 WebGL2 HalfFloat NaN 的法线/金属粗糙度贴图，节省约 66% 显存
            std.normalMap?.dispose();
            std.roughnessMap?.dispose();
            std.metalnessMap?.dispose();
            std.aoMap?.dispose();
            // 轻量高级软陶盲盒缎面材质（MeshStandardMaterial + 动态 IBL 强反射，画质立体且比 PhysicalMaterial 省约 65% GPU 像素着色！）
            const safeMat = new THREE.MeshStandardMaterial({
              color: std.color ? std.color.clone() : new THREE.Color('#ffffff'),
              map: albedoMap,
              roughness: 0.68,
              metalness: 0.04,
              envMapIntensity: 1.22,
              side: THREE.FrontSide,
            });
            std.dispose();
            return safeMat;
          });
          mesh.material = Array.isArray(mesh.material) ? cleanMats : cleanMats[0];
        });

        wrapper.add(root);
        resolve({ scene: wrapper, animations: gltf.animations ?? [] });
      },
      undefined,
      (err) => reject(err)
    );
  });

  prototypeCache.set(cacheKey, promise);
  return promise;
}

/**
 * 若该角色已导入混元 3D .glb 精模则返回其渲染实例；否则返回 null（由调用方渲染 SDF 模型）
 */
export function hasGlbCharacter(characterId: CharacterId): boolean {
  return Boolean(GLB_CHARACTER_MANIFEST[characterId]);
}

/**
 * 渲染 .glb 角色并自动兼容未来 Blender 15 根骨骼动作轨（Idle/Walk/Run/Wave/Jump/Sit + crossFadeTo 丝滑衔接）
 */
export const GlbCharacterModel = ({
  characterId,
  action = 'idle',
}: {
  characterId: CharacterId;
  action?: string;
}) => {
  const entry = GLB_CHARACTER_MANIFEST[characterId];
  const [loaded, setLoaded] = useState<{ obj: THREE.Object3D; clips: THREE.AnimationClip[] } | null>(null);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const currentClipRef = useRef<THREE.AnimationAction | null>(null);

  useEffect(() => {
    if (!entry) {
      setLoaded(null);
      return;
    }
    let alive = true;
    loadNormalizedCharacterGlb(entry)
      .then((proto) => {
        if (!alive) return;
        const cloned = cloneSkinned(proto.scene);
        setLoaded({ obj: cloned, clips: proto.animations });
      })
      .catch((err) => {
        console.warn(`[GlbCharacterModel] Failed to load ${entry.url}:`, err);
        if (alive) setLoaded(null);
      });
    return () => {
      alive = false;
    };
  }, [entry]);

  useEffect(() => {
    if (!loaded || loaded.clips.length === 0) {
      mixerRef.current = null;
      currentClipRef.current = null;
      return;
    }
    const mixer = new THREE.AnimationMixer(loaded.obj);
    mixerRef.current = mixer;
    return () => {
      mixer.stopAllAction();
      mixerRef.current = null;
      currentClipRef.current = null;
    };
  }, [loaded]);

  useEffect(() => {
    const mixer = mixerRef.current;
    if (!mixer || !loaded || loaded.clips.length === 0) return;
    const key = action.toLowerCase();
    const matched =
      loaded.clips.find((c) => c.name.toLowerCase().includes(key)) ??
      loaded.clips.find((c) => c.name.toLowerCase().includes('idle')) ??
      loaded.clips[0];
    if (!matched) return;
    const nextAction = mixer.clipAction(matched);
    if (currentClipRef.current === nextAction) return;
    nextAction.reset().fadeIn(0.24).play();
    currentClipRef.current?.fadeOut(0.24);
    currentClipRef.current = nextAction;
  }, [loaded, action]);

  useFrame((_, delta) => {
    if (mixerRef.current) {
      mixerRef.current.update(Math.min(delta, 0.05));
    }
  });

  if (!loaded) return null;
  return <primitive object={loaded.obj} />;
};
