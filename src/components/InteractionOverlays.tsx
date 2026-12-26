import React from 'react';
import {
  CHARACTER_DIALOGUES,
  SHOP_ITEMS,
  SHOP_SPOTS,
  type NearbyTarget,
  type ShopId,
  type ShopItemId,
} from '../scene/interactionState';
import type { CharacterId } from '../scene/CuteCharacters';

export type InventoryMap = Record<ShopItemId, number>;

const pillBase: React.CSSProperties = {
  background: 'rgba(12, 18, 34, 0.84)',
  border: '1px solid rgba(245, 204, 118, 0.5)',
  borderRadius: '999px',
  color: '#fce8b8',
  fontFamily: '"Noto Serif SC", Georgia, serif',
  backdropFilter: 'blur(10px)',
  boxShadow: '0 8px 26px rgba(0, 0, 0, 0.42)',
};

/**
 * 右上角圣诞金币 + 随身背包快捷栏（点击烤肠/黄油啤酒/烟花/平安果立刻享用或燃放）
 */
export const InventoryHudBar = ({
  coins,
  inventory,
  onUseItem,
  onOpenShop,
}: {
  coins: number;
  inventory: InventoryMap;
  onUseItem: (itemId: ShopItemId) => void;
  onOpenShop: () => void;
}) => (
  <div
    style={{
      position: 'absolute',
      top: '20px',
      right: '24px',
      zIndex: 18,
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: '7px',
      maxWidth: '58vw',
    }}
  >
    <button
      type="button"
      onClick={onOpenShop}
      style={{
        ...pillBase,
        padding: '6px 13px',
        fontSize: '12px',
        fontWeight: 600,
        cursor: 'pointer',
        background: 'linear-gradient(135deg, rgba(168, 36, 48, 0.92), rgba(118, 22, 34, 0.92))',
        border: '1px solid rgba(255, 214, 128, 0.72)',
      }}
    >
      🛍️ 集市商店 · 🪙 {coins}
    </button>

    {SHOP_ITEMS.map((item) => {
      const count = inventory[item.id] ?? 0;
      return (
        <button
          key={item.id}
          type="button"
          onClick={() => (count > 0 ? onUseItem(item.id) : onOpenShop())}
          title={count > 0 ? `点击${item.useLabel}${item.name}` : `去集市购买${item.name}`}
          style={{
            ...pillBase,
            padding: '5px 10px',
            fontSize: '12px',
            cursor: 'pointer',
            opacity: count > 0 ? 1 : 0.62,
            border:
              count > 0
                ? '1px solid rgba(255, 216, 122, 0.78)'
                : '1px solid rgba(245, 204, 118, 0.3)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
          }}
        >
          <span>{item.emoji}</span>
          <span style={{ fontWeight: 600 }}>×{count}</span>
        </button>
      );
    })}
  </div>
);

/**
 * 探索模式靠近 NPC / 商店 / 摩天轮时的中下部浮动互动提示条
 */
