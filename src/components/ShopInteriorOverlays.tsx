import React, { useEffect, useState } from 'react';
import { CHARACTER_ROSTER, type CharacterId } from '../scene/CuteCharacters';
import {
  COMIC_BLIND_BOX_CARDS,
  GASHAPON_PRIZES,
  INTERIOR_SHOP_SPOTS,
  type GashaponPrize,
  type InteriorShopId,
} from '../scene/interactionState';

export type BoutiqueApparelLine = 'wizard' | 'santa' | 'doll';

const APPAREL_DETAILS: Record<
  BoutiqueApparelLine,
  {
    title: string;
    emoji: string;
    subtitle: string;
    highlight: string;
    desc: string;
    colors: string[];
  }
> = {
  wizard: {
    title: '魔法学院风 · 红金 / 绿银长袍与围巾',
    emoji: '🧙',
    subtitle: '霍格莫德冬夜限定联名款',
    highlight: '双色毛呢学院斗篷 + 菱格条纹针织围巾 + 鎏金学院扣',
    desc: '经典红金格兰芬多暖色调与绿银斯莱特林清冷色调双款并排悬挂，重磅垂坠羊毛呢内衬配手工流苏条纹围巾，漫步雪夜魔法街回头率满分！',
    colors: ['#8e1624', '#f2c14e', '#17543a', '#cbd5e1'],
  },
  santa: {
    title: '红白毛绒圣诞大衣与斗篷',
    emoji: '🧥',
    subtitle: '圣诞夜约会高甜氛围套装',
    highlight: '厚实雪白獭兔毛领滚边 + 樱桃红羊绒大衣 + 金扣腰带',
    desc: '高饱和正圣诞红羊绒配超蓬松雪白毛领、袖口与斗篷下摆，金色蝴蝶结扣在暖光射灯下闪耀，穿去圣诞树下拍情侣合照超显白！',
    colors: ['#c61a2a', '#fff7eb', '#ffd36b', '#521b20'],
  },
  doll: {
    title: '精致迷你小尺寸娃衣陈列架',
    emoji: '🧸',
    subtitle: '噜噜 / 噜妹 / 吉伊三小只 / 轻松熊专属定制',
    highlight: '10cm–15cm 棉花娃娃手工圣诞斗篷、围巾与蝴蝶结毛衣',
    desc: '为盲盒小伙伴量身打造的迷你圣诞小斗篷、红绿条纹小围巾与毛绒小帽，一字排开在专属迷你木质衣架上，每一件都小巧精致到融化人心！',
    colors: ['#ff8fb1', '#e03e4d', '#2d8a5b', '#ffd878'],
  },
};

/**
 * 推门进入 3D 室内后的底部专属互动 HUD（360° 自由环视 + 一键体验室内全部互动）
 */
