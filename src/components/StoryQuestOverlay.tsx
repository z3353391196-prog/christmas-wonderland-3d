import { useEffect, useRef, useState } from 'react';
import {
  STORY_ROUTES,
  type StoryRouteId,
  type StoryStampId,
  type StoryStepId,
} from '../scene/storyRoutes';
import { audioEngine } from '../utils/audioEngine';

/**
 * 顶部轻巧双线剧情引导胶囊 + 持久印章展示条
 */
export const StoryQuestBar = ({
  activeRoute,
  stepIndex,
  completedRoutes,
  unlockedStamps,
  onSelectRoute,
  onOpenCurrentStep,
  onSnapGroupPhoto,
}: {
  activeRoute: StoryRouteId;
  stepIndex: number;
  completedRoutes: StoryRouteId[];
  unlockedStamps: StoryStampId[];
  onSelectRoute: (route: StoryRouteId) => void;
  onOpenCurrentStep: () => void;
  onSnapGroupPhoto: () => void;
}) => {
  const route = STORY_ROUTES[activeRoute];
  const isRouteDone = stepIndex >= route.steps.length;
  const currentStep = route.steps[Math.min(stepIndex, route.steps.length - 1)];

  return (
    <div
      style={{
        position: 'absolute',
        top: '96px',
        left: '24px',
        zIndex: 16,
        maxWidth: 'min(420px, 86vw)',
        padding: '10px 14px',
        borderRadius: '14px',
        background: 'rgba(18, 20, 52, 0.84)',
        border: `1px solid ${route.accentColor}88`,
        backdropFilter: 'blur(10px)',
        boxShadow: '0 14px 36px rgba(10, 8, 32, 0.5)',
        color: '#fff4de',
        fontFamily: '"Noto Serif SC", Georgia, serif',
      }}
    >
      {/* 路线切换 + 双线印章 */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: '5px' }}>
          {(['lulu-lumei', 'chiikawa-trio'] as StoryRouteId[]).map((rid) => {
            const r = STORY_ROUTES[rid];
            const active = rid === activeRoute;
            const cleared = completedRoutes.includes(rid);
            return (
              <button
                key={rid}
                type="button"
                onClick={() => onSelectRoute(rid)}
                style={{
                  padding: '3px 9px',
                  borderRadius: '999px',
                  border: active ? `1px solid ${r.accentColor}` : '1px solid rgba(255,255,255,0.18)',
                  background: active ? `${r.accentColor}33` : 'rgba(255,255,255,0.05)',
                  color: active ? '#fff8e8' : 'rgba(232, 236, 255, 0.72)',
                  fontSize: '11px',
                  fontWeight: active ? 700 : 500,
                  cursor: 'pointer',
                }}
              >
                {rid === 'lulu-lumei' ? '🍊 噜噜线' : '🎀 吉伊线'}
                {cleared ? ' ✓' : ''}
              </button>
            );
          })}
        </div>

        {/* 持久印章小图标 */}
        <div style={{ display: 'flex', gap: '5px', alignItems: 'center', fontSize: '11px' }}>
          <span
            title="线 A 暖心红薯章"
            style={{
              padding: '2px 7px',
              borderRadius: '999px',
              background: unlockedStamps.includes('sweetpotato') ? 'rgba(255, 179, 71, 0.28)' : 'rgba(255,255,255,0.06)',
              border: unlockedStamps.includes('sweetpotato') ? '1px solid #ffb347' : '1px dashed rgba(255,255,255,0.2)',
              opacity: unlockedStamps.includes('sweetpotato') ? 1 : 0.45,
            }}
          >
            🍠 薯章
          </span>
          <span
            title="线 B 魔法平安果章"
            style={{
              padding: '2px 7px',
              borderRadius: '999px',
              background: unlockedStamps.includes('apple') ? 'rgba(255, 122, 168, 0.28)' : 'rgba(255,255,255,0.06)',
              border: unlockedStamps.includes('apple') ? '1px solid #ff7aa8' : '1px dashed rgba(255,255,255,0.2)',
              opacity: unlockedStamps.includes('apple') ? 1 : 0.45,
            }}
          >
            🍎 果章
          </span>
        </div>
      </div>

      {/* 当前剧情步骤提示与一键推进 */}
      <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
        <div style={{ fontSize: '12px', lineHeight: 1.45 }}>
          {isRouteDone ? (
            <span style={{ color: '#ffe394', fontWeight: 600 }}>
              ✨ 已通关「{route.name}」！可切另一条线或拍全员彩蛋合影～
            </span>
          ) : (
            <>
              <div style={{ fontWeight: 700, color: '#ffe39a' }}>
                {currentStep.emoji} {currentStep.shortTitle}（{stepIndex + 1}/5）
              </div>
              <div style={{ fontSize: '11px', color: 'rgba(228, 234, 255, 0.78)' }}>
                {currentStep.landmarkName}
              </div>
            </>
          )}
        </div>
        <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
          {isRouteDone ? (
            <button
              type="button"
              onClick={onSnapGroupPhoto}
              style={{
                padding: '6px 11px',
                borderRadius: '999px',
                border: 'none',
                background: 'linear-gradient(135deg, #ffc45a, #ff8b4a)',
                color: '#1b1414',
                fontSize: '11.5px',
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              📸 全员合影
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenCurrentStep}
              style={{
                padding: '6px 12px',
                borderRadius: '999px',
                border: 'none',
                background: `linear-gradient(135deg, ${route.accentColor}, #ff8a4c)`,
                color: '#18121e',
                fontSize: '11.5px',
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {currentStep.emoji} 开始互动
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

/**
 * 通用 4 步手感微交互 + 收尾仪式拍立得结局卡（双线复用同一组件，纯数据切换情绪节奏与彩蛋！）
 */
export const StoryStepModal = ({
  open,
  routeId,
  stepId,
  onCompleteStep,
  onTriggerAppleTreeShake,
  onClose,
}: {
  open: boolean;
  routeId: StoryRouteId;
  stepId: StoryStepId | null;
  onCompleteStep: (step: StoryStepId, meta: { easterEgg?: boolean }) => void;
  onTriggerAppleTreeShake: () => void;
  onClose: () => void;
}) => {
  const route = STORY_ROUTES[routeId];
  const step = route.steps.find((s) => s.id === stepId) ?? null;

  // 通用交互局部状态
  const [tapCount, setTapCount] = useState(0);
  const [roastFlips, setRoastFlips] = useState(0);
  const [needlePos, setNeedlePos] = useState(0.5);
  const [burntEgg, setBurntEgg] = useState(false);
  const [chargePct, setChargePct] = useState(0);
  const [holding, setHolding] = useState(false);
  const [finished, setFinished] = useState(false);
  const [triggeredEasterEgg, setTriggeredEasterEgg] = useState(false);
  const [particles, setParticles] = useState<number[]>([]);

  const needleRef = useRef(0.5);
  const dirRef = useRef(1);

  // 每次打开步骤重置状态
  useEffect(() => {
    if (!open || !stepId) return;
    setTapCount(0);
    setRoastFlips(0);
    setBurntEgg(false);
    setChargePct(0);
    setHolding(false);
    setFinished(false);
    setTriggeredEasterEgg(false);
    setParticles([]);
  }, [open, routeId, stepId]);

  // 烤红薯：温控指针动画（线 A 温柔节奏，线 B 慌张快节奏！）
  useEffect(() => {
    if (!open || stepId !== 'roast' || finished) return;
    let raf = 0;
    let last = performance.now();
    const speed = routeId === 'chiikawa-trio' ? 1.55 : 0.92;
    const tick = (now: number) => {
      const dt = Math.min((now - last) * 0.001, 0.05);
      last = now;
      needleRef.current += dirRef.current * speed * dt;
      if (needleRef.current >= 0.96) {
        needleRef.current = 0.96;
        dirRef.current = -1;
      } else if (needleRef.current <= 0.04) {
        needleRef.current = 0.04;
        dirRef.current = 1;
      }
      setNeedlePos(needleRef.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [open, stepId, routeId, finished]);

  // 魔法施法：长按蓄力进度
  useEffect(() => {
    if (!open || stepId !== 'enchant' || !holding || finished) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) * 0.001, 0.05);
      last = now;
      setChargePct((prev) => {
        const next = Math.min(100, prev + dt * 78);
        if (next >= 100) {
          setHolding(false);
          setFinished(true);
          audioEngine.playHeartReveal();
        }
        return next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [open, stepId, holding, finished]);

  if (!open || !step || !stepId) return null;

  const burstParticles = () => {
    setParticles((prev) => [...prev.slice(-10), Date.now(), Date.now() + 1, Date.now() + 2]);
  };

  const handleDigTap = () => {
    if (finished) return;
    audioEngine.playBrushRustle();
    burstParticles();
    const next = tapCount + 1;
    setTapCount(next);
    if (next >= 3) {
      const isEgg = routeId === 'chiikawa-trio' ? true : Math.random() < 0.45;
      setTriggeredEasterEgg(isEgg);
      setFinished(true);
      audioEngine.playPurchase();
    }
  };

  const handleRoastFlip = () => {
    if (finished) return;
    audioEngine.playSwitchChime();
    burstParticles();
    const inSweetSpot = needleRef.current >= 0.34 && needleRef.current <= 0.66;
    if (!inSweetSpot && routeId === 'chiikawa-trio') {
      setBurntEgg(true);
    }
    const next = roastFlips + 1;
    setRoastFlips(next);
    if (next >= 2) {
      const egg = routeId === 'chiikawa-trio' && (burntEgg || !inSweetSpot);
      setTriggeredEasterEgg(egg);
      setFinished(true);
      audioEngine.playEatOrDrink();
    }
  };

  const handlePickTap = () => {
    if (finished) return;
    audioEngine.playLampSparkle();
    onTriggerAppleTreeShake();
    burstParticles();
    const needed = routeId === 'chiikawa-trio' ? 3 : 2;
    const next = tapCount + 1;
    setTapCount(next);
    if (next >= needed) {
      setFinished(true);
      audioEngine.playChurchBell();
    }
  };

  const handleFinaleTrigger = () => {
    setFinished(true);
    audioEngine.playHeartReveal();
    onCompleteStep('finale', { easterEgg: true });
  };

  const isChiikawa = routeId === 'chiikawa-trio';

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 66,
        background: 'rgba(10, 10, 32, 0.72)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(480px, 94vw)',
          borderRadius: '22px',
          background: route.cardGradient,
          border: `1.5px solid ${route.accentColor}cc`,
          boxShadow: '0 28px 80px rgba(8, 6, 28, 0.78)',
          padding: '22px 24px',
          color: '#fff6e4',
          textAlign: 'center',
          fontFamily: '"Noto Serif SC", Georgia, serif',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* 顶栏 */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
          <span style={{ fontSize: '11px', letterSpacing: '1.4px', color: route.accentColor, fontWeight: 700 }}>
            {route.badge} · {step.shortTitle}
          </span>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'transparent', border: 'none', color: '#ffe39a', fontSize: '16px', cursor: 'pointer' }}
          >
            ✕
          </button>
        </div>

        {/* 角色剧情台词气泡 */}
        <div
          style={{
            padding: '10px 14px',
            borderRadius: '12px',
            background: 'rgba(255, 255, 255, 0.08)',
            border: '1px solid rgba(255, 224, 152, 0.25)',
            fontSize: '13px',
            lineHeight: 1.65,
            marginBottom: '16px',
            textAlign: 'left',
          }}
        >
          {finished
            ? triggeredEasterEgg && step.easterEggLine
              ? step.easterEggLine
              : step.successLine
            : step.introLine}
        </div>

        {/* 4 步专属可玩手势舞台 */}
        {stepId === 'dig' && (
          <div style={{ padding: '8px 0 14px' }}>
            <div style={{ fontSize: '54px', transition: 'transform 0.14s ease', transform: `translateY(${finished ? -18 : -tapCount * 5}px) scale(${finished ? 1.18 : 1 + tapCount * 0.05})` }}>
              {finished ? (triggeredEasterEgg && !isChiikawa ? '✨🍠✨' : '🍠') : '🌱'}
            </div>
            <div style={{ fontSize: '12px', color: '#ffd98e', margin: '8px 0 12px' }}>
              {finished
                ? isChiikawa
                  ? '🐰 乌萨奇一招掀飞超大红薯！'
                  : triggeredEasterEgg
                  ? '🌟 挖到稀有金心大红薯！'
                  : '❄️ 红薯清脆出土！'
                : isChiikawa && tapCount > 0
                ? `吉伊哼哧拔了 ${tapCount}/3 下，还纹丝不动…`
                : `连点刨雪进度：${tapCount} / 3`}
            </div>
            {particles.length > 0 && (
              <div style={{ fontSize: '14px', letterSpacing: '6px', opacity: 0.85, marginBottom: '8px' }}>
                ❄️ 🤎 ✨ ❄️
              </div>
            )}
            {!finished && (
              <button
                type="button"
                onClick={handleDigTap}
                style={{
                  padding: '11px 24px',
                  borderRadius: '999px',
                  border: 'none',
                  background: `linear-gradient(135deg, ${route.accentColor}, #ff7e42)`,
                  color: '#1c1414',
                  fontSize: '14px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 8px 24px rgba(255, 146, 62, 0.45)',
                }}
              >
                {step.actionButtonLabel}（{tapCount}/3）
              </button>
            )}
          </div>
        )}

        {stepId === 'roast' && (
          <div style={{ padding: '8px 0 14px' }}>
            <div style={{ fontSize: '50px', marginBottom: '10px' }}>{finished ? '✨🍠💨' : '🔥🍠🔥'}</div>
            {/* 控火温控条 */}
            <div
              style={{
                position: 'relative',
                height: '22px',
                borderRadius: '999px',
                background: 'linear-gradient(90deg, #3b5998 0%, #ffb347 34%, #ffd86b 50%, #ffb347 66%, #d62828 100%)',
                border: '1.5px solid rgba(255, 232, 168, 0.7)',
                margin: '0 auto 12px',
                maxWidth: '340px',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  top: '-4px',
                  left: `calc(${Math.round(needlePos * 100)}% - 6px)`,
                  width: '12px',
                  height: '28px',
                  borderRadius: '6px',
                  background: '#ffffff',
                  boxShadow: '0 0 12px #fff2a8',
                }}
              />
            </div>
            <div style={{ fontSize: '12px', color: '#ffd98e', marginBottom: '12px' }}>
              {finished ? '🔥 金光暖气飘出，香甜出炉！' : `已翻面：${roastFlips} / 2 次（对准中间金色温火区）`}
            </div>
            {!finished && (
              <button
                type="button"
                onClick={handleRoastFlip}
                style={{
                  padding: '11px 24px',
                  borderRadius: '999px',
                  border: 'none',
                  background: `linear-gradient(135deg, ${route.accentColor}, #ff6e3a)`,
                  color: '#1c1414',
                  fontSize: '14px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {step.actionButtonLabel}（{roastFlips}/2）
              </button>
            )}
          </div>
        )}

        {stepId === 'pick' && (
          <div style={{ padding: '8px 0 14px' }}>
            <div style={{ fontSize: '52px', marginBottom: '10px' }}>
              {finished ? '🍎🍎🍎' : isChiikawa && tapCount === 1 ? '🪑🐱' : '🌳🔔🍎'}
            </div>
            <div style={{ fontSize: '12px', color: '#ffd98e', marginBottom: '12px' }}>
              {finished
                ? '🍎 叮铃铃——红苹果雨哗啦啦落下！'
                : isChiikawa
                ? tapCount === 0
                  ? '吉伊够不着高处红苹果，点一下试试！'
                  : tapCount === 1
                  ? '小八搬来了小木凳！再点一下看乌萨奇冲刺撞铃铛！'
                  : '乌萨奇助跑撞铃铛中！'
                : `轻摇苹果树与小金铃：${tapCount} / 2`}
            </div>
            {!finished && (
              <button
                type="button"
                onClick={handlePickTap}
                style={{
                  padding: '11px 24px',
                  borderRadius: '999px',
                  border: 'none',
                  background: `linear-gradient(135deg, #ff6b81, ${route.accentColor})`,
                  color: '#1c1414',
                  fontSize: '14px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {step.actionButtonLabel}
              </button>
            )}
          </div>
        )}

        {stepId === 'enchant' && (
          <div style={{ padding: '8px 0 14px' }}>
            <div
              style={{
                width: '108px',
                height: '108px',
                margin: '0 auto 12px',
                borderRadius: '50%',
                border: `3px solid ${finished ? '#ffd86b' : route.accentColor}`,
                boxShadow: `0 0 ${16 + chargePct * 0.45}px ${route.accentColor}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '48px',
                background: `conic-gradient(${route.accentColor} ${chargePct * 3.6}deg, rgba(255,255,255,0.08) 0deg)`,
              }}
            >
              <div
                style={{
                  width: '90px',
                  height: '90px',
                  borderRadius: '50%',
                  background: 'rgba(18, 18, 44, 0.94)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {finished ? (isChiikawa ? '🎀🍎' : '✨🍎') : '🍎'}
              </div>
            </div>
            <div style={{ fontSize: '12px', color: '#ffd98e', marginBottom: '12px' }}>
              {finished
                ? isChiikawa
                  ? '✨ 魔法光点歪歪扭扭绕圈，“啵”地变出蝴蝶结平安果！'
                  : '✨ 星尘缠绕两圈，发光红丝带魔法平安果诞生！'
                : `长按下方按钮蓄力施法：${Math.round(chargePct)}%`}
            </div>
            {!finished && (
              <button
                type="button"
                onPointerDown={() => setHolding(true)}
                onPointerUp={() => setHolding(false)}
                onPointerLeave={() => setHolding(false)}
                onClick={() => {
                  // 兼容触控板轻点：每次点击也推进 34%，防止长按不便时卡关
                  setChargePct((prev) => {
                    const next = Math.min(100, prev + 34);
                    if (next >= 100) {
                      setFinished(true);
                      audioEngine.playHeartReveal();
                    }
                    return next;
                  });
                }}
                style={{
                  padding: '12px 26px',
                  borderRadius: '999px',
                  border: 'none',
                  background: `linear-gradient(135deg, #ffe07d, ${route.accentColor})`,
                  color: '#1b1414',
                  fontSize: '14px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  userSelect: 'none',
                }}
              >
                {holding ? '✨ 星尘环绕蓄力中…' : step.actionButtonLabel}
              </button>
            )}
          </div>
        )}

        {/* 第 5 步：收尾仪式 + 拍立得结局纪念卡 */}
        {stepId === 'finale' && !finished && (
          <div style={{ padding: '10px 0 14px' }}>
            <div style={{ fontSize: '50px', marginBottom: '12px' }}>
              {isChiikawa ? '🌉🍠🍎🎇' : '🎄🍠🍎💝'}
            </div>
            <button
              type="button"
              onClick={handleFinaleTrigger}
              style={{
                padding: '12px 28px',
                borderRadius: '999px',
                border: 'none',
                background: `linear-gradient(135deg, #ffd86b, ${route.accentColor})`,
                color: '#1b1414',
                fontSize: '14.5px',
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: '0 10px 28px rgba(255, 168, 72, 0.5)',
              }}
            >
              {step.actionButtonLabel}
            </button>
          </div>
        )}

        {stepId === 'finale' && finished && (
          <div
            style={{
              margin: '6px auto 12px',
              padding: '12px 12px 16px',
              borderRadius: '10px',
              background: '#fffaf0',
              color: '#2d2026',
              maxWidth: '340px',
              boxShadow: '0 18px 40px rgba(0,0,0,0.55)',
              transform: 'rotate(-1.2deg)',
            }}
          >
            <img
              src={route.polaroidImageUrl}
              alt={route.polaroidTitle}
              style={{
                width: '100%',
                height: '190px',
                objectFit: 'cover',
                borderRadius: '6px',
                display: 'block',
                marginBottom: '10px',
              }}
            />
            <div style={{ fontSize: '15px', fontWeight: 700, marginBottom: '4px' }}>
              {route.polaroidTitle}
            </div>
            <div style={{ fontSize: '11.5px', color: '#7a5258', marginBottom: '6px' }}>
              {route.polaroidSubtitle}
            </div>
            <div style={{ fontSize: '12px', lineHeight: 1.5, color: '#422930', fontStyle: 'italic' }}>
              {route.polaroidQuote}
            </div>
            <div
              style={{
                marginTop: '10px',
                display: 'inline-block',
                padding: '3px 10px',
                borderRadius: '999px',
                border: '1.5px solid #d43848',
                color: '#c41e2e',
                fontSize: '11px',
                fontWeight: 700,
              }}
            >
              {route.stampEmoji} 已盖章解锁：{route.stampTitle}
            </div>
          </div>
        )}

        {/* 完成当前步按钮 */}
        {finished && stepId !== 'finale' && (
          <button
            type="button"
            onClick={() => onCompleteStep(stepId, { easterEgg: triggeredEasterEgg })}
            style={{
              marginTop: '8px',
              padding: '10px 26px',
              borderRadius: '999px',
              border: 'none',
              background: 'linear-gradient(135deg, #ffd86b, #ff9642)',
              color: '#1b1414',
              fontSize: '13.5px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            ✨ 收进背包，前往下一步 →
          </button>
        )}

        {finished && stepId === 'finale' && (
          <button
            type="button"
            onClick={onClose}
            style={{
              marginTop: '8px',
              padding: '9px 24px',
              borderRadius: '999px',
              border: '1px solid rgba(255,220,140,0.65)',
              background: 'rgba(255,255,255,0.1)',
              color: '#fff4dc',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            🎇 回到雪夜欣赏大烟花
          </button>
        )}
      </div>
    </div>
  );
};