export const NearbyPromptPill = ({
  target,
  onTrigger,
}: {
  target: NearbyTarget | null;
  onTrigger: () => void;
}) => {
  if (!target) return null;

  let label = '';
  if (target.kind === 'interior') {
    label = `推门进入 ${target.shop.emoji}「${target.shop.name}」（360° 精细 3D 室内）`;
  } else if (target.kind === 'cablecar') {
    label = '乘坐 🚡 阿尔卑斯星空缆车（直通雪山童话城堡大礼堂！）';
  } else if (target.kind === 'palace') {
    label = '步入 💎 极光暖金冰晶宫（360° 冰晶舞厅大厅）';
  } else if (target.kind === 'shop') {
    label = `逛「${target.shop.name}」（烤红薯/烤肠/黄油啤酒/烟花/平安果）`;
  } else if (target.kind === 'npc') {
    const meta = CHARACTER_DIALOGUES[target.npc.charId];
    label = `和 ${meta.title} 聊天 / 送礼物`;
  } else {
    label = '坐进 🎡 冰晶星空摩天轮透明吊舱（升至 44m 俯瞰雪镇）';
  }

  return (
    <button
      type="button"
      onClick={onTrigger}
      style={{
        position: 'absolute',
        bottom: '88px',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 22,
        padding: '10px 20px',
        borderRadius: '999px',
        background: 'linear-gradient(135deg, rgba(246, 198, 98, 0.96), rgba(235, 165, 76, 0.96))',
        border: '1.5px solid #fff3cf',
        color: '#1c1414',
        fontFamily: '"Noto Serif SC", Georgia, serif',
        fontSize: '13px',
        fontWeight: 700,
        letterSpacing: '0.5px',
        cursor: 'pointer',
        boxShadow: '0 10px 32px rgba(255, 184, 72, 0.45)',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '8px',
      }}
    >
      <span
        style={{
          padding: '2px 7px',
          borderRadius: '6px',
          background: '#221818',
          color: '#ffd980',
          fontSize: '11px',
        }}
      >
        E
      </span>
      <span>{label}</span>
    </button>
  );
};

/**
 * 圣诞集市商店弹窗（烤肠 / 黄油啤酒 / 魔法烟花 / 平安果购买与即时使用）
 */
