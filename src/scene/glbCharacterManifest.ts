import type { CharacterId } from './CuteCharacters';

export interface GlbCharacterEntry {
  /** 相对于 public/ 的路径，例如 ./models/characters/lulu.glb */
  url: string;
  /** 归一化后的 3D 世界目标高度（米） */
  targetHeight: number;
  /** 模型正面朝向修正弧度（默认 0，即模型正面朝 +Z；若混元导出朝 -Z 则设为 Math.PI） */
  yawOffset?: number;
}

/**
 * 已接入的混元 3D 精模清单（由 scripts/import-hunyuan-glb.mjs 自动维护）
 */
export const GLB_CHARACTER_MANIFEST: Partial<Record<CharacterId, GlbCharacterEntry>> = {
  lulu: { url: './models/characters/lulu.glb', targetHeight: 1.36, yawOffset: 0 },
  lumei: { url: './models/characters/lumei.glb', targetHeight: 1.34, yawOffset: 0 },
  chiikawa: { url: './models/characters/chiikawa.glb', targetHeight: 1.18, yawOffset: 0 },
  hachiware: { url: './models/characters/hachiware.glb', targetHeight: 1.2, yawOffset: 0 },
  usagi: { url: './models/characters/usagi.glb', targetHeight: 1.32, yawOffset: 0 },
  rilakkuma: { url: './models/characters/rilakkuma.glb', targetHeight: 1.36, yawOffset: 0 },
  korilakkuma: { url: './models/characters/korilakkuma.glb', targetHeight: 1.28, yawOffset: 0 },
  neko: { url: './models/characters/neko.glb', targetHeight: 1.14, yawOffset: 0 },
  penguin: { url: './models/characters/penguin.glb', targetHeight: 1.14, yawOffset: 0 },
  shirokuma: { url: './models/characters/shirokuma.glb', targetHeight: 1.14, yawOffset: 0 },
  tonkatsu: { url: './models/characters/tonkatsu.glb', targetHeight: 1.14, yawOffset: 0 },
};