export const ShopInteriorHud = ({
  shopId,
  unlockedComicCount,
  unlockedBlindBoxCount,
  unlockedGashaponCount,
  onOpenBlindBox,
  onSpinGashapon,
  onOpenComicModal,
  onInspectApparel,
  onExitShop,
}: {
  shopId: InteriorShopId | null;
  unlockedComicCount: number;
  unlockedBlindBoxCount: number;
  unlockedGashaponCount: number;
  onOpenBlindBox: () => void;
  onSpinGashapon: () => void;
  onOpenComicModal: () => void;
  onInspectApparel: (line: BoutiqueApparelLine) => void;
  onExitShop: () => void;
}) => {
  if (!shopId) return null;
  const shop = INTERIOR_SHOP_SPOTS.find((s) => s.id === shopId);
  if (!shop) return null;

  const btnStyle = (accent = false): React.CSSProperties => ({
    padding: '7px 14px',
    borderRadius: '999px',
    border: accent
      ? '1.5px solid rgba(255, 224, 146, 0.9)'
      : '1px solid rgba(246, 204, 118, 0.55)',
    background: accent
      ? 'linear-gradient(135deg, rgba(246, 198, 98, 0.96), rgba(226, 152, 68, 0.96))'
      : 'rgba(182, 38, 62, 0.88)',
    color: accent ? '#1c1414' : '#fff5de',
    fontFamily: '"Noto Serif SC", Georgia, serif',
    fontSize: '12.5px',
    fontWeight: 700,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  });

  return (
    <div
      style={{
        position: 'absolute',
        bottom: '82px',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 25,
        maxWidth: '94vw',
        padding: '10px 18px',
        borderRadius: '18px',
        background: 'rgba(14, 19, 38, 0.92)',
        border: '1.5px solid rgba(248, 208, 122, 0.72)',
        boxShadow: '0 16px 46px rgba(0, 0, 0, 0.62)',
        backdropFilter: 'blur(12px)',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '9px',
        color: '#fff4da',
        fontFamily: '"Noto Serif SC", Georgia, serif',
        fontSize: '12.5px',
      }}
    >
      <span style={{ fontWeight: 700, color: '#ffd980', marginRight: '4px' }}>
        {shop.emoji} {shop.name}
      </span>
      <span style={{ fontSize: '11.5px', color: 'rgba(226, 234, 248, 0.75)' }}>
        （拖拽 360° 环视室内 · 可直接点击 3D 陈设）
      </span>

      {shopId === 'blindbox' && (
        <>
          <button type="button" onClick={onOpenBlindBox} style={btnStyle(false)}>
            🎁 拆 3D 角色盲盒 ({unlockedBlindBoxCount}/12)
          </button>
          <button type="button" onClick={onSpinGashapon} style={btnStyle(false)}>
            🔮 扭发光扭蛋机 ({unlockedGashaponCount}/12)
          </button>
          <button type="button" onClick={onOpenComicModal} style={btnStyle(true)}>
            🖼️ 奇境漫画盲盒 ({unlockedComicCount}/9)
          </button>
        </>
      )}

      {shopId === 'boutique' && (
        <>
          <button type="button" onClick={() => onInspectApparel('wizard')} style={btnStyle(false)}>
            🧙 学院长袍围巾
          </button>
          <button type="button" onClick={() => onInspectApparel('santa')} style={btnStyle(false)}>
            🧥 毛绒圣诞大衣
          </button>
          <button type="button" onClick={() => onInspectApparel('doll')} style={btnStyle(false)}>
            🧸 迷你娃衣展架
          </button>
        </>
      )}

      <button type="button" onClick={onExitShop} style={btnStyle(true)}>
        🚪 推门回街道 (E)
      </button>
    </div>
  );
};

/**
 * 3D 角色迷你盲盒开盒弹窗（先摇晃盲盒 → 盒盖弹开喷射彩带 → 再揭晓角色卡片的仪式感动画！）
 */
