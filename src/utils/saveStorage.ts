import { TREE_THEMES, type TreeThemeId } from '../scene/ChristmasTree';
import { MOOD_PRESETS, type MoodId } from '../scene/WinterAtmosphere';
import { CHARACTER_ROSTER, type CharacterId } from '../scene/CuteCharacters';
import { COMIC_BLIND_BOX_CARDS, GASHAPON_PRIZES } from '../scene/interactionState';
import type { WishLanternData } from '../scene/WishLanterns';
import type { InventoryMap } from '../components/InteractionOverlays';
import type { StoryRouteId, StoryStampId } from '../scene/storyRoutes';

export const SAVE_STORAGE_KEY = 'christmas_wonderland_save_v1';

export interface WonderlandSaveState {
  version: 1;
  updatedAt: number;
  treeTheme: TreeThemeId;
  autoRotateTheme: boolean;
  mood: MoodId;
  masterMuted: boolean;
  playerCharacter: CharacterId;
  coins: number;
  inventory: InventoryMap;
  unlockedBlindBoxes: CharacterId[];
  unlockedGashapons: string[];
  unlockedComicCards: number[];
  wishLanterns: WishLanternData[];
  completedRoutes: StoryRouteId[];
  unlockedStamps: StoryStampId[];
}

export const DEFAULT_INVENTORY: InventoryMap = {
  sweetpotato: 1,
  sausage: 1,
  butterbeer: 1,
  firework: 2,
  apple: 1,
};

export const DEFAULT_SAVE_STATE: WonderlandSaveState = {
  version: 1,
  updatedAt: 0,
  treeTheme: 'emerald',
  autoRotateTheme: false,
  mood: 'classic',
  masterMuted: false,
  playerCharacter: 'lulu',
  coins: 500,
  inventory: { ...DEFAULT_INVENTORY },
  unlockedBlindBoxes: ['lulu'],
  unlockedGashapons: [],
  unlockedComicCards: [1],
  wishLanterns: [],
  completedRoutes: [],
  unlockedStamps: [],
};

const VALID_THEME_IDS = new Set<string>(TREE_THEMES.map((t) => t.id));
const VALID_MOOD_IDS = new Set<string>(MOOD_PRESETS.map((m) => m.id));
const VALID_CHAR_IDS = new Set<string>(CHARACTER_ROSTER.map((c) => c.id));
const VALID_GASHAPON_IDS = new Set<string>(GASHAPON_PRIZES.map((p) => p.id));
const VALID_COMIC_IDS = new Set<number>(COMIC_BLIND_BOX_CARDS.map((c) => c.id));
const VALID_ROUTE_IDS = new Set<string>(['lulu-lumei', 'chiikawa-trio']);
const VALID_STAMP_IDS = new Set<string>(['sweetpotato', 'apple']);

function clampInt(val: unknown, fallback: number, min = 0, max = 999999): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(val)));
}

function sanitizeLanterns(raw: unknown): WishLanternData[] {
  if (!Array.isArray(raw)) return [];
  const result: WishLanternData[] = [];
  for (const item of raw.slice(-12)) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Partial<WishLanternData>;
    if (typeof obj.text !== 'string' || !obj.text.trim()) continue;
    result.push({
      id: typeof obj.id === 'string' && obj.id ? obj.id : `saved-${result.length}-${Date.now()}`,
      text: obj.text.slice(0, 40),
      createdAt: typeof obj.createdAt === 'number' && Number.isFinite(obj.createdAt) ? obj.createdAt : Date.now(),
      startX: typeof obj.startX === 'number' && Number.isFinite(obj.startX) ? obj.startX : 0,
      startZ: typeof obj.startZ === 'number' && Number.isFinite(obj.startZ) ? obj.startZ : 12,
      hue: typeof obj.hue === 'string' && obj.hue.startsWith('#') ? obj.hue : '#ffd98a',
    });
  }
  return result;
}

/**
 * 读取并严格校验本地存档（兼容隐私模式、JSON 损坏或旧版本字段缺失）
 */
