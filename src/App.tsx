import { useState, useRef, useEffect, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette, BrightnessContrast, HueSaturation, SMAA } from '@react-three/postprocessing';
import * as THREE from 'three';

import { WinterAtmosphere, MOOD_PRESETS, type MoodId } from './scene/WinterAtmosphere';
import { LuminousPathway } from './scene/LuminousPathway';
import { HogsmeadePlaza } from './scene/HogsmeadePlaza';
import { HogwartsCastleBackdrop } from './scene/HogwartsCastleBackdrop';
import { FrozenIceLake } from './scene/FrozenIceLake';
import { IceCrystalPalace } from './scene/IceCrystalPalace';
import { LuminousFerrisWheel } from './scene/LuminousFerrisWheel';
import { AlpineCableCar } from './scene/AlpineCableCar';
import { ChristmasTree, TREE_THEMES, type TreeThemeId } from './scene/ChristmasTree';
import { CameraRig, type CameraMode } from './scene/CameraRig';
import { TreePhotoGallery } from './scene/TreePhotoGallery';
import { WishLanterns, type WishLanternData } from './scene/WishLanterns';
import { ChristmasFireworks } from './scene/ChristmasFireworks';
import { CHARACTER_ROSTER, type CharacterGroup, type CharacterId } from './scene/CuteCharacters';
import {
  CHARACTER_DIALOGUES,
  COMIC_BLIND_BOX_CARDS,
  GASHAPON_PRIZES,
  INTERIOR_SHOP_SPOTS,
  SHOP_ITEMS,
  cableCarLiveState,
  enqueueFireworks,
  triggerPlayerEmote,
  type GashaponPrize,
  type InteriorShopId,
  type NearbyTarget,
  type ShopId,
  type ShopItemId,
} from './scene/interactionState';
import { ChristmasLetterOverlay } from './components/ChristmasLetterOverlay';
import { PhotoLightbox, WishModal } from './components/PhotoLightbox';
import {
  CableCarRideHud,
  ChristmasShopModal,
  FerrisRideHud,
  InventoryHudBar,
  LandmarkInteriorHud,
  NearbyPromptPill,
  NpcDialogueModal,
  type InventoryMap,
} from './components/InteractionOverlays';
import {
  BlindBoxUnboxModal,
  BoutiqueApparelModal,
  ComicBlindBoxModal,
  GashaponPrizeModal,
  ShopInteriorHud,
  type BoutiqueApparelLine,
} from './components/ShopInteriorOverlays';
import { audioEngine } from './utils/audioEngine';
import { ErrorBoundary } from './components/ErrorBoundary';
import { StoryQuestBar, StoryStepModal } from './components/StoryQuestOverlay';
import {
  STORY_ROUTES,
  type StoryRouteId,
  type StoryStampId,
  type StoryStepId,
} from './scene/storyRoutes';
import {
  DEFAULT_INVENTORY,
  DEFAULT_SAVE_STATE,
  clearWonderlandSave,
  loadWonderlandSave,
  persistWonderlandSave,
} from './utils/saveStorage';

const buttonStyle = (active = false): React.CSSProperties => ({
  padding: '8px 13px',
  backgroundColor: active ? 'rgba(245, 200, 105, 0.92)' : 'rgba(10, 16, 30, 0.68)',
  border: '1px solid rgba(245, 200, 105, 0.52)',
  borderRadius: '8px',
  color: active ? '#15141e' : '#f7dda0',
  fontFamily: '"Noto Serif SC", Georgia, serif',
  fontSize: '12px',
  fontWeight: 600,
  letterSpacing: '0.8px',
  cursor: 'pointer',
  backdropFilter: 'blur(8px)',
  transition: 'all 0.2s ease',
  whiteSpace: 'nowrap',
});

const CHARACTER_GROUPS: CharacterGroup[] = [
  '噜噜 & 噜妹',
  'Chiikawa 三小只',
  '轻松熊 & 熊妹',
  '角落生物',
];