export const BlindBoxUnboxModal = ({
  result,
  unlockedIds,
  onUnboxAgain,
  onSwitchToCharacter,
  onClose,
}: {
  result: { charId: CharacterId; isNew: boolean; rarity: 'SSR' | 'SR' | 'R' } | null;
  unlockedIds: CharacterId[];
  onUnboxAgain: () => void;
  onSwitchToCharacter: (id: CharacterId) => void;
  onClose: () => void;
}) => {
  const [phase, setPhase] = useState<'shaking' | 'burst' | 'revealed'>('shaking');

  useEffect(() => {
    if (!result) return;
    setPhase('shaking');
    const t1 = window.setTimeout(() => setPhase('burst'), 680);
    const t2 = window.setTimeout(() => setPhase('revealed'), 1220);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [result]);

  if (!result) return null;
  const charMeta = CHARACTER_ROSTER.find((c) => c.id === result.charId) ?? CHARACTER_ROSTER[0];
  const confettiPalette = ['#ff5964', '#ffd166', '#4cc9f0', '#7ae582', '#ff99c8', '#ffe8a3'];

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 62,
        background: 'rgba(6, 9, 22, 0.72)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <style>{`
        @keyframes bbShake {
          0%, 100% { transform: translate(0, 0) rotate(0deg) scale(1); }
          15% { transform: translate(-7px, -4px) rotate(-9deg) scale(1.04); }
          35% { transform: translate(8px, -2px) rotate(10deg) scale(1.06); }
          55% { transform: translate(-8px, -6px) rotate(-11deg) scale(1.08); }
          75% { transform: translate(6px, -3px) rotate(8deg) scale(1.1); }
          90% { transform: translate(-3px, -5px) rotate(-4deg) scale(1.12); }
        }
        @keyframes bbLidPop {
          0% { transform: translateY(0) rotate(0deg); opacity: 1; }
          100% { transform: translateY(-68px) rotate(-26deg) scale(1.12); opacity: 0; }
        }
        @keyframes bbConfetti {
          0% { transform: translate(0, 0) scale(0.4) rotate(0deg); opacity: 1; }
          100% { transform: translate(var(--dx), var(--dy)) scale(1.05) rotate(var(--rot)); opacity: 0; }
        }
        @keyframes bbCardReveal {
          0% { transform: scale(0.76) translateY(18px); opacity: 0; }
          70% { transform: scale(1.04) translateY(-3px); opacity: 1; }
          100% { transform: scale(1) translateY(0); opacity: 1; }
        }
      `}</style>
      <div
        onClick={(e) => {
          e.stopPropagation();
          if (phase !== 'revealed') setPhase('revealed');
        }}
        style={{
          position: 'relative',
          overflow: 'hidden',
          width: 'min(440px, 92vw)',
          borderRadius: '20px',
          background: 'linear-gradient(180deg, rgba(32, 22, 52, 0.97), rgba(14, 18, 36, 0.98))',
          border: '1.5px solid rgba(255, 212, 122, 0.78)',
          boxShadow: '0 26px 72px rgba(0, 0, 0, 0.72)',
          padding: '22px 24px',
          color: '#fff4dc',
          textAlign: 'center',
          fontFamily: '"Noto Serif SC", Georgia, serif',
        }}
      >
        {/* 阶段 1 & 2：盲盒摇晃 + 弹盖喷彩带仪式 */}
        {phase !== 'revealed' ? (
          <div style={{ padding: '26px 8px 22px', position: 'relative', minHeight: '260px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ fontSize: '12px', letterSpacing: '2px', color: '#ffd97d', marginBottom: '26px' }}>
              {phase === 'shaking' ? '✨ 正在摇晃圣诞盲盒…' : '🎉 咔嗒！盒盖弹开！'}
            </div>
            <div
              style={{
                position: 'relative',
                width: '112px',
                height: '112px',
                animation: phase === 'shaking' ? 'bbShake 0.42s ease-in-out infinite' : 'none',
              }}
            >
              {/* 盲盒盒盖 */}
              <div
                style={{
                  position: 'absolute',
                  top: '-14px',
                  left: '-6px',
                  width: '124px',
                  height: '30px',
                  borderRadius: '10px',
                  background: 'linear-gradient(135deg, #e5384f, #b5172e)',
                  border: '2px solid #ffd87d',
                  boxShadow: '0 6px 18px rgba(0,0,0,0.4)',
                  animation: phase === 'burst' ? 'bbLidPop 0.5s ease-out forwards' : 'none',
                  zIndex: 3,
                }}
              >
                <div style={{ position: 'absolute', inset: '0 auto 0 50%', width: '18px', transform: 'translateX(-50%)', background: '#ffd87d' }} />
              </div>
              {/* 盲盒盒身 */}
              <div
                style={{
                  width: '112px',
                  height: '104px',
                  marginTop: '8px',
                  borderRadius: '14px',
                  background: 'linear-gradient(180deg, #d62839, #8d1424)',
                  border: '2px solid #ffd87d',
                  boxShadow: phase === 'burst' ? '0 0 48px rgba(255, 214, 118, 0.85)' : '0 14px 32px rgba(0,0,0,0.45)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '42px',
                  position: 'relative',
                }}
              >
                <div style={{ position: 'absolute', top: 0, bottom: 0, width: '16px', background: 'rgba(255,216,125,0.9)' }} />
                <span style={{ position: 'relative', zIndex: 2 }}>{phase === 'burst' ? '✨' : '🎁'}</span>
              </div>
              {/* 盒盖弹开瞬间喷射 22 条彩色纸屑彩带 */}
              {phase === 'burst' &&
                Array.from({ length: 22 }).map((_, ci) => {
                  const ang = (ci / 22) * Math.PI * 2;
                  const dist = 85 + (ci % 4) * 34;
                  const dx = `${Math.round(Math.cos(ang) * dist)}px`;
                  const dy = `${Math.round(Math.sin(ang) * dist - 26)}px`;
                  const rot = `${(ci * 73) % 360}deg`;
                  return (
                    <span
                      key={ci}
                      style={
                        {
                          position: 'absolute',
                          left: '50%',
                          top: '20%',
                          width: ci % 2 === 0 ? '10px' : '6px',
                          height: ci % 2 === 0 ? '18px' : '12px',
                          borderRadius: '3px',
                          background: confettiPalette[ci % confettiPalette.length],
                          '--dx': dx,
                          '--dy': dy,
                          '--rot': rot,
                          animation: 'bbConfetti 0.56s cubic-bezier(0.15, 0.85, 0.35, 1) forwards',
                        } as React.CSSProperties
                      }
                    />
                  );
                })}
            </div>
            <div style={{ marginTop: '24px', fontSize: '11.5px', color: 'rgba(235, 224, 200, 0.7)' }}>
              （轻点任意处可直接揭晓）
            </div>
          </div>
        ) : (
        <div style={{ animation: 'bbCardReveal 0.38s cubic-bezier(0.18, 0.89, 0.32, 1.18) forwards' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '11px', letterSpacing: '2px', color: '#ffd97d' }}>
            3D BLIND BOX UNBOXING · {unlockedIds.length}/12
          </span>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'transparent', border: 'none', color: '#ffd97d', fontSize: '15px', cursor: 'pointer' }}
          >
            ✕
          </button>
        </div>

        <div
          style={{
            margin: '16px auto 12px',
            width: '104px',
            height: '104px',
            borderRadius: '50%',
            background: `radial-gradient(circle, ${charMeta.bg}, rgba(255,210,115,0.22))`,
            border: '2px solid rgba(255, 224, 146, 0.85)',
            boxShadow: '0 0 36px rgba(255, 194, 88, 0.42)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '50px',
          }}
        >
          {charMeta.emoji}
        </div>

        <div style={{ display: 'inline-flex', gap: '6px', alignItems: 'center', marginBottom: '6px' }}>
          <span
            style={{
              padding: '2px 9px',
              borderRadius: '999px',
              background: result.rarity === 'SSR' ? '#e53955' : result.rarity === 'SR' ? '#d98a1e' : '#3568a8',
              color: '#fff',
              fontSize: '11px',
              fontWeight: 700,
            }}
          >
            {result.rarity} 3D 盲盒手办
          </span>
          {result.isNew && (
            <span
              style={{
                padding: '2px 8px',
                borderRadius: '999px',
                background: 'rgba(72, 214, 142, 0.25)',
                border: '1px solid #5ee29b',
                color: '#8effc2',
                fontSize: '11px',
                fontWeight: 700,
              }}
            >
              NEW 新图鉴！
            </span>
          )}
        </div>

        <h3 style={{ margin: '4px 0', fontSize: '22px', color: '#fff6de' }}>
          恭喜拆出 · {charMeta.name}！
        </h3>
        <p style={{ margin: '4px 0 14px', fontSize: '12.5px', color: 'rgba(228, 236, 250, 0.8)' }}>
          所属系列：{charMeta.group} · 精致 3D 圣诞限定手办已收入盲盒陈列柜！
        </p>

        {/* 图鉴进度徽章 */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: '6px',
            padding: '10px',
            borderRadius: '12px',
            background: 'rgba(255,255,255,0.05)',
            marginBottom: '16px',
          }}
        >
          {CHARACTER_ROSTER.map((c) => {
            const got = unlockedIds.includes(c.id);
            return (
              <span
                key={c.id}
                title={got ? c.name : '未拆出'}
                style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '8px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: got ? 'rgba(255, 212, 118, 0.24)' : 'rgba(255,255,255,0.05)',
                  border: got ? '1px solid rgba(255, 216, 126, 0.65)' : '1px dashed rgba(255,255,255,0.18)',
                  opacity: got ? 1 : 0.4,
                  fontSize: '14px',
                }}
              >
                {got ? c.emoji : '?'}
              </span>
            );
          })}
        </div>

        <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={onUnboxAgain}
            style={{
              padding: '8px 18px',
              borderRadius: '999px',
              border: 'none',
              background: 'linear-gradient(135deg, #f7c768, #e09846)',
              color: '#1b1414',
              fontSize: '13px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            🎁 再拆一盒
          </button>
          <button
            type="button"
            onClick={() => onSwitchToCharacter(charMeta.id)}
            style={{
              padding: '8px 16px',
              borderRadius: '999px',
              border: '1px solid rgba(255, 214, 128, 0.65)',
              background: 'rgba(182, 42, 66, 0.9)',
              color: '#fff4dc',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            🧸 换 TA 出门逛街
          </button>
        </div>
        </div>
        )}
      </div>
    </div>
  );
};

/**
 * 发光扭蛋机结果弹窗（圣诞小配饰 + 动画角色专属特征物品）
 */
export const GashaponPrizeModal = ({
  result,
  unlockedIds,
  onSpinAgain,
  onClose,
}: {
  result: { prize: GashaponPrize; isNew: boolean } | null;
  unlockedIds: string[];
  onSpinAgain: () => void;
  onClose: () => void;
}) => {
  if (!result) return null;
  const { prize, isNew } = result;

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 62,
        background: 'rgba(6, 9, 22, 0.68)',
        backdropFilter: 'blur(7px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(460px, 92vw)',
          borderRadius: '20px',
          background: 'linear-gradient(180deg, rgba(20, 26, 54, 0.97), rgba(12, 16, 36, 0.98))',
          border: '1.5px solid rgba(154, 226, 255, 0.72)',
          boxShadow: '0 26px 72px rgba(0, 0, 0, 0.72)',
          padding: '22px 24px',
          color: '#f2f8ff',
          textAlign: 'center',
          fontFamily: '"Noto Serif SC", Georgia, serif',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '11px', letterSpacing: '2px', color: '#9de4ff' }}>
            GLOWING GASHAPON · 已收集 {unlockedIds.length}/{GASHAPON_PRIZES.length}
          </span>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'transparent', border: 'none', color: '#9de4ff', fontSize: '15px', cursor: 'pointer' }}
          >
            ✕
          </button>
        </div>

        <div
          style={{
            margin: '16px auto 12px',
            width: '100px',
            height: '100px',
            borderRadius: '50%',
            background: 'radial-gradient(circle at 35% 30%, #ffffff, #ffe08a 45%, #ff7ba6 100%)',
            boxShadow: '0 0 38px rgba(255, 166, 204, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '48px',
          }}
        >
          {prize.emoji}
        </div>

        <div style={{ display: 'inline-flex', gap: '6px', marginBottom: '6px' }}>
          <span
            style={{
              padding: '2px 9px',
              borderRadius: '999px',
              background: prize.category === '角色特征物品' ? 'rgba(232, 74, 114, 0.9)' : 'rgba(46, 138, 92, 0.9)',
              color: '#fff',
              fontSize: '11px',
              fontWeight: 700,
            }}
          >
            {prize.category} · {prize.rarity}
          </span>
          {isNew && (
            <span
              style={{
                padding: '2px 8px',
                borderRadius: '999px',
                background: 'rgba(255, 214, 112, 0.25)',
                border: '1px solid #ffd875',
                color: '#ffe89c',
                fontSize: '11px',
              }}
            >
              NEW
            </span>
          )}
        </div>

        <h3 style={{ margin: '4px 0', fontSize: '21px', color: '#fff7e0' }}>
          咔哒！扭出「{prize.name}」
        </h3>
        <p style={{ margin: '6px 0 14px', fontSize: '13px', color: 'rgba(226, 238, 255, 0.85)', lineHeight: 1.6 }}>
          {prize.desc}
        </p>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: '6px',
            padding: '10px',
            borderRadius: '12px',
            background: 'rgba(255,255,255,0.05)',
            marginBottom: '16px',
          }}
        >
          {GASHAPON_PRIZES.map((p) => {
            const got = unlockedIds.includes(p.id);
            return (
              <span
                key={p.id}
                title={got ? `${p.name}（${p.category}）` : '待扭出'}
                style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '50%',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: got ? 'rgba(154, 224, 255, 0.22)' : 'rgba(255,255,255,0.05)',
                  border: got ? '1px solid rgba(154, 224, 255, 0.65)' : '1px dashed rgba(255,255,255,0.18)',
                  opacity: got ? 1 : 0.4,
                  fontSize: '14px',
                }}
              >
                {got ? p.emoji : '?'}
              </span>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onSpinAgain}
          style={{
            padding: '9px 22px',
            borderRadius: '999px',
            border: 'none',
            background: 'linear-gradient(135deg, #ffd46c, #ff8ab2)',
            color: '#1b1420',
            fontSize: '13px',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          🔮 再扭一颗发光扭蛋
        </button>
      </div>
    </div>
  );
};

/**
 * 9 张专属「圣诞小镇 + 动画角色玩耍」奇境漫画图片盲盒抽卡 & 珍藏图鉴弹窗
 */
export const ComicBlindBoxModal = ({
  open,
  unlockedCardIds,
  activeCardId,
  onSelectCard,
  onDrawCard,
  onUnlockAll,
  onClose,
}: {
  open: boolean;
  unlockedCardIds: number[];
  activeCardId: number | null;
  onSelectCard: (id: number | null) => void;
  onDrawCard: () => void;
  onUnlockAll: () => void;
  onClose: () => void;
}) => {
  if (!open) return null;
  const activeCard =
    activeCardId !== null
      ? COMIC_BLIND_BOX_CARDS.find((c) => c.id === activeCardId) ?? null
      : null;

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 64,
        background: 'rgba(5, 8, 20, 0.78)',
        backdropFilter: 'blur(9px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(880px, 95vw)',
          maxHeight: '90vh',
          overflowY: 'auto',
          borderRadius: '22px',
          background: 'linear-gradient(180deg, rgba(24, 22, 46, 0.97), rgba(12, 15, 32, 0.98))',
          border: '1.5px solid rgba(255, 212, 128, 0.72)',
          boxShadow: '0 28px 80px rgba(0, 0, 0, 0.78)',
          padding: '20px 24px',
          color: '#fff4dc',
          fontFamily: '"Noto Serif SC", Georgia, serif',
        }}
      >
        {/* 顶栏 */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '14px' }}>
          <div>
            <div style={{ fontSize: '11px', letterSpacing: '2px', color: '#ffd878' }}>
              EXCLUSIVE COUPLE COMIC BLIND BOX · 9 CARDS COLLECTION
            </div>
            <h2 style={{ margin: '4px 0 0', fontSize: '20px', color: '#fff5d8' }}>
              🖼️ 奇境主题漫画图片盲盒（已收集 {unlockedCardIds.length} / 9）
            </h2>
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <button
              type="button"
              onClick={onDrawCard}
              style={{
                padding: '8px 16px',
                borderRadius: '999px',
                border: 'none',
                background: 'linear-gradient(135deg, #ffd46c, #ff8ba8)',
                color: '#1b141a',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              🎁 拆一包漫画盲盒
            </button>
            {unlockedCardIds.length < 9 && (
              <button
                type="button"
                onClick={onUnlockAll}
                style={{
                  padding: '7px 12px',
                  borderRadius: '999px',
                  border: '1px solid rgba(255, 212, 128, 0.5)',
                  background: 'rgba(255,255,255,0.08)',
                  color: '#ffe6ad',
                  fontSize: '12px',
                  cursor: 'pointer',
                }}
              >
                ✨ 全部一键解锁
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '5px 11px',
                borderRadius: '8px',
                border: '1px solid rgba(255, 212, 128, 0.4)',
                background: 'rgba(255,255,255,0.06)',
                color: '#ffd97d',
                fontSize: '14px',
                cursor: 'pointer',
              }}
            >
              ✕
            </button>
          </div>
        </div>

        {/* 主内容：左侧高清大图赏析 + 右侧 3x3 盲盒九宫格 */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: activeCard ? 'minmax(260px, 340px) 1fr' : '1fr',
            gap: '18px',
            alignItems: 'start',
          }}
        >
          {activeCard && (
            <div
              style={{
                borderRadius: '16px',
                background: 'rgba(255,255,255,0.05)',
                border: '1.5px solid rgba(255, 214, 130, 0.65)',
                padding: '12px',
                textAlign: 'center',
              }}
            >
              <img
                src={activeCard.url}
                alt={activeCard.title}
                style={{
                  width: '100%',
                  aspectRatio: '3 / 4',
                  objectFit: 'cover',
                  borderRadius: '12px',
                  boxShadow: '0 12px 32px rgba(0,0,0,0.55)',
                }}
              />
              <div style={{ marginTop: '10px', display: 'flex', justifyContent: 'center', gap: '6px' }}>
                <span
                  style={{
                    fontSize: '11px',
                    padding: '2px 9px',
                    borderRadius: '999px',
                    background: 'rgba(226, 56, 92, 0.88)',
                    color: '#fff',
                    fontWeight: 700,
                  }}
                >
                  No.0{activeCard.id} · {activeCard.rarity}
                </span>
                <span
                  style={{
                    fontSize: '11px',
                    padding: '2px 9px',
                    borderRadius: '999px',
                    background: 'rgba(255, 212, 118, 0.2)',
                    color: '#ffd982',
                  }}
                >
                  {activeCard.characters}
                </span>
              </div>
              <h3 style={{ margin: '8px 0 4px', fontSize: '16px', color: '#fff5d8' }}>
                {activeCard.title}
              </h3>
              <p style={{ margin: 0, fontSize: '12px', color: 'rgba(232, 238, 250, 0.82)', lineHeight: 1.55 }}>
                {activeCard.subtitle}
              </p>
            </div>
          )}

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
              gap: '10px',
            }}
          >
            {COMIC_BLIND_BOX_CARDS.map((card) => {
              const unlocked = unlockedCardIds.includes(card.id);
              const selected = activeCard?.id === card.id;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => (unlocked ? onSelectCard(card.id) : onDrawCard())}
                  style={{
                    padding: '6px',
                    borderRadius: '12px',
                    border: selected
                      ? '2px solid #ffd875'
                      : unlocked
                      ? '1px solid rgba(255, 212, 128, 0.45)'
                      : '1px dashed rgba(255, 212, 128, 0.32)',
                    background: unlocked ? 'rgba(255, 255, 255, 0.06)' : 'rgba(255, 200, 110, 0.06)',
                    color: '#fff4da',
                    cursor: 'pointer',
                    textAlign: 'left',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '5px',
                  }}
                >
                  {unlocked ? (
                    <img
                      src={card.url}
                      alt={card.title}
                      style={{
                        width: '100%',
                        aspectRatio: '3 / 4',
                        objectFit: 'cover',
                        borderRadius: '8px',
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '100%',
                        aspectRatio: '3 / 4',
                        borderRadius: '8px',
                        background: 'linear-gradient(145deg, rgba(168, 34, 62, 0.45), rgba(36, 44, 86, 0.65))',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                      }}
                    >
                      <span style={{ fontSize: '28px' }}>🎁</span>
                      <span style={{ fontSize: '11px', color: '#ffd982' }}>点击拆开 No.0{card.id}</span>
                    </div>
                  )}
                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#ffe8b2', lineHeight: 1.3 }}>
                    {unlocked ? `0${card.id}. ${card.characters}` : `神秘漫画卡 #0${card.id}`}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * 圣诞精品服装屋服饰细节赏析弹窗（魔法学院长袍围巾 / 红白毛绒圣诞大衣 / 迷你娃衣陈列架）
 */
export const BoutiqueApparelModal = ({
  line,
  onSelectLine,
  onClose,
}: {
  line: BoutiqueApparelLine | null;
  onSelectLine: (l: BoutiqueApparelLine) => void;
  onClose: () => void;
}) => {
  if (!line) return null;
  const info = APPAREL_DETAILS[line];

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 62,
        background: 'rgba(6, 10, 22, 0.62)',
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
          width: 'min(480px, 92vw)',
          borderRadius: '20px',
          background: 'linear-gradient(180deg, rgba(24, 28, 50, 0.97), rgba(14, 18, 34, 0.98))',
          border: '1.5px solid rgba(248, 206, 122, 0.72)',
          boxShadow: '0 26px 68px rgba(0, 0, 0, 0.68)',
          padding: '20px 22px',
          color: '#fff4dc',
          fontFamily: '"Noto Serif SC", Georgia, serif',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <span style={{ fontSize: '11px', letterSpacing: '2px', color: '#ffd97d' }}>
            CHRISTMAS BOUTIQUE · 3D APPAREL SHOWCASE
          </span>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'transparent', border: 'none', color: '#ffd97d', fontSize: '15px', cursor: 'pointer' }}
          >
            ✕
          </button>
        </div>

        {/* 三大系列切换标签 */}
        <div style={{ display: 'flex', gap: '7px', marginBottom: '14px', flexWrap: 'wrap' }}>
          {(['wizard', 'santa', 'doll'] as BoutiqueApparelLine[]).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => onSelectLine(k)}
              style={{
                padding: '6px 12px',
                borderRadius: '999px',
                border: line === k ? '1.5px solid #ffd97d' : '1px solid rgba(255,212,128,0.3)',
                background: line === k ? 'rgba(246, 198, 98, 0.94)' : 'rgba(255,255,255,0.06)',
                color: line === k ? '#1b1414' : '#ffe9b8',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {APPAREL_DETAILS[k].emoji}{' '}
              {k === 'wizard' ? '学院长袍' : k === 'santa' ? '圣诞大衣' : '迷你娃衣'}
            </button>
          ))}
        </div>

        <h3 style={{ margin: '0 0 6px', fontSize: '19px', color: '#fff6de' }}>
          {info.emoji} {info.title}
        </h3>
        <div style={{ fontSize: '12px', color: '#ffd87e', marginBottom: '10px' }}>
          {info.subtitle} · {info.highlight}
        </div>
        <p style={{ margin: '0 0 14px', fontSize: '13px', color: 'rgba(232, 238, 250, 0.86)', lineHeight: 1.65 }}>
          {info.desc}
        </p>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '12px', color: 'rgba(255,232,184,0.8)' }}>主色调织物色卡：</span>
          {info.colors.map((c, idx) => (
            <span
              key={idx}
              style={{
                width: '20px',
                height: '20px',
                borderRadius: '50%',
                background: c,
                border: '1.5px solid rgba(255,255,255,0.75)',
                display: 'inline-block',
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