export function loadWonderlandSave(): { data: WonderlandSaveState; hasSavedData: boolean } {
  try {
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) {
      return { data: { ...DEFAULT_SAVE_STATE, inventory: { ...DEFAULT_INVENTORY } }, hasSavedData: false };
    }
    const parsed = JSON.parse(raw) as Partial<WonderlandSaveState> | null;
    if (!parsed || typeof parsed !== 'object') {
      return { data: { ...DEFAULT_SAVE_STATE, inventory: { ...DEFAULT_INVENTORY } }, hasSavedData: false };
    }

    const rawInv = (parsed.inventory ?? {}) as Partial<InventoryMap>;
    const inventory: InventoryMap = {
      sweetpotato: clampInt(rawInv.sweetpotato, DEFAULT_INVENTORY.sweetpotato, 0, 99),
      sausage: clampInt(rawInv.sausage, DEFAULT_INVENTORY.sausage, 0, 99),
      butterbeer: clampInt(rawInv.butterbeer, DEFAULT_INVENTORY.butterbeer, 0, 99),
      firework: clampInt(rawInv.firework, DEFAULT_INVENTORY.firework, 0, 99),
      apple: clampInt(rawInv.apple, DEFAULT_INVENTORY.apple, 0, 99),
    };

    const blindBoxes = Array.isArray(parsed.unlockedBlindBoxes)
      ? Array.from(
          new Set(
            parsed.unlockedBlindBoxes.filter(
              (id): id is CharacterId => typeof id === 'string' && VALID_CHAR_IDS.has(id)
            )
          )
        )
      : [...DEFAULT_SAVE_STATE.unlockedBlindBoxes];
    if (blindBoxes.length === 0) blindBoxes.push('lulu');

    const gashapons = Array.isArray(parsed.unlockedGashapons)
      ? Array.from(
          new Set(
            parsed.unlockedGashapons.filter(
              (id): id is string => typeof id === 'string' && VALID_GASHAPON_IDS.has(id)
            )
          )
        )
      : [];

    const comics = Array.isArray(parsed.unlockedComicCards)
      ? Array.from(
          new Set(
            parsed.unlockedComicCards.filter(
              (id): id is number => typeof id === 'number' && VALID_COMIC_IDS.has(id)
            )
          )
        ).sort((a, b) => a - b)
      : [...DEFAULT_SAVE_STATE.unlockedComicCards];
    if (comics.length === 0) comics.push(1);

    const data: WonderlandSaveState = {
      version: 1,
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
      treeTheme:
        typeof parsed.treeTheme === 'string' && VALID_THEME_IDS.has(parsed.treeTheme)
          ? (parsed.treeTheme as TreeThemeId)
          : DEFAULT_SAVE_STATE.treeTheme,
      autoRotateTheme: Boolean(parsed.autoRotateTheme),
      mood:
        typeof parsed.mood === 'string' && VALID_MOOD_IDS.has(parsed.mood)
          ? (parsed.mood as MoodId)
          : DEFAULT_SAVE_STATE.mood,
      masterMuted: Boolean(parsed.masterMuted),
      playerCharacter:
        typeof parsed.playerCharacter === 'string' && VALID_CHAR_IDS.has(parsed.playerCharacter)
          ? (parsed.playerCharacter as CharacterId)
          : DEFAULT_SAVE_STATE.playerCharacter,
      coins: clampInt(parsed.coins, DEFAULT_SAVE_STATE.coins, 0, 999999),
      inventory,
      unlockedBlindBoxes: blindBoxes,
      unlockedGashapons: gashapons,
      unlockedComicCards: comics,
      wishLanterns: sanitizeLanterns(parsed.wishLanterns),
      completedRoutes: Array.isArray(parsed.completedRoutes)
        ? Array.from(
            new Set(
              parsed.completedRoutes.filter(
                (id): id is StoryRouteId => typeof id === 'string' && VALID_ROUTE_IDS.has(id)
              )
            )
          )
        : [],
      unlockedStamps: Array.isArray(parsed.unlockedStamps)
        ? Array.from(
            new Set(
              parsed.unlockedStamps.filter(
                (id): id is StoryStampId => typeof id === 'string' && VALID_STAMP_IDS.has(id)
              )
            )
          )
        : [],
    };

    return { data, hasSavedData: true };
  } catch {
    return { data: { ...DEFAULT_SAVE_STATE, inventory: { ...DEFAULT_INVENTORY } }, hasSavedData: false };
  }
}

export function persistWonderlandSave(
  state: Omit<WonderlandSaveState, 'version' | 'updatedAt'>
): void {
  try {
    const payload: WonderlandSaveState = {
      ...state,
      version: 1,
      updatedAt: Date.now(),
      wishLanterns: state.wishLanterns.slice(-12),
    };
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // 忽略无痕模式或存储空间不足错误，不影响主体验
  }
}

export function clearWonderlandSave(): void {
  try {
    window.localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // ignore
  }
}