export default function GrandTreeApp() {
  const [initialSave] = useState(() => loadWonderlandSave());
  const [webglContextLost, setWebglContextLost] = useState(false);

  const [letterVisible, setLetterVisible] = useState(true);
  const [sceneState, setSceneState] = useState<'CHAOS' | 'FORMED'>('FORMED');
  const [cameraMode, setCameraMode] = useState<CameraMode>('PLAZA_ORBIT');
  const [walkTrigger, setWalkTrigger] = useState(0);

  // 五大情感功能状态（自动从 localStorage 恢复偏好与心愿记录）
  const [treeTheme, setTreeTheme] = useState<TreeThemeId>(initialSave.data.treeTheme);
  const [autoRotateTheme, setAutoRotateTheme] = useState(initialSave.data.autoRotateTheme);
  const [mood, setMood] = useState<MoodId>(initialSave.data.mood);
  const [heartWallMode, setHeartWallMode] = useState(false);
  const [heartPage, setHeartPage] = useState<0 | 1>(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [wishModalOpen, setWishModalOpen] = useState(false);
  const [wishLanterns, setWishLanterns] = useState<WishLanternData[]>(initialSave.data.wishLanterns);
  const [musicEnabled, setMusicEnabled] = useState(false);
  const [masterMuted, setMasterMuted] = useState(initialSave.data.masterMuted);
  const [toast, setToast] = useState('');

  // 12 位动画主角切换状态
  const [playerCharacter, setPlayerCharacter] = useState<CharacterId>(initialSave.data.playerCharacter);
  const [drawerOpen, setDrawerOpen] = useState<'none' | 'style' | 'characters' | 'places' | 'tools'>('none');
  const [hudHidden, setHudHidden] = useState(false);

  // 集市商店、随身背包、角色对话与摩天轮乘坐状态（自动持久化）
  const [coins, setCoins] = useState(initialSave.data.coins);
  const [inventory, setInventory] = useState<InventoryMap>(initialSave.data.inventory);
  const [nearbyTarget, setNearbyTarget] = useState<NearbyTarget | null>(null);
  const [activeShopId, setActiveShopId] = useState<ShopId | null>(null);
  const [activeDialogue, setActiveDialogue] = useState<{
    charId: CharacterId;
    text: string;
    lineIdx: number;
    isGiftReply?: boolean;
  } | null>(null);
  const [ferrisAltitude, setFerrisAltitude] = useState(12);
  const [ferrisCameraInside, setFerrisCameraInside] = useState(true);
  const [cableCarCameraInside, setCableCarCameraInside] = useState(true);
  const [cableCarProgress, setCableCarProgress] = useState(0);
  const [cableCarAltitude, setCableCarAltitude] = useState(4);
  const [treeLightWave, setTreeLightWave] = useState(0);

  // 可推门 3D 室内小店 + 盲盒 / 发光扭蛋机 / 9 张奇境漫画盲盒 / 服装屋赏析状态
  const [activeInteriorShop, setActiveInteriorShop] = useState<InteriorShopId | null>(null);
  const [unlockedBlindBoxes, setUnlockedBlindBoxes] = useState<CharacterId[]>(
    initialSave.data.unlockedBlindBoxes
  );
  const [blindBoxResult, setBlindBoxResult] = useState<{
    charId: CharacterId;
    isNew: boolean;
    rarity: 'SSR' | 'SR' | 'R';
  } | null>(null);
  const [unlockedGashapons, setUnlockedGashapons] = useState<string[]>(
    initialSave.data.unlockedGashapons
  );
  const [gashaponResult, setGashaponResult] = useState<{
    prize: GashaponPrize;
    isNew: boolean;
  } | null>(null);
  const [comicModalOpen, setComicModalOpen] = useState(false);
  const [unlockedComicCards, setUnlockedComicCards] = useState<number[]>(
    initialSave.data.unlockedComicCards
  );
  const [activeComicCardId, setActiveComicCardId] = useState<number | null>(
    initialSave.data.unlockedComicCards[0] ?? 1
  );
  const [activeApparelLine, setActiveApparelLine] = useState<BoutiqueApparelLine | null>(null);

  // 双主角叙事小游戏状态（线 A 噜噜/噜妹线 & 线 B 吉伊三人组线，印章自动持久化）
  const [activeStoryRoute, setActiveStoryRoute] = useState<StoryRouteId>('lulu-lumei');
  const [storyStepIndexByRoute, setStoryStepIndexByRoute] = useState<Record<StoryRouteId, number>>(() => ({
    'lulu-lumei': initialSave.data.completedRoutes.includes('lulu-lumei') ? 5 : 0,
    'chiikawa-trio': initialSave.data.completedRoutes.includes('chiikawa-trio') ? 5 : 0,
  }));
  const [completedRoutes, setCompletedRoutes] = useState<StoryRouteId[]>(initialSave.data.completedRoutes);
  const [unlockedStamps, setUnlockedStamps] = useState<StoryStampId[]>(initialSave.data.unlockedStamps);
  const [activeStoryModalStep, setActiveStoryModalStep] = useState<StoryStepId | null>(null);
  const [appleShakePulse, setAppleShakePulse] = useState(0);

  const canvasWrapRef = useRef<HTMLDivElement>(null);
  const webglCleanupRef = useRef<(() => void) | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? '' : prev));
    }, 2600);
  }, []);

  // 同步静音偏好到音频引擎
  useEffect(() => {
    audioEngine.setMasterMuted(masterMuted);
  }, [masterMuted]);

  // 监听 WebGL 上下文事件卸载清理
  useEffect(() => {
    return () => {
      webglCleanupRef.current?.();
      webglCleanupRef.current = null;
    };
  }, []);

  // 自动持久化全部金币、背包、图鉴收藏、心愿天灯与个性化偏好到 localStorage
  useEffect(() => {
    persistWonderlandSave({
      treeTheme,
      autoRotateTheme,
      mood,
      masterMuted,
      playerCharacter,
      coins,
      inventory,
      unlockedBlindBoxes,
      unlockedGashapons,
      unlockedComicCards,
      wishLanterns,
      completedRoutes,
      unlockedStamps,
    });
  }, [
    treeTheme,
    autoRotateTheme,
    mood,
    masterMuted,
    playerCharacter,
    coins,
    inventory,
    unlockedBlindBoxes,
    unlockedGashapons,
    unlockedComicCards,
    wishLanterns,
    completedRoutes,
    unlockedStamps,
  ]);

  const resetSaveProgress = useCallback(() => {
    clearWonderlandSave();
    setTreeTheme(DEFAULT_SAVE_STATE.treeTheme);
    setAutoRotateTheme(DEFAULT_SAVE_STATE.autoRotateTheme);
    setMood(DEFAULT_SAVE_STATE.mood);
    setMasterMuted(DEFAULT_SAVE_STATE.masterMuted);
    setPlayerCharacter(DEFAULT_SAVE_STATE.playerCharacter);
    setCoins(DEFAULT_SAVE_STATE.coins);
    setInventory({ ...DEFAULT_INVENTORY });
    setUnlockedBlindBoxes([...DEFAULT_SAVE_STATE.unlockedBlindBoxes]);
    setUnlockedGashapons([]);
    setUnlockedComicCards([...DEFAULT_SAVE_STATE.unlockedComicCards]);
    setActiveComicCardId(1);
    setWishLanterns([]);
    setCompletedRoutes([]);
    setUnlockedStamps([]);
    setStoryStepIndexByRoute({ 'lulu-lumei': 0, 'chiikawa-trio': 0 });
    setActiveStoryModalStep(null);
    audioEngine.playSwitchChime();
    showToast('🧹 已重置全部本地存档，恢复默认初始状态');
  }, [showToast]);

  const handleSelectStoryRoute = useCallback(
    (routeId: StoryRouteId) => {
      setActiveStoryRoute(routeId);
      setActiveStoryModalStep(null);
      const cfg = STORY_ROUTES[routeId];
      setPlayerCharacter(cfg.leadCharacter);
      audioEngine.playSwitchChime();
      showToast(`📖 已切换剧情线：${cfg.name}（${cfg.moodTag}）`);
    },
    [showToast]
  );

  const handleCompleteStoryStep = useCallback(
    (stepId: StoryStepId, meta: { easterEgg?: boolean }) => {
      const cfg = STORY_ROUTES[activeStoryRoute];
      const idx = cfg.steps.findIndex((s) => s.id === stepId);
      if (idx < 0) return;

      if (stepId === 'roast') {
        setInventory((prev) => ({ ...prev, sweetpotato: prev.sweetpotato + 1 }));
      } else if (stepId === 'enchant') {
        setInventory((prev) => ({ ...prev, apple: prev.apple + 1 }));
      }

      if (stepId === 'finale') {
        setStoryStepIndexByRoute((prev) => ({ ...prev, [activeStoryRoute]: cfg.steps.length }));
        setCompletedRoutes((prev) => (prev.includes(activeStoryRoute) ? prev : [...prev, activeStoryRoute]));
        setUnlockedStamps((prev) =>
          prev.includes(cfg.stampReward) ? prev : [...prev, cfg.stampReward]
        );
        setTreeLightWave((v) => v + 1);
        setCoins((c) => c + 120);
        enqueueFireworks({
          count: cfg.finaleFireworkShape === 'heart' ? 7 : 9,
          originX: cfg.finaleFireworkShape === 'heart' ? 0 : 11.8,
          originZ: -26,
          highAltitude: false,
          shape: cfg.finaleFireworkShape,
        });
        showToast(
          cfg.finaleFireworkShape === 'heart'
            ? `💝 暖金色 3D 爱心大烟花绽放！已盖章解锁「${cfg.stampEmoji} ${cfg.stampTitle}」并开启树下双线彩蛋！`
            : `🎇 乌萨奇误触烟花箱引发五彩大乱舞！已盖章解锁「${cfg.stampEmoji} ${cfg.stampTitle}」！`
        );
      } else {
        setStoryStepIndexByRoute((prev) => ({
          ...prev,
          [activeStoryRoute]: Math.max(prev[activeStoryRoute], idx + 1),
        }));
        setActiveStoryModalStep(null);
        showToast(
          meta.easterEgg && cfg.steps[idx].easterEggLine
            ? cfg.steps[idx].easterEggLine!
            : `✅ 完成「${cfg.steps[idx].shortTitle}」！继续下一步吧～`
        );
      }
    },
    [activeStoryRoute, showToast]
  );

  // 自动轮换圣诞树换装（可选开关）
  useEffect(() => {
    if (!autoRotateTheme) return;
    const timer = window.setInterval(() => {
      setTreeTheme((cur) => {
        const idx = TREE_THEMES.findIndex((t) => t.id === cur);
        return TREE_THEMES[(idx + 1) % TREE_THEMES.length].id;
      });
    }, 9000);
    return () => window.clearInterval(timer);
  }, [autoRotateTheme]);

  const launchWishLantern = useCallback(
    (wishText: string) => {
      const hues = ['#ffd98a', '#ffbe78', '#ffd0a6', '#ffe49e'];
      const item: WishLanternData = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        text: wishText,
        createdAt: Date.now(),
        startX: (Math.random() - 0.5) * 9,
        startZ: 10 + Math.random() * 5,
        hue: hues[Math.floor(Math.random() * hues.length)],
      };
      setWishLanterns((prev) => [...prev.slice(-12), item]);
      audioEngine.playLanternRelease();
      showToast(`🏮 心愿天灯已升空：「${wishText}」`);
    },
    [showToast]
  );

  const handleEnterFromLetter = useCallback(
    (wishText: string) => {
      setLetterVisible(false);
      setMusicEnabled(true);
      setCameraMode('WALK_IN');
      setWalkTrigger((v) => v + 1);
      launchWishLantern(wishText);
    },
    [launchWishLantern]
  );

  const handleWalkComplete = useCallback(() => {
    setCameraMode('PLAZA_ORBIT');
  }, []);

  const handleUserInteract = useCallback(() => {
    setCameraMode((cur) => (cur === 'WALK_IN' ? 'PLAZA_ORBIT' : cur));
  }, []);

  const triggerWalkIn = useCallback(() => {
    setHeartWallMode(false);
    setCameraMode('WALK_IN');
    setWalkTrigger((v) => v + 1);
  }, []);

  const toggleHeartWall = useCallback(() => {
    setHeartWallMode((prev) => {
      const next = !prev;
      if (next) {
        setCameraMode('HEART_WALL');
        audioEngine.playHeartReveal();
        showToast('♥ 3D 玫瑰金照片爱心墙已展开（点击任意照片可高清查看全部 30 张）');
      } else {
        setCameraMode('PLAZA_ORBIT');
        audioEngine.playSwitchChime();
      }
      return next;
    });
  }, [showToast]);

  const cycleMood = useCallback(() => {
    setMood((cur) => {
      const idx = MOOD_PRESETS.findIndex((m) => m.id === cur);
      const next = MOOD_PRESETS[(idx + 1) % MOOD_PRESETS.length];
      audioEngine.playSwitchChime();
      showToast(`✨ 氛围已切换：${next.name}`);
      return next.id;
    });
  }, [showToast]);

  const toggleMusic = useCallback(() => {
    setMusicEnabled((prev) => {
      const next = !prev;
      if (next && masterMuted) {
        setMasterMuted(false);
        audioEngine.setMasterMuted(false);
      }
      audioEngine.setMusicEnabled(next);
      showToast(next ? '🎵 圣诞八音盒音乐已开启' : '🎵 圣诞背景音乐已关闭');
      return next;
    });
  }, [masterMuted, showToast]);

  const toggleMasterMute = useCallback(() => {
    setMasterMuted((prev) => {
      const next = !prev;
      audioEngine.setMasterMuted(next);
      showToast(next ? '🔇 已开启全局总静音（所有声景与音效已静音）' : '🔊 已恢复全局立体声景与音效');
      return next;
    });
  }, [showToast]);

  const enterInteriorShop = useCallback(
    (id: InteriorShopId) => {
      const spot = INTERIOR_SHOP_SPOTS.find((s) => s.id === id);
      setActiveShopId(null);
      setActiveDialogue(null);
      setDrawerOpen('none');
      setHeartWallMode(false);
      setActiveInteriorShop(id);
      setCameraMode('INTERIOR_SHOP');
      audioEngine.setIndoorAcoustic(true, true);
      if (spot) {
        showToast(`🔔 叮铃铃～ 欢迎推门进入 ${spot.emoji}「${spot.name}」（拖拽可 360° 环视精致室内！）`);
      }
    },
    [showToast]
  );

  const exitInteriorShop = useCallback(() => {
    audioEngine.setIndoorAcoustic(false, false);
    setActiveInteriorShop(null);
    setBlindBoxResult(null);
    setGashaponResult(null);
    setComicModalOpen(false);
    setActiveApparelLine(null);
    setCameraMode('EXPLORE');
    audioEngine.playSwitchChime();
    showToast('🚪 已推门回到暖灯圣诞街，继续自由漫步吧！');
  }, [showToast]);

  const openBlindBox = useCallback(() => {
    const remaining = CHARACTER_ROSTER.filter((c) => !unlockedBlindBoxes.includes(c.id));
    const pool = remaining.length > 0 && Math.random() < 0.8 ? remaining : CHARACTER_ROSTER;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    const isNew = !unlockedBlindBoxes.includes(picked.id);
    const rarity: 'SSR' | 'SR' | 'R' =
      picked.id === 'lulu' || picked.id === 'lumei' || picked.id === 'chiikawa'
        ? 'SSR'
        : picked.group === 'Chiikawa 三小只' || picked.group === '轻松熊 & 熊妹'
        ? 'SR'
        : 'R';
    if (isNew) {
      setUnlockedBlindBoxes((prev) => [...prev, picked.id]);
    }
    setBlindBoxResult({ charId: picked.id, isNew, rarity });
    audioEngine.playBlindBoxOpen();
  }, [unlockedBlindBoxes]);

  const spinGashapon = useCallback(() => {
    const remaining = GASHAPON_PRIZES.filter((p) => !unlockedGashapons.includes(p.id));
    const pool = remaining.length > 0 && Math.random() < 0.8 ? remaining : GASHAPON_PRIZES;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    const isNew = !unlockedGashapons.includes(picked.id);
    if (isNew) {
      setUnlockedGashapons((prev) => [...prev, picked.id]);
    }
    setGashaponResult({ prize: picked, isNew });
    audioEngine.playGashaponCrank();
  }, [unlockedGashapons]);

  const drawComicCard = useCallback(() => {
    const remaining = COMIC_BLIND_BOX_CARDS.filter((c) => !unlockedComicCards.includes(c.id));
    const pool = remaining.length > 0 ? remaining : COMIC_BLIND_BOX_CARDS;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    if (!unlockedComicCards.includes(picked.id)) {
      setUnlockedComicCards((prev) => [...prev, picked.id].sort((a, b) => a - b));
    }
    setActiveComicCardId(picked.id);
    setComicModalOpen(true);
    audioEngine.playBlindBoxOpen();
    showToast(`✨ 拆出奇境主题漫画卡 No.0${picked.id}「${picked.title}」！`);
  }, [unlockedComicCards, showToast]);

  const unlockAllComicCards = useCallback(() => {
    setUnlockedComicCards(COMIC_BLIND_BOX_CARDS.map((c) => c.id));
    setActiveComicCardId(1);
    audioEngine.playHeartReveal();
    showToast('🖼️ 全部 9 张「圣诞小镇 + 动画小伙伴」奇境主题漫画盲盒已全部解锁！');
  }, [showToast]);

  const selectCharacter = useCallback(
    (id: CharacterId) => {
      if (activeInteriorShop) {
        audioEngine.setIndoorAcoustic(false, false);
        setActiveInteriorShop(null);
      }
      setBlindBoxResult(null);
      setPlayerCharacter(id);
      setHeartWallMode(false);
      setCameraMode('EXPLORE');
      audioEngine.playSwitchChime();
      const meta = CHARACTER_ROSTER.find((c) => c.id === id);
      if (meta) showToast(`${meta.emoji} 已切换操控角色：${meta.name}（WASD 移动 · Shift 奔跑 · E 互动）`);
    },
    [activeInteriorShop, showToast]
  );

  const openNpcDialogue = useCallback((charId: CharacterId) => {
    const bank = CHARACTER_DIALOGUES[charId];
    const lineIdx = Math.floor(Math.random() * bank.lines.length);
    setActiveShopId(null);
    setActiveDialogue({ charId, text: bank.lines[lineIdx], lineIdx, isGiftReply: false });
    audioEngine.playNpcTalk();
  }, []);

  const nextNpcDialogueLine = useCallback(() => {
    setActiveDialogue((cur) => {
      if (!cur) return null;
      const bank = CHARACTER_DIALOGUES[cur.charId];
      const nextIdx = (cur.lineIdx + 1) % bank.lines.length;
      audioEngine.playNpcTalk();
      return { charId: cur.charId, text: bank.lines[nextIdx], lineIdx: nextIdx, isGiftReply: false };
    });
  }, []);

  const buyShopItem = useCallback(
    (itemId: ShopItemId) => {
      const spec = SHOP_ITEMS.find((i) => i.id === itemId);
      if (!spec) return;
      setCoins((c) => {
        if (c < spec.price) {
          showToast('🪙 金币不够啦，点上方「领圣诞老人红包」免费领 200 金币哦！');
          return c;
        }
        setInventory((inv) => ({ ...inv, [itemId]: (inv[itemId] ?? 0) + 1 }));
        audioEngine.playPurchase();
        showToast(`🛍️ 购买成功：${spec.emoji} ${spec.name}！`);
        return c - spec.price;
      });
    },
    [showToast]
  );

  const useInventoryItem = useCallback(
    (itemId: ShopItemId) => {
      const spec = SHOP_ITEMS.find((i) => i.id === itemId);
      if (!spec) return;
      if ((inventory[itemId] ?? 0) <= 0) {
        setActiveShopId('butterbeer-cart');
        return;
      }
      setInventory((inv) => ({ ...inv, [itemId]: Math.max(0, (inv[itemId] ?? 0) - 1) }));
      // 使用背包物品时若商店弹窗开着则自动收起，让玩家立刻看到 3D 动作与烟花喷射！
      setActiveShopId(null);
      if (itemId === 'firework') {
        enqueueFireworks({
          count: 6,
          fromPlayerGround: cameraMode === 'EXPLORE',
          originX: cameraMode === 'FERRIS_RIDE' ? 10 : 0,
          originZ: cameraMode === 'FERRIS_RIDE' ? -44 : -22,
          highAltitude: cameraMode === 'FERRIS_RIDE',
        });
        triggerPlayerEmote('firework', 3600);
        audioEngine.playFireworkBurst();
      } else if (itemId === 'apple') {
        triggerPlayerEmote('apple', 3000);
        audioEngine.playEatOrDrink();
      } else if (itemId === 'sweetpotato') {
        triggerPlayerEmote('sweetpotato', 3400);
        audioEngine.playEatOrDrink();
      } else {
        triggerPlayerEmote(itemId === 'butterbeer' ? 'drink' : 'eat', 3000);
        audioEngine.playEatOrDrink();
      }
      showToast(spec.useToast);
    },
    [inventory, cameraMode, showToast]
  );

  const giftItemToNpc = useCallback(
    (itemId: ShopItemId) => {
      if (!activeDialogue) return;
      if ((inventory[itemId] ?? 0) <= 0) return;
      const bank = CHARACTER_DIALOGUES[activeDialogue.charId];
      setInventory((inv) => ({ ...inv, [itemId]: Math.max(0, (inv[itemId] ?? 0) - 1) }));
      triggerPlayerEmote('gift', 2600);
      if (itemId === 'firework') {
        enqueueFireworks({ count: 4, originX: 0, originZ: -28 });
        audioEngine.playFireworkBurst();
      } else {
        audioEngine.playHeartReveal();
      }
      setActiveDialogue((cur) =>
        cur ? { ...cur, text: bank.giftReactions[itemId], isGiftReply: true } : null
      );
    },
    [activeDialogue, inventory]
  );

  const enterFerrisRide = useCallback(() => {
    setActiveShopId(null);
    setActiveDialogue(null);
    setDrawerOpen('none');
    setHeartWallMode(false);
    setActiveInteriorShop(null);
    setFerrisCameraInside(true);
    setCameraMode('FERRIS_RIDE');
    audioEngine.playHeartReveal();
    showToast('🎡 已坐进冰晶星空摩天轮透明吊舱！和小伙伴一起升至 44m 赏雪镇烟花～');
  }, [showToast]);

  const exitFerrisRide = useCallback(() => {
    setCameraMode('EXPLORE');
    audioEngine.playSwitchChime();
    showToast('🚪 已回到圣诞广场，继续自由漫步吧！');
  }, [showToast]);

  const enterCableCarRide = useCallback(
    (startFromSummit = false) => {
      setActiveShopId(null);
      setActiveDialogue(null);
      setDrawerOpen('none');
      setHeartWallMode(false);
      setActiveInteriorShop(null);
      audioEngine.setIndoorAcoustic(false, false);
      cableCarLiveState.progress = startFromSummit ? 0.98 : 0.02;
      cableCarLiveState.direction = startFromSummit ? -1 : 1;
      cableCarLiveState.speedBoost = false;
      setCableCarProgress(startFromSummit ? 98 : 2);
      setCableCarCameraInside(true);
      setCameraMode('CABLE_CAR_RIDE');
      audioEngine.playHeartReveal();
      showToast(
        startFromSummit
          ? '🚡 正在乘阿尔卑斯星空缆车返回圣诞小镇，沿途俯瞰镜面冰湖与灯火小镇～'
          : '🚡 已坐进阿尔卑斯城堡缆车！即将飞越镜面冰湖、掠过水晶宫直抵童话城堡！'
      );
    },
    [showToast]
  );

  const enterPalaceInterior = useCallback(() => {
    setActiveShopId(null);
    setActiveDialogue(null);
    setDrawerOpen('none');
    setHeartWallMode(false);
    setActiveInteriorShop(null);
    setCameraMode('PALACE_INTERIOR');
    audioEngine.setIndoorAcoustic(true, true);
    audioEngine.playHeartReveal();
    showToast('💎 欢迎步入极光暖金冰晶宫舞厅！拖拽 360° 欣赏冰晶王座、彩绘玫瑰窗与冰晶圣诞树～');
  }, [showToast]);

  const enterCastleInterior = useCallback(() => {
    setActiveShopId(null);
    setActiveDialogue(null);
    setDrawerOpen('none');
    setHeartWallMode(false);
    setActiveInteriorShop(null);
    setCameraMode('CASTLE_INTERIOR');
    audioEngine.setIndoorAcoustic(true, true);
    audioEngine.playHeartReveal();
    showToast('🏰 欢迎步入童话圣诞城堡大礼堂！48 支漂浮魔法蜡烛与温暖大壁炉正等你赏景～');
  }, [showToast]);

  const exitLandmarkInterior = useCallback(() => {
    audioEngine.setIndoorAcoustic(false, false);
    setCameraMode('EXPLORE');
    audioEngine.playSwitchChime();
    showToast('🚪 已返回暖灯圣诞广场！');
  }, [showToast]);

  const triggerTreeMagic = useCallback(() => {
    setTreeLightWave((v) => v + 1);
    audioEngine.playTrainWhistle();
    window.setTimeout(() => audioEngine.playTreeLightWave(), 360);
    showToast('🚂 呜——呜——！圣诞蒸汽小火车鸣笛，螺旋星光波浪正点亮整棵 22m 巨型圣诞树！');
  }, [showToast]);

  const launchSkyFireworkFromFerris = useCallback(() => {
    if ((inventory.firework ?? 0) > 0) {
      useInventoryItem('firework');
    } else {
      enqueueFireworks({ count: 5, originX: 8, originZ: -52, highAltitude: true });
      audioEngine.playFireworkBurst();
      showToast('🎇 摩天轮高空专属赠礼烟花已璀璨绽放！');
    }
  }, [inventory.firework, useInventoryItem, showToast]);

  const triggerNearbyInteract = useCallback(() => {
    if (cameraMode === 'FERRIS_RIDE' || cameraMode === 'CABLE_CAR_RIDE') {
      exitFerrisRide();
      return;
    }
    if (cameraMode === 'PALACE_INTERIOR' || cameraMode === 'CASTLE_INTERIOR') {
      exitLandmarkInterior();
      return;
    }
    if (cameraMode === 'INTERIOR_SHOP') {
      exitInteriorShop();
      return;
    }
    if (!nearbyTarget) return;
    if (nearbyTarget.kind === 'interior') {
      enterInteriorShop(nearbyTarget.shop.id);
    } else if (nearbyTarget.kind === 'cablecar') {
      enterCableCarRide(false);
    } else if (nearbyTarget.kind === 'palace') {
      enterPalaceInterior();
    } else if (nearbyTarget.kind === 'shop') {
      setActiveDialogue(null);
      setActiveShopId(nearbyTarget.shop.id);
      audioEngine.playSwitchChime();
    } else if (nearbyTarget.kind === 'npc') {
      openNpcDialogue(nearbyTarget.npc.charId);
    } else if (nearbyTarget.kind === 'ferris') {
      enterFerrisRide();
    }
  }, [
    cameraMode,
    nearbyTarget,
    exitFerrisRide,
    exitLandmarkInterior,
    exitInteriorShop,
    enterInteriorShop,
    enterCableCarRide,
    enterPalaceInterior,
    openNpcDialogue,
    enterFerrisRide,
  ]);

  const exportPostcard = useCallback(() => {
    const glCanvas = canvasWrapRef.current?.querySelector('canvas');
    if (!glCanvas) return;

    const w = glCanvas.width;
    const h = glCanvas.height;
    const out = document.createElement('canvas');
    out.width = w;
    out.height = h;
    const ctx = out.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(glCanvas, 0, 0, w, h);

    // 底部柔和暗金渐层
    const grad = ctx.createLinearGradient(0, h * 0.74, 0, h);
    grad.addColorStop(0, 'rgba(6, 10, 24, 0)');
    grad.addColorStop(1, 'rgba(6, 10, 24, 0.78)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, h * 0.74, w, h * 0.26);

    // 烫金明信片画框
    const pad = Math.round(Math.min(w, h) * 0.025);
    ctx.strokeStyle = 'rgba(245, 206, 128, 0.85)';
    ctx.lineWidth = Math.max(2, Math.round(w / 520));
    ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);

    // 圣诞祝福落款
    const titleSize = Math.max(24, Math.round(w * 0.024));
    ctx.font = `600 ${titleSize}px "Noto Serif SC", Georgia, serif`;
    ctx.fillStyle = '#fff0c8';
    ctx.textAlign = 'left';
    ctx.fillText('圣诞快乐，愿星光与初雪常伴你左右。', pad * 2, h - pad * 2.4);

    const subSize = Math.max(13, Math.round(w * 0.011));
    ctx.font = `${subSize}px Georgia, serif`;
    ctx.fillStyle = 'rgba(245, 212, 146, 0.82)';
    ctx.fillText('MERRY CHRISTMAS WONDERLAND · POSTCARD', pad * 2, h - pad * 1.45);

    const finalizeDownload = () => {
      const link = document.createElement('a');
      link.download = `christmas-wonderland-postcard-${Date.now()}.png`;
      link.href = out.toDataURL('image/png');
      link.click();

      audioEngine.playPostcardSnap();
      showToast('📮 已为你保存专属圣诞明信片 PNG！');
    };

    // 右下角加盖专属噜噜&噜妹圣诞童话纪念邮票
    const stampImg = new Image();
    stampImg.crossOrigin = 'anonymous';
    stampImg.onload = () => {
      const sw = Math.round(Math.min(w * 0.16, 220));
      const sh = Math.round(sw * 0.62);
      const sx = w - pad * 2 - sw;
      const sy = h - pad * 1.5 - sh - 18;
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
      ctx.shadowBlur = 16;
      ctx.fillStyle = '#fbf3e4';
      ctx.fillRect(sx - 6, sy - 6, sw + 12, sh + 24);
      ctx.shadowBlur = 0;
      ctx.drawImage(stampImg, sx, sy, sw, sh);
      ctx.strokeStyle = 'rgba(212, 168, 86, 0.85)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(sx - 6, sy - 6, sw + 12, sh + 24);
      ctx.fillStyle = '#7c2429';
      ctx.font = `600 ${Math.max(10, Math.round(sw * 0.068))}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.fillText('NORTH POLE · DEC 25', sx + sw * 0.5, sy + sh + 13);
      ctx.restore();
      finalizeDownload();
    };
    stampImg.onerror = finalizeDownload;
    stampImg.src = './art/letter-hero.webp';
  }, [showToast]);

  // 全局快捷键支持（L / W / M / B / H / [ / ]）
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (letterVisible || wishModalOpen || lightboxIndex !== null) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      const k = e.key.toLowerCase();
      if (k === 'escape') {
        setActiveShopId(null);
        setActiveDialogue(null);
        setDrawerOpen('none');
        setBlindBoxResult(null);
        setGashaponResult(null);
        setComicModalOpen(false);
        setActiveApparelLine(null);
      } else if (k === 'e') {
        if (activeShopId) setActiveShopId(null);
        else if (activeDialogue) setActiveDialogue(null);
        else triggerNearbyInteract();
      } else if (k === 'l') toggleHeartWall();
      else if (k === 'w' && cameraMode !== 'EXPLORE') setWishModalOpen(true);
      else if (k === 'm') cycleMood();
      else if (k === 'b') toggleMusic();
      else if (k === 'h') setHudHidden((v) => !v);
      else if (e.key === '[' || e.key === ']') {
        const idx = CHARACTER_ROSTER.findIndex((c) => c.id === playerCharacter);
        const step = e.key === ']' ? 1 : -1;
        const next = CHARACTER_ROSTER[(idx + step + CHARACTER_ROSTER.length) % CHARACTER_ROSTER.length];
        selectCharacter(next.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    letterVisible,
    wishModalOpen,
    lightboxIndex,
    activeShopId,
    activeDialogue,
    cameraMode,
    playerCharacter,
    toggleHeartWall,
    cycleMood,
    toggleMusic,
    selectCharacter,
    triggerNearbyInteract,
  ]);

  const currentCharMeta =
    CHARACTER_ROSTER.find((c) => c.id === playerCharacter) ?? CHARACTER_ROSTER[0];
  const currentThemeMeta =
    TREE_THEMES.find((t) => t.id === treeTheme) ?? TREE_THEMES[0];
  const currentMoodMeta =
    MOOD_PRESETS.find((m) => m.id === mood) ?? MOOD_PRESETS[0];

  return (
    <div
      style={{
        width: '100vw',
        height: '100vh',
        backgroundColor: '#040814',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div
        ref={canvasWrapRef}
        style={{ width: '100%', height: '100%', position: 'absolute', inset: 0, zIndex: 1 }}
      >
        <ErrorBoundary scope="3D 渲染画布保护" onResetStorage={clearWonderlandSave}>
          <Canvas
            shadows
            dpr={[1, 1.5]}
            camera={{ position: [0, 10.6, 33.4], fov: 54, near: 0.2, far: 460 }}
            gl={{
              antialias: false,
              powerPreference: 'high-performance',
              preserveDrawingBuffer: true,
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.06,
            }}
            onCreated={({ gl }) => {
              const canvas = gl.domElement;
              const onLost = (e: Event) => {
                e.preventDefault();
                setWebglContextLost(true);
              };
              const onRestored = () => {
                setWebglContextLost(false);
                showToast('✨ 显卡渲染上下文已恢复！');
              };
              canvas.addEventListener('webglcontextlost', onLost, false);
              canvas.addEventListener('webglcontextrestored', onRestored, false);
              webglCleanupRef.current?.();
              webglCleanupRef.current = () => {
                canvas.removeEventListener('webglcontextlost', onLost, false);
                canvas.removeEventListener('webglcontextrestored', onRestored, false);
              };
            }}
          >
          <WinterAtmosphere mood={mood} />
          {/* 512px 动态联动昼夜氛围 IBL 环境灯穹（实时为冰晶、玻璃、鎏金与湿石板提供物理级环境反射！） */}
          <Environment key={mood} resolution={256} frames={1} background={false}>
            <Lightformer
              form="ring"
              intensity={mood === 'day' ? 2.6 : mood === 'dusk' ? 2.5 : 2.35}
              color={
                mood === 'day'
                  ? '#fff8ec'
                  : mood === 'dusk'
                  ? '#ff9d62'
                  : mood === 'aurora'
                  ? '#68f2d4'
                  : mood === 'rosy'
                  ? '#ffb2cc'
                  : '#ffd48c'
              }
              position={[0, 14, 8]}
              scale={18}
              target={[0, 0, 0]}
            />
            <Lightformer
              form="circle"
              intensity={mood === 'day' ? 2.4 : 1.85}
              color={mood === 'day' ? '#cde8ff' : mood === 'dusk' ? '#b86ca8' : '#7ec2ff'}
              position={[-16, 12, -12]}
              scale={14}
              target={[0, 0, 0]}
            />
            <Lightformer
              form="circle"
              intensity={mood === 'day' ? 1.8 : 1.55}
              color={mood === 'silver' ? '#dceeff' : '#ffad5c'}
              position={[16, 8, 12]}
              scale={12}
              target={[0, 0, 0]}
            />
            <Lightformer
              form="rect"
              intensity={mood === 'day' ? 1.5 : 0.72}
              color={mood === 'day' ? '#dcebff' : '#2a3d6e'}
              position={[0, -6, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              scale={[36, 36, 1]}
            />
            <Lightformer
              form="rect"
              intensity={mood === 'aurora' ? 2.6 : mood === 'day' ? 1.2 : 1.05}
              color={mood === 'aurora' ? '#36f5c8' : mood === 'dusk' ? '#ff7a52' : '#5ca6ff'}
              position={[0, 22, -18]}
              rotation={[Math.PI / 3, 0, 0]}
              scale={[28, 6, 1]}
            />
          </Environment>

          {/* 暖金灯海湿润鹅卵石小路 + 精雕锻铁路灯 */}
          <LuminousPathway />

          {/* 冬日魔法广场 + 5 风格圣诞木屋群 + 教堂钟楼 + 烤红薯推车 + 环树蒸汽火车 + 透明玻璃 3D 室内小店 */}
          <HogsmeadePlaza
            onOpenShop={(shopId) => {
              setActiveDialogue(null);
              setActiveShopId(shopId);
              audioEngine.playSwitchChime();
            }}
            onTalkNpc={openNpcDialogue}
            onNotify={showToast}
            onTriggerTreeMagic={triggerTreeMagic}
            interiorCallbacks={{
              activeInterior: activeInteriorShop,
              onEnterShop: enterInteriorShop,
              onOpenBlindBox: openBlindBox,
              onSpinGashapon: spinGashapon,
              onOpenComicBoard: () => {
                setComicModalOpen(true);
                audioEngine.playSwitchChime();
              },
              onInspectApparel: (line) => {
                setActiveApparelLine(line);
                audioEngine.playSwitchChime();
              },
            }}
            storyLandmarks={{
              activeStep:
                STORY_ROUTES[activeStoryRoute].steps[storyStepIndexByRoute[activeStoryRoute]]?.id ?? null,
              appleShakePulse,
              completedRoutes,
              onInteractStep: (step) => {
                setActiveStoryModalStep(step);
                audioEngine.playSwitchChime();
              },
              onSnapGroupPhoto: () => {
                setCameraMode('PLAZA_ORBIT');
                setHeartWallMode(false);
                enqueueFireworks({ count: 6, originX: 0, originZ: -26, shape: 'heart' });
                showToast('📸 双线互通彩蛋触发！已为你拍下全员圣诞大合影明信片～');
                window.setTimeout(() => exportPostcard(), 450);
              },
            }}
          />

          {/* 实时镜面滑冰冰湖 + 零穿模可进入 360° 冰晶舞厅宫殿 + 透明坐舱星空摩天轮 + 直通城堡阿尔卑斯高空缆车 */}
          <FrozenIceLake />
          <IceCrystalPalace
            isInside={cameraMode === 'PALACE_INTERIOR'}
            onEnterPalace={enterPalaceInterior}
          />
          <LuminousFerrisWheel
            position={[27.5, 0, -69]}
            rotationY={-0.28}
            isRiding={cameraMode === 'FERRIS_RIDE'}
            ridingCharacter={playerCharacter}
            onBoardClick={enterFerrisRide}
          />
          <AlpineCableCar
            isRiding={cameraMode === 'CABLE_CAR_RIDE'}
            ridingCharacter={playerCharacter}
            onBoardClick={() => enterCableCarRide(false)}
            onArriveSummit={() => {
              audioEngine.playHeartReveal();
              showToast('🏰 阿尔卑斯缆车已抵达城堡山顶站！点下方「步入城堡大礼堂」即可走进室内～');
            }}
          />

          {/* 阿尔卑斯岩层雪山、石砌高架桥哥特城堡与可进入 360° 霍格沃茨风大礼堂室内 */}
          <HogwartsCastleBackdrop
            isInsideCastle={cameraMode === 'CASTLE_INTERIOR'}
            onEnterCastle={enterCastleInterior}
          />

          {/* 中央巨型圣诞树（5 种主题换装 + 立体挂饰 + 点击树星/火车触发螺旋星光波浪！） */}
          <ChristmasTree
            state={sceneState}
            theme={treeTheme}
            position={[0, 1.58, 0]}
            lightWaveTrigger={treeLightWave}
            onTriggerLightWave={triggerTreeMagic}
          />

          {/* 30 张专属照片：3D 挂树相框 & 玫瑰金 3D 照片爱心墙 */}
          <TreePhotoGallery
            heartMode={heartWallMode}
            heartPage={heartPage}
            onSelectPhoto={(idx) => setLightboxIndex(idx)}
          />

          {/* 许愿天灯 + 漫天圣诞 3D 烟花 */}
          <WishLanterns items={wishLanterns} />
          <ChristmasFireworks />

          {/* 镜头与第三人称 12 角色自由探索控制器（含踩雪脚印、小店/水晶宫/城堡室内环视、坐舱摩天轮与高空缆车！） */}
          <CameraRig
            mode={cameraMode}
            walkTrigger={walkTrigger}
            rotationSpeed={0}
            playerCharacter={playerCharacter}
            activeInteriorShop={activeInteriorShop}
            ferrisCameraInside={ferrisCameraInside}
            cableCarCameraInside={cableCarCameraInside}
            onWalkComplete={handleWalkComplete}
            onUserInteract={handleUserInteract}
            onNearbyTargetChange={setNearbyTarget}
            onFerrisAltitudeChange={setFerrisAltitude}
            onCableCarStatusChange={(pct, alt) => {
              setCableCarProgress(pct);
              setCableCarAltitude(alt);
            }}
          />

          {/* 电影级克制泛光 + 轻量 SMAA 形态学抗锯齿 + 胶片色调微调（禁用 mipmapBlur 零黑屏红线，高阈值 1.16 让灯星锐利、边缘顺滑不掉帧！） */}
          <EffectComposer multisampling={0}>
            <Bloom luminanceThreshold={1.16} luminanceSmoothing={0.22} intensity={0.58} />
            <BrightnessContrast brightness={0.012} contrast={0.075} />
            <HueSaturation saturation={0.08} />
            <Vignette eskil={false} offset={0.22} darkness={0.44} />
            <SMAA />
          </EffectComposer>
        </Canvas>
        </ErrorBoundary>
      </div>

      {/* WebGL 上下文意外丢失时的友好恢复提示 */}
      {webglContextLost && (
        <div
          role="alert"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 95,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(6, 10, 22, 0.86)',
            backdropFilter: 'blur(10px)',
            color: '#f8e2b2',
            fontFamily: '"Noto Serif SC", Georgia, serif',
          }}
        >
          <div
            style={{
              padding: '24px 28px',
              borderRadius: '16px',
              background: 'rgba(12, 20, 38, 0.94)',
              border: '1px solid rgba(245, 200, 118, 0.55)',
              textAlign: 'center',
              maxWidth: '400px',
            }}
          >
            <div style={{ fontSize: '30px', marginBottom: '8px' }}>❄️</div>
            <div style={{ fontSize: '16px', fontWeight: 700, marginBottom: '8px' }}>
              显卡渲染上下文暂时中断
            </div>
            <div style={{ fontSize: '12px', color: 'rgba(248,226,178,0.8)', marginBottom: '16px' }}>
              你的金币、盲盒、扭蛋与漫画进度均已自动保存在本地，点击即可重新加载画面。
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={buttonStyle(true)}
            >
              🔄 立即恢复圣诞奇境
            </button>
          </div>
        </div>
      )}

      {/* 开场火漆圣诞信封 */}
      <ChristmasLetterOverlay visible={letterVisible} onEnter={handleEnterFromLetter} />

      {/* 高清 30 张相册查看器 */}
      <PhotoLightbox
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
      />

      {/* 随时许愿放天灯弹窗 */}
      <WishModal
        open={wishModalOpen}
        onClose={() => setWishModalOpen(false)}
        onSubmit={launchWishLantern}
      />

      {/* 顶部双线叙事剧情引导条 + 持久印章 */}
      {!hudHidden && !letterVisible && !heartWallMode && cameraMode !== 'INTERIOR_SHOP' && (
        <StoryQuestBar
          activeRoute={activeStoryRoute}
          stepIndex={storyStepIndexByRoute[activeStoryRoute]}
          completedRoutes={completedRoutes}
          unlockedStamps={unlockedStamps}
          onSelectRoute={handleSelectStoryRoute}
          onOpenCurrentStep={() => {
            const cur = STORY_ROUTES[activeStoryRoute].steps[storyStepIndexByRoute[activeStoryRoute]];
            if (cur) {
              setActiveStoryModalStep(cur.id);
              audioEngine.playSwitchChime();
            }
          }}
          onSnapGroupPhoto={() => {
            setCameraMode('PLAZA_ORBIT');
            enqueueFireworks({ count: 6, originX: 0, originZ: -26, shape: 'heart' });
            showToast('📸 全员圣诞大合影明信片已触发保存！');
            window.setTimeout(() => exportPostcard(), 450);
          }}
        />
      )}

      {/* 双线通用 4 步手势小交互 + 拍立得结局纪念卡 */}
      <StoryStepModal
        open={activeStoryModalStep !== null}
        routeId={activeStoryRoute}
        stepId={activeStoryModalStep}
        onCompleteStep={handleCompleteStoryStep}
        onTriggerAppleTreeShake={() => setAppleShakePulse((v) => v + 1)}
        onClose={() => setActiveStoryModalStep(null)}
      />

      {/* 右上角圣诞金币与随身烤肠/黄油啤酒/烟花/平安果快捷栏 */}
      {!hudHidden && !letterVisible && !heartWallMode && (
        <InventoryHudBar
          coins={coins}
          inventory={inventory}
          onUseItem={useInventoryItem}
          onOpenShop={() => {
            setActiveDialogue(null);
            setActiveShopId('butterbeer-cart');
            audioEngine.playSwitchChime();
          }}
        />
      )}

      {/* 探索模式靠近 NPC / 商店 / 摩天轮浮动提示 */}
      {!hudHidden && !letterVisible && cameraMode === 'EXPLORE' && !activeShopId && !activeDialogue && (
        <NearbyPromptPill target={nearbyTarget} onTrigger={triggerNearbyInteract} />
      )}

      {/* 圣诞集市商店弹窗 */}
      <ChristmasShopModal
        shopId={activeShopId}
        coins={coins}
        inventory={inventory}
        onClose={() => setActiveShopId(null)}
        onBuy={buyShopItem}
        onUse={useInventoryItem}
        onClaimBonusCoins={() => {
          setCoins((c) => c + 200);
          audioEngine.playPurchase();
          showToast('🎅 圣诞老人塞给你 200 枚闪亮圣诞金币，尽情买买买吧！');
        }}
      />

      {/* 角色互动对话气泡 */}
      <NpcDialogueModal
        dialogue={activeDialogue}
        inventory={inventory}
        onNextLine={nextNpcDialogueLine}
        onGiftItem={giftItemToNpc}
        onClose={() => setActiveDialogue(null)}
      />

      {/* 星空摩天轮透明玻璃舱乘坐 HUD（支持舱内同坐 / 舱外全景切换！） */}
      <FerrisRideHud
        visible={!hudHidden && !letterVisible && cameraMode === 'FERRIS_RIDE'}
        altitudeMeters={ferrisAltitude}
        fireworkCount={inventory.firework ?? 0}
        insideCabin={ferrisCameraInside}
        onToggleCabinView={() => {
          setFerrisCameraInside((v) => !v);
          audioEngine.playSwitchChime();
        }}
        onLaunchSkyFirework={launchSkyFireworkFromFerris}
        onExitRide={exitFerrisRide}
      />

      {/* 阿尔卑斯高空缆车直通城堡 HUD */}
      <CableCarRideHud
        visible={!hudHidden && !letterVisible && cameraMode === 'CABLE_CAR_RIDE'}
        progressPct={cableCarProgress}
        altitudeMeters={cableCarAltitude}
        insideCabin={cableCarCameraInside}
        onToggleCabinView={() => {
          setCableCarCameraInside((v) => !v);
          audioEngine.playSwitchChime();
        }}
        onBoostSpeed={() => {
          cableCarLiveState.direction = 1;
          cableCarLiveState.speedBoost = true;
          audioEngine.playSwitchChime();
          showToast('⚡ 缆车全速爬升中，即将直抵童话城堡山顶站！');
        }}
        onEnterCastle={enterCastleInterior}
        onReverseToTown={() => {
          cableCarLiveState.direction = cableCarLiveState.direction === 1 ? -1 : 1;
          cableCarLiveState.speedBoost = false;
          audioEngine.playSwitchChime();
          showToast(cableCarLiveState.direction === 1 ? '🚡 缆车调头上山前往城堡！' : '🚡 缆车调头下山返回圣诞小镇！');
        }}
        onExitRide={exitFerrisRide}
      />

      {/* 冰晶宫舞厅 / 城堡大礼堂 360° 室内专属 HUD */}
      {!hudHidden && !letterVisible && (cameraMode === 'PALACE_INTERIOR' || cameraMode === 'CASTLE_INTERIOR') && (
        <LandmarkInteriorHud
          kind={cameraMode === 'PALACE_INTERIOR' ? 'palace' : 'castle'}
          onRideCableCarDown={() => enterCableCarRide(true)}
          onExit={exitLandmarkInterior}
        />
      )}

      {/* 3D 透明玻璃小店推门室内专属互动 HUD 与弹窗群 */}
      {!hudHidden && !letterVisible && cameraMode === 'INTERIOR_SHOP' && (
        <ShopInteriorHud
          shopId={activeInteriorShop}
          unlockedComicCount={unlockedComicCards.length}
          unlockedBlindBoxCount={unlockedBlindBoxes.length}
          unlockedGashaponCount={unlockedGashapons.length}
          onOpenBlindBox={openBlindBox}
          onSpinGashapon={spinGashapon}
          onOpenComicModal={() => {
            setComicModalOpen(true);
            audioEngine.playSwitchChime();
          }}
          onInspectApparel={(line) => {
            setActiveApparelLine(line);
            audioEngine.playSwitchChime();
          }}
          onExitShop={exitInteriorShop}
        />
      )}

      <BlindBoxUnboxModal
        result={blindBoxResult}
        unlockedIds={unlockedBlindBoxes}
        onUnboxAgain={openBlindBox}
        onSwitchToCharacter={selectCharacter}
        onClose={() => setBlindBoxResult(null)}
      />

      <GashaponPrizeModal
        result={gashaponResult}
        unlockedIds={unlockedGashapons}
        onSpinAgain={spinGashapon}
        onClose={() => setGashaponResult(null)}
      />

      <ComicBlindBoxModal
        open={comicModalOpen}
        unlockedCardIds={unlockedComicCards}
        activeCardId={activeComicCardId}
        onSelectCard={setActiveComicCardId}
        onDrawCard={drawComicCard}
        onUnlockAll={unlockAllComicCards}
        onClose={() => setComicModalOpen(false)}
      />

      <BoutiqueApparelModal
        line={activeApparelLine}
        onSelectLine={setActiveApparelLine}
        onClose={() => setActiveApparelLine(null)}
      />

      {/* 顶部轻提示 Toast */}
      {toast && (
        <div
          style={{
            position: 'fixed',
            top: '22px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 60,
            padding: '9px 18px',
            borderRadius: '999px',
            background: 'rgba(14, 20, 38, 0.88)',
            border: '1px solid rgba(245, 206, 128, 0.6)',
            color: '#fff2d0',
            fontSize: '13px',
            fontFamily: '"Noto Serif SC", Georgia, serif',
            boxShadow: '0 10px 30px rgba(0,0,0,0.45)',
            pointerEvents: 'none',
          }}
        >
          {toast}
        </div>
      )}

      {/* 沉浸隐藏 HUD 时的右上角恢复按钮 */}
      {hudHidden && !letterVisible && (
        <button
          type="button"
          onClick={() => setHudHidden(false)}
          style={{
            ...buttonStyle(false),
            position: 'absolute',
            top: '20px',
            right: '24px',
            zIndex: 20,
          }}
        >
          显示界面 (H)
        </button>
      )}

      {/* 左上角标题 */}
      {!hudHidden && !letterVisible && (
        <div
          style={{
            position: 'absolute',
            top: '22px',
            left: '28px',
            zIndex: 10,
            pointerEvents: 'none',
            userSelect: 'none',
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: '10px',
              letterSpacing: '3px',
              textTransform: 'uppercase',
              color: 'rgba(245, 212, 135, 0.78)',
              fontFamily: 'Georgia, serif',
            }}
          >
            Christmas Wonderland · Dec 25
          </p>
          <h1
            style={{
              margin: '4px 0 0',
              fontSize: '21px',
              fontWeight: 600,
              letterSpacing: '2.5px',
              color: '#fbe6b2',
              fontFamily: '"Noto Serif SC", Georgia, serif',
              textShadow: '0 2px 14px rgba(255, 186, 82, 0.4)',
            }}
          >
            冬日圣诞奇境
          </h1>
          <p
            style={{
              margin: '6px 0 0',
              fontSize: '11px',
              letterSpacing: '0.6px',
              color: 'rgba(224, 234, 250, 0.72)',
              fontFamily: '"Noto Serif SC", Georgia, serif',
            }}
          >
            {cameraMode === 'EXPLORE'
              ? `当前主角：${currentCharMeta.emoji} ${currentCharMeta.name} · WASD 移动 · E 与摊位/角色/摩天轮互动 · [ / ] 换角色`
              : cameraMode === 'FERRIS_RIDE'
              ? `正在乘坐 🎡 冰晶星空摩天轮（当前高度 ${ferrisAltitude}m）· 拖拽环视圣诞小镇与烟花`
              : heartWallMode
              ? '点击任意玫瑰金相框查看大图 · 拖拽环绕欣赏'
              : '拖拽环绕 · 点击摊位可逛集市 · 点击任意角色可聊天 · 点击摩天轮可登舱乘坐'}
          </p>
        </div>
      )}

      {/* 爱心照片墙模式：底部中间翻页条（覆盖全部 30 张照片） */}
      {!hudHidden && !letterVisible && heartWallMode && (
        <div
          style={{
            position: 'absolute',
            top: '24px',
            right: '28px',
            zIndex: 15,
            display: 'flex',
            gap: '8px',
            alignItems: 'center',
          }}
        >
          <button
            type="button"
            onClick={() => {
              setHeartPage(0);
              audioEngine.playSwitchChime();
            }}
            style={buttonStyle(heartPage === 0)}
          >
            ♥ 心墙 1–18
          </button>
          <button
            type="button"
            onClick={() => {
              setHeartPage(1);
              audioEngine.playSwitchChime();
            }}
            style={buttonStyle(heartPage === 1)}
          >
            ♥ 心墙 13–30
          </button>
          <button
            type="button"
            onClick={() => setLightboxIndex(0)}
            style={buttonStyle(false)}
          >
            🖼️ 全部 30 张
          </button>
        </div>
      )}

      {/* 树装 & 氛围悬浮抽屉 */}
      {!hudHidden && !letterVisible && drawerOpen === 'style' && (
        <div
          style={{
            position: 'absolute',
            bottom: '84px',
            right: '28px',
            zIndex: 20,
            width: 'min(360px, 90vw)',
            padding: '16px 18px',
            borderRadius: '14px',
            background: 'rgba(10, 16, 32, 0.88)',
            border: '1px solid rgba(245, 200, 118, 0.5)',
            backdropFilter: 'blur(12px)',
            color: '#f8e2b2',
            fontFamily: '"Noto Serif SC", Georgia, serif',
            boxShadow: '0 20px 50px rgba(0,0,0,0.55)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <span style={{ fontSize: '13px', fontWeight: 600 }}>🎄 圣诞树换装（{currentThemeMeta.name}）</span>
            <button
              type="button"
              onClick={() => setAutoRotateTheme((v) => !v)}
              style={{
                padding: '3px 9px',
                borderRadius: '999px',
                border: '1px solid rgba(245, 200, 118, 0.45)',
                background: autoRotateTheme ? 'rgba(245, 200, 118, 0.9)' : 'transparent',
                color: autoRotateTheme ? '#15141e' : '#f5d487',
                fontSize: '11px',
                cursor: 'pointer',
              }}
            >
              {autoRotateTheme ? '轮换中' : '自动轮换'}
            </button>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px', marginBottom: '14px' }}>
            {TREE_THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTreeTheme(t.id);
                  audioEngine.playSwitchChime();
                }}
                style={{
                  ...buttonStyle(treeTheme === t.id),
                  padding: '6px 10px',
                  fontSize: '11px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <span
                  style={{
                    width: '9px',
                    height: '9px',
                    borderRadius: '50%',
                    backgroundColor: t.dotColor,
                    display: 'inline-block',
                  }}
                />
                {t.name}
              </button>
            ))}
          </div>

          <div style={{ fontSize: '13px', fontWeight: 600, marginBottom: '10px' }}>
            ☀️ 昼夜 & 氛围调节（{currentMoodMeta.name}）
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px' }}>
            {MOOD_PRESETS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setMood(m.id);
                  audioEngine.playSwitchChime();
                }}
                style={{
                  ...buttonStyle(mood === m.id),
                  padding: '6px 10px',
                  fontSize: '11px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <span
                  style={{
                    width: '9px',
                    height: '9px',
                    borderRadius: '50%',
                    backgroundColor: m.dotColor,
                    display: 'inline-block',
                  }}
                />
                {m.name}
              </button>
            ))}
          </div>

          {/* 本地存档状态与一键重置 */}
          <div
            style={{
              marginTop: '14px',
              paddingTop: '11px',
              borderTop: '1px solid rgba(245, 200, 118, 0.22)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '8px',
              fontSize: '11px',
              color: 'rgba(248, 226, 178, 0.78)',
            }}
          >
            <span>
              💾 本地已自动存档（盲盒 {unlockedBlindBoxes.length}/12 · 扭蛋 {unlockedGashapons.length} · 漫画{' '}
              {unlockedComicCards.length}/9）
            </span>
            <button
              type="button"
              onClick={resetSaveProgress}
              style={{
                padding: '4px 9px',
                borderRadius: '7px',
                border: '1px solid rgba(255, 146, 146, 0.42)',
                background: 'rgba(180, 42, 54, 0.22)',
                color: '#ffd2d6',
                fontSize: '11px',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              重置存档
            </button>
          </div>
        </div>
      )}

      {/* 12 位动画主角切换抽屉 */}
      {!hudHidden && !letterVisible && drawerOpen === 'characters' && (
        <div
          style={{
            position: 'absolute',
            bottom: '84px',
            right: '28px',
            zIndex: 20,
            width: 'min(420px, 92vw)',
            maxHeight: '62vh',
            overflowY: 'auto',
            padding: '16px 18px',
            borderRadius: '14px',
            background: 'rgba(10, 16, 32, 0.90)',
            border: '1px solid rgba(245, 200, 118, 0.52)',
            backdropFilter: 'blur(12px)',
            color: '#f8e2b2',
            fontFamily: '"Noto Serif SC", Georgia, serif',
            boxShadow: '0 20px 56px rgba(0,0,0,0.6)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <span style={{ fontSize: '14px', fontWeight: 600 }}>🧸 选择操控的动画主角（12 位全可切换）</span>
            <button
              type="button"
              onClick={() => setDrawerOpen('none')}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#f5d487',
                cursor: 'pointer',
                fontSize: '14px',
              }}
            >
              ✕
            </button>
          </div>
          {CHARACTER_GROUPS.map((group) => (
            <div key={group} style={{ marginBottom: '12px' }}>
              <div
                style={{
                  fontSize: '11px',
                  color: 'rgba(245, 212, 135, 0.72)',
                  marginBottom: '6px',
                  letterSpacing: '1px',
                }}
              >
                {group}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px' }}>
                {CHARACTER_ROSTER.filter((c) => c.group === group).map((c) => {
                  const active = playerCharacter === c.id && cameraMode === 'EXPLORE';
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => selectCharacter(c.id)}
                      style={{
                        padding: '7px 11px',
                        borderRadius: '8px',
                        border: active
                          ? '1.5px solid #ffd57a'
                          : '1px solid rgba(245, 200, 118, 0.32)',
                        background: active ? 'rgba(245, 200, 105, 0.92)' : c.bg,
                        color: active ? '#17141d' : '#fff4de',
                        fontSize: '12px',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                      }}
                    >
                      <span>{c.emoji}</span>
                      <span>{c.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
          <div style={{ fontSize: '11px', color: 'rgba(216, 228, 248, 0.65)', marginTop: '4px' }}>
            提示：点选任意角色会立即切入第三人称探索模式，WASD 移动、Shift 奔跑、按 [ / ] 可快速轮换角色。
          </div>
        </div>
      )}

      {/* 🧭 探索景点折叠抽屉（收拢原满屏大按钮，电影感大画幅留白！） */}
      {!hudHidden && !letterVisible && drawerOpen === 'places' && (
        <div
          style={{
            position: 'absolute',
            bottom: '78px',
            right: '24px',
            zIndex: 20,
            width: 'min(390px, 92vw)',
            padding: '15px 16px',
            borderRadius: '14px',
            background: 'rgba(10, 16, 32, 0.90)',
            border: '1px solid rgba(245, 200, 118, 0.52)',
            backdropFilter: 'blur(12px)',
            color: '#f8e2b2',
            fontFamily: '"Noto Serif SC", Georgia, serif',
            boxShadow: '0 20px 52px rgba(0,0,0,0.58)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <span style={{ fontSize: '13px', fontWeight: 600 }}>🧭 圣诞奇境景点与小店直达</span>
            <button
              type="button"
              onClick={() => setDrawerOpen('none')}
              style={{ background: 'transparent', border: 'none', color: '#f5d487', cursor: 'pointer' }}
            >
              ✕
            </button>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px' }}>
            <button type="button" onClick={() => { setDrawerOpen('none'); triggerWalkIn(); }} style={buttonStyle(cameraMode === 'WALK_IN')}>
              ✦ 漫步入场
            </button>
            <button
              type="button"
              onClick={() => { setDrawerOpen('none'); setHeartWallMode(false); setCameraMode('LAKESIDE_VIEW'); }}
              style={buttonStyle(cameraMode === 'LAKESIDE_VIEW')}
            >
              ⛸️ 冰湖与拱桥
            </button>
            <button
              type="button"
              onClick={() => { setDrawerOpen('none'); cameraMode === 'FERRIS_RIDE' ? exitFerrisRide() : enterFerrisRide(); }}
              style={buttonStyle(cameraMode === 'FERRIS_RIDE')}
            >
              🎡 {cameraMode === 'FERRIS_RIDE' ? '下摩天轮' : '坐摩天轮'}
            </button>
            <button
              type="button"
              onClick={() => { setDrawerOpen('none'); cameraMode === 'CABLE_CAR_RIDE' ? exitFerrisRide() : enterCableCarRide(false); }}
              style={buttonStyle(cameraMode === 'CABLE_CAR_RIDE')}
            >
              🚡 缆车上城堡
            </button>
            <button
              type="button"
              onClick={() => { setDrawerOpen('none'); cameraMode === 'PALACE_INTERIOR' ? exitLandmarkInterior() : enterPalaceInterior(); }}
              style={buttonStyle(cameraMode === 'PALACE_INTERIOR')}
            >
              💎 水晶宫内
            </button>
            <button
              type="button"
              onClick={() => { setDrawerOpen('none'); cameraMode === 'CASTLE_INTERIOR' ? exitLandmarkInterior() : enterCastleInterior(); }}
              style={buttonStyle(cameraMode === 'CASTLE_INTERIOR')}
            >
              🏰 城堡大厅
            </button>
            <button
              type="button"
              onClick={() => { setDrawerOpen('none'); activeInteriorShop === 'blindbox' ? exitInteriorShop() : enterInteriorShop('blindbox'); }}
              style={buttonStyle(activeInteriorShop === 'blindbox')}
            >
              🎁 盲盒店
            </button>
            <button
              type="button"
              onClick={() => { setDrawerOpen('none'); activeInteriorShop === 'boutique' ? exitInteriorShop() : enterInteriorShop('boutique'); }}
              style={buttonStyle(activeInteriorShop === 'boutique')}
            >
              👗 服装屋
            </button>
            <button
              type="button"
              onClick={() => {
                setDrawerOpen('none');
                setActiveDialogue(null);
                setActiveShopId((cur) => (cur ? null : 'sweet-potato-cart'));
                audioEngine.playSwitchChime();
              }}
              style={buttonStyle(activeShopId !== null)}
            >
              🍠 烤薯/集市
            </button>
          </div>
          <div style={{ marginTop: '9px', fontSize: '11px', color: 'rgba(218, 230, 248, 0.68)' }}>
            提示：也可以直接操控角色跟着地面微光圈与头顶小图标走近按 E 互动～
          </div>
        </div>
      )}

      {/* ✨ 更多工具折叠抽屉 */}
      {!hudHidden && !letterVisible && drawerOpen === 'tools' && (
        <div
          style={{
            position: 'absolute',
            bottom: '78px',
            right: '24px',
            zIndex: 20,
            width: 'min(360px, 90vw)',
            padding: '15px 16px',
            borderRadius: '14px',
            background: 'rgba(10, 16, 32, 0.90)',
            border: '1px solid rgba(245, 200, 118, 0.52)',
            backdropFilter: 'blur(12px)',
            color: '#f8e2b2',
            fontFamily: '"Noto Serif SC", Georgia, serif',
            boxShadow: '0 20px 52px rgba(0,0,0,0.58)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <span style={{ fontSize: '13px', fontWeight: 600 }}>✨ 记忆相册、音乐与特效工具</span>
            <button
              type="button"
              onClick={() => setDrawerOpen('none')}
              style={{ background: 'transparent', border: 'none', color: '#f5d487', cursor: 'pointer' }}
            >
              ✕
            </button>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px' }}>
            <button type="button" onClick={() => { setDrawerOpen('none'); setLightboxIndex(0); }} style={buttonStyle(false)}>
              🖼️ 相册(30)
            </button>
            <button type="button" onClick={() => { setDrawerOpen('none'); setWishModalOpen(true); }} style={buttonStyle(wishModalOpen)}>
              🏮 许愿放灯
            </button>
            <button type="button" onClick={() => { setDrawerOpen('none'); exportPostcard(); }} style={buttonStyle(false)}>
              📮 明信片
            </button>
            <button type="button" onClick={toggleMusic} style={buttonStyle(musicEnabled && !masterMuted)}>
              {musicEnabled && !masterMuted ? '🎵 八音盒开' : '🎵 音乐关'}
            </button>
            <button type="button" onClick={toggleMasterMute} style={buttonStyle(masterMuted)}>
              {masterMuted ? '🔇 已总静音' : '🔊 声景开'}
            </button>
            <button
              type="button"
              onClick={() => setSceneState((s) => (s === 'CHAOS' ? 'FORMED' : 'CHAOS'))}
              style={buttonStyle(sceneState === 'CHAOS')}
            >
              {sceneState === 'CHAOS' ? '星尘归树' : '✦ 星尘爆发'}
            </button>
            <button type="button" onClick={() => { setDrawerOpen('none'); setLetterVisible(true); }} style={buttonStyle(false)}>
              💌 重读信封
            </button>
            <button type="button" onClick={() => { setDrawerOpen('none'); setHudHidden(true); showToast('🎬 已隐藏界面，按 H 随时恢复'); }} style={buttonStyle(false)}>
              🎬 纯净摄影(H)
            </button>
          </div>
        </div>
      )}

      {/* 底部极简电影感主控栏（6 个核心入口，把 85%+ 画面留给雪夜童话世界！） */}
      {!hudHidden && !letterVisible && (
        <div
          style={{
            position: 'absolute',
            bottom: '20px',
            right: '24px',
            zIndex: 15,
            display: 'flex',
            flexWrap: 'wrap',
            gap: '8px',
            justifyContent: 'flex-end',
            alignItems: 'center',
          }}
        >
          <button
            type="button"
            onClick={() => {
              setDrawerOpen('none');
              setHeartWallMode(false);
              setCameraMode('PLAZA_ORBIT');
            }}
            style={buttonStyle(cameraMode === 'PLAZA_ORBIT' && !heartWallMode)}
          >
            广场全景
          </button>
          <button
            type="button"
            onClick={() => {
              setHeartWallMode(false);
              setCameraMode('EXPLORE');
              setDrawerOpen((d) => (d === 'characters' ? 'none' : 'characters'));
            }}
            style={buttonStyle(cameraMode === 'EXPLORE' || drawerOpen === 'characters')}
          >
            {currentCharMeta.emoji} 漫步：{currentCharMeta.name}
          </button>
          <button
            type="button"
            onClick={() => setDrawerOpen((d) => (d === 'places' ? 'none' : 'places'))}
            style={buttonStyle(
              drawerOpen === 'places' ||
                cameraMode === 'FERRIS_RIDE' ||
                cameraMode === 'CABLE_CAR_RIDE' ||
                cameraMode === 'PALACE_INTERIOR' ||
                cameraMode === 'CASTLE_INTERIOR' ||
                cameraMode === 'INTERIOR_SHOP'
            )}
          >
            🧭 探索景点
          </button>
          <button
            type="button"
            onClick={() => {
              setDrawerOpen('none');
              toggleHeartWall();
            }}
            style={buttonStyle(heartWallMode)}
          >
            ♥ 爱心照片墙
          </button>
          <button
            type="button"
            onClick={() => setDrawerOpen((d) => (d === 'style' ? 'none' : 'style'))}
            style={buttonStyle(drawerOpen === 'style')}
          >
            🎄 换装/氛围
          </button>
          <button
            type="button"
            onClick={() => setDrawerOpen((d) => (d === 'tools' ? 'none' : 'tools'))}
            style={buttonStyle(drawerOpen === 'tools')}
          >
            ✨ 更多
          </button>
        </div>
      )}
    </div>
  );
}
