import { useEffect, useRef, useState } from 'react';
import { audioEngine } from '../utils/audioEngine';

interface ChristmasLetterOverlayProps {
  visible: boolean;
  onEnter: (wishText: string) => void;
}

const QUICK_WISHES = [
  '岁岁年年一直在一起',
  '天天开心没烦恼',
  '和噜噜一起看今年初雪',
  '明年圣诞也要牵手过',
];

export const ChristmasLetterOverlay = ({ visible, onEnter }: ChristmasLetterOverlayProps) => {
  const [opened, setOpened] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [wish, setWish] = useState('平安喜乐，岁岁常欢愉');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // 2D 梦幻雪尘 + 流星视差背景
  useEffect(() => {
    if (!visible) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', onResize);

    const flakes = Array.from({ length: 120 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.8 + Math.random() * 2.4,
      vx: (Math.random() - 0.5) * 0.45,
      vy: 0.35 + Math.random() * 0.9,
      alpha: 0.25 + Math.random() * 0.65,
      phase: Math.random() * Math.PI * 2,
      warm: Math.random() < 0.28,
    }));

    let meteor = { active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0 };
    let tick = 0;

    const render = () => {
      tick += 0.016;
      ctx.clearRect(0, 0, width, height);

      // 细腻柔雪与暖金星尘
      for (const f of flakes) {
        f.y += f.vy;
        f.x += f.vx + Math.sin(tick * 1.1 + f.phase) * 0.28;
        if (f.y > height + 8) {
          f.y = -8;
          f.x = Math.random() * width;
        }
        if (f.x < -8) f.x = width + 8;
        if (f.x > width + 8) f.x = -8;

        const twinkle = 0.65 + 0.35 * Math.sin(tick * 2.4 + f.phase);
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = f.warm
          ? `rgba(255, 224, 152, ${f.alpha * twinkle})`
          : `rgba(232, 242, 255, ${f.alpha * twinkle})`;
        ctx.fill();
      }

      // 偶发金色小流星
      if (!meteor.active && Math.random() < 0.008) {
        meteor = {
          active: true,
          x: width * (0.25 + Math.random() * 0.65),
          y: height * (0.05 + Math.random() * 0.25),
          vx: -8.5 - Math.random() * 4,
          vy: 3.4 + Math.random() * 2,
          life: 1,
        };
      }
      if (meteor.active) {
        const grad = ctx.createLinearGradient(
          meteor.x,
          meteor.y,
          meteor.x - meteor.vx * 11,
          meteor.y - meteor.vy * 11
        );
        grad.addColorStop(0, `rgba(255, 240, 194, ${meteor.life * 0.9})`);
        grad.addColorStop(1, 'rgba(255, 240, 194, 0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(meteor.x, meteor.y);
        ctx.lineTo(meteor.x - meteor.vx * 11, meteor.y - meteor.vy * 11);
        ctx.stroke();
        meteor.x += meteor.vx;
        meteor.y += meteor.vy;
        meteor.life -= 0.025;
        if (meteor.life <= 0) meteor.active = false;
      }

      rafId = requestAnimationFrame(render);
    };

    render();
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, [visible]);

  if (!visible) return null;

  const handleOpenSeal = () => {
    audioEngine.playSealOpen();
    setOpened(true);
  };

  const handleEnterWonderland = () => {
    if (exiting) return;
    audioEngine.playLanternRelease();
    audioEngine.setMusicEnabled(true);
    setExiting(true);
    window.setTimeout(() => {
      onEnter(wish.trim() || '圣诞快乐');
    }, 520);
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 80,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background:
          'radial-gradient(ellipse at 50% 35%, rgba(28, 34, 68, 0.86) 0%, rgba(8, 12, 26, 0.96) 72%)',
        backdropFilter: 'blur(12px)',
        opacity: exiting ? 0 : 1,
        transition: 'opacity 0.55s ease',
        padding: '20px',
      }}
    >
      {/* 柔和童话绘本底景光晕（低透明度虚化，不喧宾夺主） */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: 'url(./art/letter-hero.webp)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          opacity: 0.16,
          filter: 'blur(10px) saturate(1.1)',
          pointerEvents: 'none',
        }}
      />
      <canvas
        ref={canvasRef}
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      />

      {!opened ? (
        /* 阶段 1：火漆封缄的圣诞信封 */
        <div
          style={{
            position: 'relative',
            width: 'min(480px, 92vw)',
            padding: '44px 36px 40px',
            borderRadius: '18px',
            background:
              'linear-gradient(155deg, rgba(252, 245, 232, 0.97) 0%, rgba(242, 228, 204, 0.97) 100%)',
            border: '2px solid rgba(212, 168, 86, 0.72)',
            boxShadow:
              '0 28px 80px rgba(0, 0, 0, 0.65), 0 0 60px rgba(255, 192, 92, 0.16), inset 0 0 0 6px rgba(212, 168, 86, 0.16)',
            textAlign: 'center',
            color: '#462c1c',
            fontFamily: '"Noto Serif SC", Georgia, serif',
          }}
        >
          {/* 信封折痕装饰线 */}
          <div
            style={{
              position: 'absolute',
              inset: '12px',
              borderRadius: '12px',
              border: '1px dashed rgba(176, 132, 66, 0.42)',
              pointerEvents: 'none',
            }}
          />

          <p
            style={{
              margin: 0,
              fontSize: '11px',
              letterSpacing: '3.2px',
              color: '#9c7340',
              textTransform: 'uppercase',
            }}
          >
            90°N · 北极星邮局典藏特递 · DEC 25
          </p>

          <h2
            style={{
              margin: '16px 0 8px',
              fontSize: '28px',
              fontWeight: 600,
              letterSpacing: '5px',
              color: '#7a1f24',
            }}
          >
            圣 诞 来 信
          </h2>

          <p
            style={{
              margin: '0 0 30px',
              fontSize: '15px',
              letterSpacing: '2px',
              color: '#6b472d',
            }}
          >
            致 · 特别的朋友
          </p>

          {/* 3D 质感绯红爱心火漆印按钮 */}
          <button
            type="button"
            onClick={handleOpenSeal}
            style={{
              position: 'relative',
              width: '104px',
              height: '104px',
              borderRadius: '50%',
              border: '3px solid rgba(255, 212, 148, 0.55)',
              background:
                'radial-gradient(circle at 35% 30%, #dc3542 0%, #a51622 58%, #6d0b14 100%)',
              color: '#fde6bd',
              cursor: 'pointer',
              boxShadow:
                '0 12px 28px rgba(132, 18, 28, 0.55), inset 0 3px 10px rgba(255, 190, 180, 0.4)',
              transition: 'transform 0.25s ease, box-shadow 0.25s ease',
              display: 'inline-flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '2px',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'scale(1.08)';
              e.currentTarget.style.boxShadow =
                '0 16px 36px rgba(176, 22, 34, 0.68), 0 0 28px rgba(255, 196, 112, 0.45)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'scale(1)';
              e.currentTarget.style.boxShadow =
                '0 12px 28px rgba(132, 18, 28, 0.55), inset 0 3px 10px rgba(255, 190, 180, 0.4)';
            }}
          >
            <span style={{ fontSize: '28px', lineHeight: 1 }}>♥</span>
            <span style={{ fontSize: '11px', letterSpacing: '1.5px', fontWeight: 600 }}>拆封</span>
          </button>

          <p
            style={{
              margin: '24px 0 0',
              fontSize: '12px',
              color: '#8f6c47',
              letterSpacing: '1.2px',
            }}
          >
            轻触火漆印，拆开专属你的圣诞奇境
          </p>
        </div>
      ) : (
        /* 阶段 2：展开的圣诞信笺与许愿天灯输入框 */
        <div
          style={{
            position: 'relative',
            width: 'min(540px, 94vw)',
            padding: '38px 36px 34px',
            borderRadius: '18px',
            background:
              'linear-gradient(160deg, rgba(254, 249, 238, 0.98) 0%, rgba(246, 234, 214, 0.98) 100%)',
            border: '2px solid rgba(212, 168, 86, 0.78)',
            boxShadow:
              '0 30px 90px rgba(0, 0, 0, 0.7), 0 0 70px rgba(255, 200, 108, 0.2)',
            color: '#462c1c',
            fontFamily: '"Noto Serif SC", Georgia, serif',
            textAlign: 'center',
            maxHeight: '92vh',
            overflowY: 'auto',
            overflowX: 'hidden',
          }}
        >
          {/* 专属手绘童话插画顶图（噜噜 & 噜妹雪夜圣诞树） */}
          <div
            style={{
              width: '100%',
              height: '196px',
              borderRadius: '12px',
              overflow: 'hidden',
              marginBottom: '14px',
              border: '1.5px solid rgba(212, 168, 86, 0.65)',
              boxShadow: '0 8px 24px rgba(82, 42, 14, 0.22)',
              background: '#171d32',
            }}
          >
            <img
              src="./art/letter-hero.webp"
              alt="噜噜与噜妹的圣诞奇境"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: 'center 22%',
                display: 'block',
              }}
            />
          </div>

          <div
            style={{
              fontSize: '11px',
              letterSpacing: '3px',
              color: '#a3783d',
              marginBottom: '10px',
            }}
          >
            ✦ MERRY CHRISTMAS · TO YAOYAO ✦
          </div>

          <h2
            style={{
              margin: '0 0 14px',
              fontSize: '26px',
              lineHeight: 1.5,
              fontWeight: 700,
              color: '#8e1b24',
              letterSpacing: '2px',
            }}
          >
            圣诞快乐，愿星光与初雪常伴你左右。
          </h2>

          <p
            style={{
              margin: '0 auto 22px',
              maxWidth: '420px',
              fontSize: '14px',
              lineHeight: 1.85,
              color: '#63432c',
            }}
          >
            雪花已经落满广场，圣诞树点亮了整片夜空。噜噜、噜妹、吉伊卡哇三小只、轻松熊和角落生物都在树下等你，我们的珍藏照片也悄悄挂上了枝头。
          </p>

          {/* 许愿天灯输入区 */}
          <div
            style={{
              background: 'rgba(182, 134, 68, 0.1)',
              border: '1px solid rgba(196, 150, 82, 0.38)',
              borderRadius: '12px',
              padding: '16px 16px 14px',
              marginBottom: '22px',
              textAlign: 'left',
            }}
          >
            <label
              style={{
                display: 'block',
                fontSize: '12px',
                fontWeight: 600,
                color: '#7d4d24',
                marginBottom: '8px',
                letterSpacing: '1px',
              }}
            >
              ✦ 写下一个圣诞心愿，化作天灯升上极光夜空
            </label>
            <input
              type="text"
              value={wish}
              maxLength={32}
              onChange={(e) => setWish(e.target.value)}
              placeholder="输入你的圣诞心愿..."
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '10px 14px',
                borderRadius: '8px',
                border: '1px solid rgba(186, 138, 72, 0.55)',
                background: 'rgba(255, 253, 248, 0.92)',
                color: '#422818',
                fontSize: '14px',
                outline: 'none',
                fontFamily: 'inherit',
              }}
            />
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '6px',
                marginTop: '10px',
              }}
            >
              {QUICK_WISHES.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setWish(q)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '999px',
                    border: '1px solid rgba(176, 126, 60, 0.42)',
                    background: wish === q ? 'rgba(166, 28, 38, 0.14)' : 'rgba(255, 255, 255, 0.65)',
                    color: '#6e4526',
                    fontSize: '11px',
                    cursor: 'pointer',
                  }}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={handleEnterWonderland}
            style={{
              width: '100%',
              padding: '14px 24px',
              borderRadius: '10px',
              border: '1px solid rgba(255, 224, 152, 0.7)',
              background: 'linear-gradient(135deg, #b8212b 0%, #8e131c 100%)',
              color: '#fff4da',
              fontSize: '15px',
              fontWeight: 600,
              letterSpacing: '2.5px',
              cursor: 'pointer',
              boxShadow: '0 10px 28px rgba(142, 19, 28, 0.45)',
              transition: 'transform 0.2s ease, filter 0.2s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-1px)';
              e.currentTarget.style.filter = 'brightness(1.08)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.filter = 'brightness(1)';
            }}
          >
            ✦ 放飞心愿 · 走进圣诞奇境
          </button>
        </div>
      )}
    </div>
  );
};
