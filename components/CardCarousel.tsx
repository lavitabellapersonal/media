'use client';

import { useState } from 'react';
import type { CardData, ThemeId } from '@/lib/types';
import CardRenderer from '@/components/templates/CardRenderer';

/**
 * 9 图左右滑 carousel（不带手势，用按钮 + 点点切换 —— 在手机屏幕里够用）
 * 图卡原尺寸 CARD_WIDTH (1080) × CARD_HEIGHT (1440)，按 displayWidth 比例缩放
 *
 * displayWidth 可选,默认 340(手机模式宽度);chat preview 传 420 让字看得清
 */
export function CardCarousel({
  cards,
  theme,
  displayWidth = CARD_DISPLAY_W_DEFAULT,
  initialIdx = 0,
}: {
  cards: CardData[];
  theme: ThemeId;
  displayWidth?: number;
  /** 2026-05-25 hotfix H2 · ZoomModal 放大时保持点击位置而非回到 0 */
  initialIdx?: number;
}) {
  const [idx, setIdx] = useState(initialIdx);
  const total = cards.length;

  if (total === 0) {
    return (
      <div style={{ padding: 24, textAlign: 'center', color: '#94a3b8', fontSize: 13 }}>
        （尚未生成图卡）
      </div>
    );
  }

  const current = cards[idx];

  // 1080×1440 原尺寸,按 displayWidth 等比缩放
  const scale = displayWidth / 1080;
  const displayHeight = Math.round((displayWidth * 1440) / 1080);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div
        style={{
          width: displayWidth,
          height: displayHeight,
          overflow: 'hidden',
          borderRadius: 12,
          margin: '12px auto',
          position: 'relative',
          background: '#f8fafc',
        }}
      >
        <div style={{
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
          width: 1080,
          height: 1440,
        }}>
          <CardRenderer card={current} theme={theme} />
        </div>
      </div>

      {/* 左右切换 + 计数 · 2026-05-25 hotfix H2 · 所有 button stopPropagation
          防止冒泡到外层 onClick (ChatPreview 的 setZoomedCardIdx 放大) */}
      <div style={navRow}>
        <button
          style={navBtn}
          disabled={idx === 0}
          onClick={(e) => {
            e.stopPropagation();
            setIdx(i => Math.max(0, i - 1));
          }}
        >
          ←
        </button>
        <div style={{ display: 'flex', gap: 6 }}>
          {cards.map((_, i) => (
            <button
              key={i}
              onClick={(e) => {
                e.stopPropagation();
                setIdx(i);
              }}
              style={{
                width: i === idx ? 18 : 6,
                height: 6,
                borderRadius: 3,
                background: i === idx ? '#0f172a' : '#cbd5e1',
                border: 'none',
                cursor: 'pointer',
                transition: 'width 120ms',
              }}
              aria-label={`第 ${i + 1} 张`}
            />
          ))}
        </div>
        <button
          style={navBtn}
          disabled={idx === total - 1}
          onClick={(e) => {
            e.stopPropagation();
            setIdx(i => Math.min(total - 1, i + 1));
          }}
        >
          →
        </button>
      </div>

      <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>
        {idx + 1} / {total} · {current.type}
      </div>
    </div>
  );
}

// CARD_WIDTH=1080, CARD_HEIGHT=1440。小红书图文比例 3:4。
// 手机屏幕（375 内边缘）展示时，缩放到 340×453（保持比例）
const CARD_DISPLAY_W_DEFAULT = 340;

const navRow: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 14,
  padding: '6px 0',
};

const navBtn: React.CSSProperties = {
  width: 32,
  height: 32,
  borderRadius: '50%',
  border: '1px solid #e2e8f0',
  background: '#fff',
  cursor: 'pointer',
  fontSize: 14,
  color: '#475569',
  fontFamily: 'inherit',
};
