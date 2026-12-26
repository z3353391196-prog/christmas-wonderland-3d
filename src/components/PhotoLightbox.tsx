import { useEffect, useState } from 'react';
import { USER_PHOTOS } from '../scene/photoConfig';

interface PhotoLightboxProps {
  activeIndex: number | null;
  onClose: () => void;
  onChangeIndex: (idx: number) => void;
}

export const PhotoLightbox = ({ activeIndex, onClose, onChangeIndex }: PhotoLightboxProps) => {
  const [autoPlay, setAutoPlay] = useState(false);

  useEffect(() => {
    if (activeIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onChangeIndex((activeIndex + 1) % USER_PHOTOS.length);
      if (e.key === 'ArrowLeft') onChangeIndex((activeIndex - 1 + USER_PHOTOS.length) % USER_PHOTOS.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIndex, onClose, onChangeIndex]);

  useEffect(() => {
    if (activeIndex === null || !autoPlay) return;
    const timer = window.setInterval(() => {
      onChangeIndex((activeIndex + 1) % USER_PHOTOS.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [activeIndex, autoPlay, onChangeIndex]);

  if (activeIndex === null) return null;
  const current = USER_PHOTOS[activeIndex];
  if (!current) return null;

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 90,
        background: 'rgba(6, 10, 22, 0.88)',
        backdropFilter: 'blur(12px)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          position: 'relative',
          maxWidth: 'min(880px, 92vw)',
          maxHeight: '86vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          background: 'rgba(16, 22, 40, 0.92)',
          border: '1px solid rgba(245, 200, 118, 0.45)',
          borderRadius: '16px',
          padding: '20px 22px 16px',
          boxShadow: '0 28px 90px rgba(0,0,0,0.75)',
        }}
      >
        <div
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '12px',
            color: '#f7dca4',
            fontFamily: '"Noto Serif SC", Georgia, serif',
          }}
        >
          <div>
            <span style={{ fontSize: '16px', fontWeight: 600 }}>{current.title}</span>
            <span style={{ fontSize: '12px', color: 'rgba(235, 214, 178, 0.72)', marginLeft: '12px' }}>
              {current.subtitle} · {activeIndex + 1} / {USER_PHOTOS.length}
            </span>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              onClick={() => setAutoPlay((v) => !v)}
              style={{
                padding: '6px 12px',
                borderRadius: '6px',
                border: '1px solid rgba(245, 200, 118, 0.45)',
                background: autoPlay ? 'rgba(245, 200, 118, 0.9)' : 'rgba(255,255,255,0.06)',
                color: autoPlay ? '#16141e' : '#f7dca4',
                fontSize: '12px',
                cursor: 'pointer',
              }}
            >
              {autoPlay ? '⏸ 暂停放映' : '▶ 自动放映'}
            </button>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '6px 12px',
                borderRadius: '6px',
                border: '1px solid rgba(245, 200, 118, 0.45)',
                background: 'rgba(255,255,255,0.06)',
                color: '#f7dca4',
                fontSize: '12px',
                cursor: 'pointer',
              }}
            >
              ✕ 关闭
            </button>
          </div>
        </div>

        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <button
            type="button"
            onClick={() => onChangeIndex((activeIndex - 1 + USER_PHOTOS.length) % USER_PHOTOS.length)}
            style={{
              position: 'absolute',
              left: '-10px',
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              border: '1px solid rgba(245, 200, 118, 0.5)',
              background: 'rgba(10, 16, 30, 0.78)',
              color: '#f7dca4',
              fontSize: '18px',
              cursor: 'pointer',
            }}
          >
            ‹
          </button>

          <img
            src={current.url}
            alt={current.title}
            style={{
              maxWidth: 'min(760px, 80vw)',
              maxHeight: '58vh',
              objectFit: 'contain',
              borderRadius: '10px',
              border: '2px solid rgba(245, 205, 134, 0.42)',
            }}
          />

          <button
            type="button"
            onClick={() => onChangeIndex((activeIndex + 1) % USER_PHOTOS.length)}
            style={{
              position: 'absolute',
              right: '-10px',
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              border: '1px solid rgba(245, 200, 118, 0.5)',
              background: 'rgba(10, 16, 30, 0.78)',
              color: '#f7dca4',
              fontSize: '18px',
              cursor: 'pointer',
            }}
          >
            ›
          </button>
        </div>

        {/* 底部全部 30 张缩略图滚轮栏 */}
        <div
          style={{
            display: 'flex',
            gap: '6px',
            marginTop: '14px',
            maxWidth: 'min(780px, 84vw)',
            overflowX: 'auto',
            paddingBottom: '4px',
          }}
        >
          {USER_PHOTOS.map((p, idx) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onChangeIndex(idx)}
              style={{
                flex: '0 0 auto',
                width: '46px',
                height: '46px',
                padding: 0,
                borderRadius: '6px',
                overflow: 'hidden',
                border: idx === activeIndex ? '2px solid #f7ca6c' : '1px solid rgba(255,255,255,0.2)',
                opacity: idx === activeIndex ? 1 : 0.62,
                cursor: 'pointer',
                background: '#0d1324',
              }}
            >
              <img
                src={p.thumbUrl}
                alt={p.title}
                loading="lazy"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

interface WishModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (wish: string) => void;
}

export const WishModal = ({ open, onClose, onSubmit }: WishModalProps) => {
  const [text, setText] = useState('');
  if (!open) return null;

  const handleSend = () => {
    const v = text.trim();
    if (!v) return;
    onSubmit(v);
    setText('');
    onClose();
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 85,
        background: 'rgba(6, 10, 22, 0.72)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(420px, 90vw)',
          padding: '26px 24px 22px',
          borderRadius: '14px',
          background: 'rgba(16, 22, 42, 0.94)',
          border: '1px solid rgba(245, 200, 118, 0.55)',
          color: '#f8e2b2',
          fontFamily: '"Noto Serif SC", Georgia, serif',
          boxShadow: '0 24px 70px rgba(0,0,0,0.65)',
        }}
      >
        <h3 style={{ margin: '0 0 8px', fontSize: '18px', letterSpacing: '1.5px' }}>
          🏮 放飞一盏圣诞心愿天灯
        </h3>
        <p style={{ margin: '0 0 14px', fontSize: '12px', color: 'rgba(230, 218, 195, 0.75)' }}>
          写下你的圣诞祝福或心愿，天灯会立刻从广场缓缓升上极光夜空。
        </p>
        <input
          type="text"
          value={text}
          maxLength={28}
          autoFocus
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSend();
          }}
          placeholder="例如：永远开心幸福，万事顺意"
          style={{
            width: '100%',
            boxSizing: 'border-box',
            padding: '10px 12px',
            borderRadius: '8px',
            border: '1px solid rgba(245, 200, 118, 0.45)',
            background: 'rgba(8, 12, 24, 0.85)',
            color: '#fff4da',
            fontSize: '14px',
            outline: 'none',
            marginBottom: '14px',
          }}
        />
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '8px 16px',
              borderRadius: '8px',
              border: '1px solid rgba(245, 200, 118, 0.35)',
              background: 'transparent',
              color: '#e6cfa0',
              cursor: 'pointer',
            }}
          >
            取消
          </button>
          <button
            type="button"
            onClick={handleSend}
            style={{
              padding: '8px 18px',
              borderRadius: '8px',
              border: '1px solid rgba(255, 218, 138, 0.7)',
              background: 'linear-gradient(135deg, #c92630 0%, #991822 100%)',
              color: '#fff6e0',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            ✦ 放飞天灯
          </button>
        </div>
      </div>
    </div>
  );
};