export const ChristmasShopModal = ({
  shopId,
  coins,
  inventory,
  onClose,
  onBuy,
  onUse,
  onClaimBonusCoins,
}: {
  shopId: ShopId | null;
  coins: number;
  inventory: InventoryMap;
  onClose: () => void;
  onBuy: (itemId: ShopItemId) => void;
  onUse: (itemId: ShopItemId) => void;
  onClaimBonusCoins: () => void;
}) => {
  if (!shopId) return null;
  const shop = SHOP_SPOTS.find((s) => s.id === shopId) ?? SHOP_SPOTS[0];
  const orderedItems = shop.featuredItems
    .map((id) => SHOP_ITEMS.find((it) => it.id === id)!)
    .filter(Boolean);

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 55,
        background: 'rgba(5, 9, 20, 0.62)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(560px, 94vw)',
          borderRadius: '18px',
          background: 'linear-gradient(180deg, rgba(22, 26, 48, 0.96), rgba(13, 17, 34, 0.97))',
          border: '1.5px solid rgba(246, 204, 118, 0.65)',
          boxShadow: '0 24px 68px rgba(0, 0, 0, 0.65)',
          padding: '20px 22px',
          color: '#fdf0cf',
          fontFamily: '"Noto Serif SC", Georgia, serif',
        }}
      >
        {/* 顶栏 */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
          <div>
            <div style={{ fontSize: '11px', letterSpacing: '2px', color: '#f3c66c', textTransform: 'uppercase' }}>
              Christmas Night Market · {shop.vendorName}
            </div>
            <h2 style={{ margin: '4px 0 6px', fontSize: '20px', color: '#fff3d4' }}>
              🎪 {shop.name}
            </h2>
            <p style={{ margin: 0, fontSize: '12.5px', color: 'rgba(240, 232, 214, 0.86)', lineHeight: 1.55 }}>
              「{shop.greeting}」
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.08)',
              border: '1px solid rgba(245, 204, 118, 0.35)',
              borderRadius: '8px',
              color: '#f5d487',
              padding: '4px 10px',
              cursor: 'pointer',
              fontSize: '14px',
            }}
          >
            ✕
          </button>
        </div>

        {/* 金币状态条 */}
        <div
          style={{
            marginTop: '12px',
            marginBottom: '14px',
            padding: '8px 12px',
            borderRadius: '10px',
            background: 'rgba(255, 210, 115, 0.1)',
            border: '1px solid rgba(245, 204, 118, 0.28)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '12.5px',
          }}
        >
          <span>当前余额：🪙 <strong style={{ color: '#ffd878' }}>{coins}</strong> 圣诞金币</span>
          <button
            type="button"
            onClick={onClaimBonusCoins}
            style={{
              padding: '4px 10px',
              borderRadius: '999px',
              border: '1px solid rgba(255, 214, 128, 0.55)',
              background: 'rgba(176, 36, 48, 0.85)',
              color: '#fff4da',
              fontSize: '11px',
              cursor: 'pointer',
            }}
          >
            🎅 领圣诞老人红包 (+200 🪙)
          </button>
        </div>

        {/* 4 件招牌商品卡片 */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(235px, 1fr))',
            gap: '11px',
          }}
        >
          {orderedItems.map((item) => {
            const owned = inventory[item.id] ?? 0;
            const canAfford = coins >= item.price;
            return (
              <div
                key={item.id}
                style={{
                  padding: '12px 13px',
                  borderRadius: '12px',
                  background: 'rgba(255, 255, 255, 0.045)',
                  border: '1px solid rgba(245, 204, 118, 0.28)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '8px',
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '15px', fontWeight: 700, color: '#fff2d0' }}>
                      {item.emoji} {item.name}
                    </span>
                    <span
                      style={{
                        fontSize: '10px',
                        padding: '2px 7px',
                        borderRadius: '999px',
                        background: 'rgba(245, 200, 108, 0.18)',
                        color: '#ffd982',
                      }}
                    >
                      {item.tag}
                    </span>
                  </div>
                  <p style={{ margin: '6px 0 0', fontSize: '11.5px', color: 'rgba(224, 232, 248, 0.78)', lineHeight: 1.5 }}>
                    {item.desc}
                  </p>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', marginTop: '4px' }}>
                  <span style={{ fontSize: '12px', color: '#ffd97e', fontWeight: 600 }}>
                    🪙 {item.price} {owned > 0 ? `· 已有 ${owned}` : ''}
                  </span>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuy(item.id)}
                      style={{
                        padding: '5px 11px',
                        borderRadius: '8px',
                        border: 'none',
                        background: canAfford ? 'rgba(245, 198, 98, 0.94)' : 'rgba(120, 128, 145, 0.35)',
                        color: canAfford ? '#191418' : 'rgba(220,220,220,0.5)',
                        fontSize: '11.5px',
                        fontWeight: 700,
                        cursor: canAfford ? 'pointer' : 'not-allowed',
                      }}
                    >
                      购买
                    </button>
                    {owned > 0 && (
                      <button
                        type="button"
                        onClick={() => onUse(item.id)}
                        style={{
                          padding: '5px 10px',
                          borderRadius: '8px',
                          border: '1px solid rgba(255, 208, 118, 0.6)',
                          background: 'rgba(182, 42, 62, 0.85)',
                          color: '#fff6e0',
                          fontSize: '11.5px',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        {item.useLabel}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/**
 * 角色互动绘本风对话气泡（支持换台词 + 送出背包里的平安果/烤肠/黄油啤酒/烟花触发专属彩蛋）
 */
export const NpcDialogueModal = ({
  dialogue,
  inventory,
  onNextLine,
  onGiftItem,
  onClose,
}: {
  dialogue: { charId: CharacterId; text: string; isGiftReply?: boolean } | null;
  inventory: InventoryMap;
  onNextLine: () => void;
  onGiftItem: (itemId: ShopItemId) => void;
  onClose: () => void;
}) => {
  if (!dialogue) return null;
  const meta = CHARACTER_DIALOGUES[dialogue.charId];
  const ownedGiftItems = SHOP_ITEMS.filter((it) => (inventory[it.id] ?? 0) > 0);

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '84px',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 52,
        width: 'min(580px, 92vw)',
        borderRadius: '18px',
        background: 'linear-gradient(180deg, rgba(18, 24, 44, 0.95), rgba(11, 16, 32, 0.96))',
        border: '1.5px solid rgba(248, 206, 118, 0.72)',
        boxShadow: '0 22px 58px rgba(0, 0, 0, 0.62)',
        padding: '16px 20px',
        color: '#fff4da',
        fontFamily: '"Noto Serif SC", Georgia, serif',
        backdropFilter: 'blur(12px)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
        <span
          style={{
            fontSize: '15px',
            fontWeight: 700,
            color: '#ffd97d',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          {meta.title}
          {dialogue.isGiftReply && (
            <span
              style={{
                fontSize: '11px',
                padding: '2px 8px',
                borderRadius: '999px',
                background: 'rgba(255, 112, 152, 0.25)',
                border: '1px solid rgba(255, 148, 178, 0.6)',
                color: '#ffb8ce',
              }}
            >
              ♥ 收到礼物超开心
            </span>
          )}
        </span>
        <button
          type="button"
          onClick={onClose}
          style={{
            background: 'transparent',
            border: 'none',
            color: '#f5d487',
            fontSize: '14px',
            cursor: 'pointer',
          }}
        >
          ✕
        </button>
      </div>

      <p
        style={{
          margin: '0 0 12px',
          fontSize: '14.5px',
          lineHeight: 1.65,
          color: '#fff9ea',
          minHeight: '42px',
        }}
      >
        「{dialogue.text}」
      </p>

      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
          {ownedGiftItems.length > 0 ? (
            ownedGiftItems.map((it) => (
              <button
                key={it.id}
                type="button"
                onClick={() => onGiftItem(it.id)}
                style={{
                  padding: '5px 10px',
                  borderRadius: '999px',
                  border: '1px solid rgba(255, 186, 128, 0.6)',
                  background: 'rgba(176, 38, 56, 0.85)',
                  color: '#fff4dc',
                  fontSize: '11.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                🎁 送 {it.emoji} {it.name.replace(/^.*?圣诞/, '')} ({inventory[it.id]})
              </button>
            ))
          ) : (
            <span style={{ fontSize: '11px', color: 'rgba(220, 228, 246, 0.62)' }}>
              去集市买平安果/烤肠/黄油啤酒可以送给 TA 触发专属彩蛋哦～
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onNextLine}
          style={{
            padding: '6px 14px',
            borderRadius: '8px',
            border: 'none',
            background: 'rgba(246, 198, 98, 0.94)',
            color: '#1b1418',
            fontSize: '12px',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          💬 再聊一句
        </button>
      </div>
    </div>
  );
};

/**
 * 摩天轮真实乘坐全景 HUD（实时海拔 + 高空燃放烟花 + 一键下车）
 */
export const FerrisRideHud = ({
  visible,
  altitudeMeters,
  fireworkCount,
  insideCabin,
  onToggleCabinView,
  onLaunchSkyFirework,
  onExitRide,
}: {
  visible: boolean;
  altitudeMeters: number;
  fireworkCount: number;
  insideCabin: boolean;
  onToggleCabinView: () => void;
  onLaunchSkyFirework: () => void;
  onExitRide: () => void;
}) => {
  if (!visible) return null;
  return (
    <div
      style={{
        position: 'absolute',
        bottom: '84px',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 24,
        padding: '10px 18px',
        borderRadius: '999px',
        background: 'rgba(14, 20, 42, 0.92)',
        border: '1.5px solid rgba(146, 224, 255, 0.72)',
        boxShadow: '0 14px 38px rgba(0, 0, 0, 0.58)',
        backdropFilter: 'blur(10px)',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '10px',
        color: '#eef8ff',
        fontFamily: '"Noto Serif SC", Georgia, serif',
        fontSize: '12.5px',
      }}
    >
      <span>
        🎡 正在透明玻璃吊舱内乘坐 · 高度 <strong style={{ color: '#ffd97d' }}>{altitudeMeters}m</strong>（拖拽环视）
      </span>
      <button
        type="button"
        onClick={onToggleCabinView}
        style={{
          padding: '5px 12px',
          borderRadius: '999px',
          border: '1px solid rgba(154, 226, 255, 0.65)',
          background: 'rgba(32, 72, 128, 0.9)',
          color: '#eef8ff',
          fontSize: '12px',
          fontWeight: 700,
          cursor: 'pointer',
        }}
      >
        {insideCabin ? '🌌 切换舱外全景' : '🛋️ 切换舱内同坐'}
      </button>
      <button
        type="button"
        onClick={onLaunchSkyFirework}
        style={{
          padding: '5px 12px',
          borderRadius: '999px',
          border: '1px solid rgba(255, 214, 128, 0.7)',
          background: 'rgba(196, 46, 72, 0.92)',
          color: '#fff4da',
          fontSize: '12px',
          fontWeight: 700,
          cursor: 'pointer',
        }}
      >
        🎇 高空放烟花{fireworkCount > 0 ? ` (背包×${fireworkCount})` : ' (赠礼)'}
      </button>
      <button
        type="button"
        onClick={onExitRide}
        style={{
          padding: '5px 12px',
          borderRadius: '999px',
          border: 'none',
          background: 'rgba(246, 198, 98, 0.95)',
          color: '#191418',
          fontSize: '12px',
          fontWeight: 700,
          cursor: 'pointer',
        }}
      >
        🚪 下车回广场 (E)
      </button>
    </div>
  );
};

/**
 * 阿尔卑斯高空缆车直通城堡专属乘车 HUD（实时进度 + 舱内/舱外切换 + 加速直达 + 一键步入城堡大礼堂！）
 */
export const CableCarRideHud = ({
  visible,
  progressPct,
  altitudeMeters,
  insideCabin,
  onToggleCabinView,
  onBoostSpeed,
  onEnterCastle,
  onReverseToTown,
  onExitRide,
}: {
  visible: boolean;
  progressPct: number;
  altitudeMeters: number;
  insideCabin: boolean;
  onToggleCabinView: () => void;
  onBoostSpeed: () => void;
  onEnterCastle: () => void;
  onReverseToTown: () => void;
  onExitRide: () => void;
}) => {
  if (!visible) return null;
  const arrived = progressPct >= 96;
  return (
    <div
      style={{
        position: 'absolute',
        bottom: '84px',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 25,
        maxWidth: '94vw',
        padding: '10px 18px',
        borderRadius: '18px',
        background: 'rgba(16, 20, 42, 0.93)',
        border: '1.5px solid rgba(255, 208, 122, 0.76)',
        boxShadow: '0 16px 44px rgba(0, 0, 0, 0.62)',
        backdropFilter: 'blur(12px)',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '9px',
        color: '#fff4dc',
        fontFamily: '"Noto Serif SC", Georgia, serif',
        fontSize: '12.5px',
      }}
    >
      <span>
        🚡 阿尔卑斯城堡缆车 · 海拔 <strong style={{ color: '#ffd97d' }}>{altitudeMeters}m</strong> · 行程{' '}
        <strong style={{ color: '#8ee8ff' }}>{progressPct}%</strong>
      </span>
      <button
        type="button"
        onClick={onToggleCabinView}
        style={{
          padding: '5px 12px',
          borderRadius: '999px',
          border: '1px solid rgba(154, 226, 255, 0.6)',
          background: 'rgba(32, 68, 122, 0.9)',
          color: '#eef8ff',
          fontSize: '12px',
          fontWeight: 700,
          cursor: 'pointer',
        }}
      >
        {insideCabin ? '🌌 舱外跟拍' : '🛋️ 舱内同坐'}
      </button>
      {!arrived && (
        <button
          type="button"
          onClick={onBoostSpeed}
          style={{
            padding: '5px 12px',
            borderRadius: '999px',
            border: '1px solid rgba(255, 214, 128, 0.65)',
            background: 'rgba(182, 42, 62, 0.9)',
            color: '#fff4dc',
            fontSize: '12px',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          ⚡ 加速上城堡
        </button>
      )}
      <button
        type="button"
        onClick={onEnterCastle}
        style={{
          padding: '6px 14px',
          borderRadius: '999px',
          border: '1.5px solid #fff2c8',
          background: arrived
            ? 'linear-gradient(135deg, #ffd46c, #f09446)'
            : 'rgba(138, 42, 68, 0.9)',
          color: arrived ? '#1a1414' : '#fff4dc',
          fontSize: '12.5px',
          fontWeight: 700,
          cursor: 'pointer',
        }}
      >
        🏰 {arrived ? '已抵山顶！步入城堡大礼堂' : '直入城堡大礼堂'}
      </button>
      <button
        type="button"
        onClick={onReverseToTown}
        style={{
          padding: '5px 11px',
          borderRadius: '999px',
          border: '1px solid rgba(255,214,128,0.45)',
          background: 'rgba(255,255,255,0.08)',
          color: '#ffe6ae',
          fontSize: '12px',
          cursor: 'pointer',
        }}
      >
        ↩️ 往返调头
      </button>
      <button
        type="button"
        onClick={onExitRide}
        style={{
          padding: '5px 12px',
          borderRadius: '999px',
          border: 'none',
          background: 'rgba(246, 198, 98, 0.95)',
          color: '#191418',
          fontSize: '12px',
          fontWeight: 700,
          cursor: 'pointer',
        }}
      >
        🚪 回小镇 (E)
      </button>
    </div>
  );
};

/**
 * 水晶宫舞厅 / 城堡大礼堂 360° 室内专属探索 HUD
 */
export const LandmarkInteriorHud = ({
  kind,
  onRideCableCarDown,
  onExit,
}: {
  kind: 'palace' | 'castle' | null;
  onRideCableCarDown?: () => void;
  onExit: () => void;
}) => {
  if (!kind) return null;
  return (
    <div
      style={{
        position: 'absolute',
        bottom: '84px',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 25,
        maxWidth: '94vw',
        padding: '10px 18px',
        borderRadius: '18px',
        background: 'rgba(14, 20, 42, 0.92)',
        border:
          kind === 'palace'
            ? '1.5px solid rgba(146, 224, 255, 0.78)'
            : '1.5px solid rgba(248, 208, 122, 0.78)',
        boxShadow: '0 16px 44px rgba(0, 0, 0, 0.62)',
        backdropFilter: 'blur(12px)',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '10px',
        color: '#fff6e0',
        fontFamily: '"Noto Serif SC", Georgia, serif',
        fontSize: '12.5px',
      }}
    >
      <span>
        {kind === 'palace'
          ? '💎 极光暖金冰晶宫 · 360° 冰晶舞厅内部（王座 · 彩绘玫瑰窗 · 冰晶圣诞树 · 拖拽环视）'
          : '🏰 童话圣诞城堡 · 360° 霍格沃茨风大礼堂（48 支漂浮蜡烛 · 盛宴长桌 · 暖火大壁炉 · 拖拽环视）'}
      </span>
      {kind === 'castle' && onRideCableCarDown && (
        <button
          type="button"
          onClick={onRideCableCarDown}
          style={{
            padding: '5px 13px',
            borderRadius: '999px',
            border: '1px solid rgba(154, 226, 255, 0.65)',
            background: 'rgba(32, 72, 128, 0.92)',
            color: '#eef8ff',
            fontSize: '12px',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          🚡 乘缆车返回小镇
        </button>
      )}
      <button
        type="button"
        onClick={onExit}
        style={{
          padding: '5px 13px',
          borderRadius: '999px',
          border: 'none',
          background: 'rgba(246, 198, 98, 0.95)',
          color: '#191418',
          fontSize: '12px',
          fontWeight: 700,
          cursor: 'pointer',
        }}
      >
        🚪 返回圣诞广场 (E)
      </button>
    </div>
  );
};
