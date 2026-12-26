import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const PROJECT_ROOT = path.resolve(import.meta.dirname, '..');
const INPUT_DIR = process.argv[2] || 'D:\\Antigravity\\outputs\\hunyuan-glb';
const PUBLIC_MODELS_DIR = path.join(PROJECT_ROOT, 'public', 'models', 'characters');
const MANIFEST_PATH = path.join(PROJECT_ROOT, 'src', 'scene', 'glbCharacterManifest.ts');

const CHARACTER_SPECS = {
  lulu: { targetHeight: 1.36, aliases: ['lulu', '01_lulu', '噜噜'] },
  lumei: { targetHeight: 1.34, aliases: ['lumei', '02_lumei', '噜妹'] },
  chiikawa: { targetHeight: 1.18, aliases: ['chiikawa', '03_chiikawa', '吉伊', '吉伊卡哇', 'jiyi'] },
  hachiware: { targetHeight: 1.2, aliases: ['hachiware', '04_hachiware', '小八', '小八猫', 'xiaoba'] },
  usagi: { targetHeight: 1.32, aliases: ['usagi', '05_usagi', '乌萨奇', 'wusaqi'] },
  rilakkuma: { targetHeight: 1.36, aliases: ['rilakkuma', '06_rilakkuma', '轻松熊', 'xiongge', '熊哥', 'qingsongxiong'] },
  korilakkuma: { targetHeight: 1.28, aliases: ['korilakkuma', '07_korilakkuma', '熊妹', '小白熊', 'xiongmei'] },
  shirokuma: { targetHeight: 1.14, aliases: ['shirokuma', '08_shirokuma', '白熊', 'baixiong'] },
  penguin: { targetHeight: 1.14, aliases: ['penguin', '09_penguin', '企鹅', 'qie'] },
  tonkatsu: { targetHeight: 1.14, aliases: ['tonkatsu', '10_tonkatsu', '炸猪排', 'zhazhupai'] },
  neko: { targetHeight: 1.14, aliases: ['neko', '11_neko', '猫咪', 'maomi'] },
  tokage: { targetHeight: 1.16, aliases: ['tokage', '12_tokage', '蜥蜴', '恐龙', 'konglong'] },
};

function matchCharacterId(filename) {
  const stem = path.basename(filename, path.extname(filename)).toLowerCase().trim();
  for (const [id, spec] of Object.entries(CHARACTER_SPECS)) {
    for (const alias of spec.aliases) {
      if (stem === alias.toLowerCase() || stem.includes(alias.toLowerCase())) {
        return id;
      }
    }
  }
  return null;
}

fs.mkdirSync(PUBLIC_MODELS_DIR, { recursive: true });

if (!fs.existsSync(INPUT_DIR)) {
  console.error(`Input directory does not exist: ${INPUT_DIR}`);
  process.exit(1);
}

const rawFiles = fs
  .readdirSync(INPUT_DIR)
  .filter((f) => f.toLowerCase().endsWith('.glb'))
  .sort();

if (rawFiles.length === 0) {
  console.log(`No .glb files found in ${INPUT_DIR}. Place Hunyuan3D exports there (e.g. lulu.glb, lumei.glb) and re-run.`);
  process.exit(0);
}

const imported = {};

// Retain any previously imported models already in public/models/characters
for (const id of Object.keys(CHARACTER_SPECS)) {
  const existing = path.join(PUBLIC_MODELS_DIR, `${id}.glb`);
  if (fs.existsSync(existing)) {
    imported[id] = CHARACTER_SPECS[id].targetHeight;
  }
}

for (const file of rawFiles) {
  const id = matchCharacterId(file);
  if (!id) {
    console.warn(`[SKIP] Cannot match character ID from filename: ${file}`);
    continue;
  }
  const srcPath = path.join(INPUT_DIR, file);
  const dstPath = path.join(PUBLIC_MODELS_DIR, `${id}.glb`);
  const origKB = (fs.statSync(srcPath).size / 1024).toFixed(1);

  console.log(`\nOptimizing ${file} -> ${id}.glb (${origKB} KB raw)...`);
  try {
    // Draco 几何压缩 + 512px WebP 纹理压缩 + 网格轻度减面，保证每个盲盒模型约 250~500 KB
    execFileSync(
      process.platform === 'win32' ? 'npx.cmd' : 'npx',
      [
        '--yes',
        '@gltf-transform/cli',
        'optimize',
        srcPath,
        dstPath,
        '--compress',
        'draco',
        '--texture-compress',
        'webp',
        '--texture-size',
        '1024',
        '--simplify-ratio',
        '0.45',
        '--simplify-error',
        '0.001',
      ],
      { stdio: 'inherit', cwd: PROJECT_ROOT, shell: process.platform === 'win32' }
    );
  } catch {
    console.warn(`[FALLBACK] gltf-transform optimize failed for ${file}; retrying Draco + WebP without simplify...`);
    execFileSync(
      process.platform === 'win32' ? 'npx.cmd' : 'npx',
      [
        '--yes',
        '@gltf-transform/cli',
        'optimize',
        srcPath,
        dstPath,
        '--compress',
        'draco',
        '--texture-compress',
        'webp',
        '--texture-size',
        '1024',
        '--simplify',
        'false',
      ],
      { stdio: 'inherit', cwd: PROJECT_ROOT, shell: process.platform === 'win32' }
    );
  }

  const finalKB = (fs.statSync(dstPath).size / 1024).toFixed(1);
  console.log(`✓ ${id}.glb ready: ${origKB} KB -> ${finalKB} KB`);
  imported[id] = CHARACTER_SPECS[id].targetHeight;
}

const entriesCode = Object.entries(imported)
  .map(([id, h]) => `  ${id}: { url: './models/characters/${id}.glb', targetHeight: ${h}, yawOffset: 0 },`)
  .join('\n');

const manifestContent = `import type { CharacterId } from './CuteCharacters';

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
${entriesCode}
};
`;

fs.writeFileSync(MANIFEST_PATH, manifestContent, 'utf8');
console.log(`\nUpdated manifest with ${Object.keys(imported).length} GLB character(s): ${Object.keys(imported).join(', ')}`);
