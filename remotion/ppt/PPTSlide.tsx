// 2026-05-19 v8 · 单 slide 母版组件
// 根据 slide.layout 渲染 cover / diagram / bullets / quote / end
import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { PPTSlide as PPTSlideData } from './types';
import { DiagramRenderer } from './diagrams';

interface PPTSlideProps {
  slide: PPTSlideData;
  index: number;
  total: number;
  template: 'minimal' | 'colorful' | 'tech';
  primaryColor: string;
  accentColor: string;
  textColor: string;
  bgColor: string;
  fontFamily: string;
  accountName?: string;
}

export const PPTSlide: React.FC<PPTSlideProps> = (props) => {
  const { slide, index, total, bgColor, textColor, primaryColor, accentColor, fontFamily, accountName } = props;
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // 标题入场:spring slide-in + fade
  const titleEnter = spring({ frame, fps, config: { damping: 12 } });
  const titleOpacity = interpolate(frame, [0, 12], [0, 1], { extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill style={{ background: bgColor, fontFamily, color: textColor }}>
      {/* 顶部进度条 + 页码 */}
      <SlideHeader
        index={index}
        total={total}
        primaryColor={primaryColor}
        accentColor={accentColor}
      />

      {/* 主标题区 */}
      <div
        style={{
          position: 'absolute',
          top: 120,
          left: 80,
          right: 80,
          opacity: titleOpacity,
          transform: `translateY(${(1 - titleEnter) * 40}px)`,
        }}
      >
        <h1
          style={{
            fontSize: slide.layout === 'cover' ? 96 : 64,
            fontWeight: 900,
            lineHeight: 1.2,
            margin: 0,
            color: textColor,
          }}
        >
          {slide.title}
        </h1>
      </div>

      {/* 内容区 */}
      <div
        style={{
          position: 'absolute',
          top: 320,
          left: 80,
          right: 80,
          bottom: 200,
        }}
      >
        {slide.layout === 'cover' && (
          <CoverContent slide={slide} accentColor={accentColor} />
        )}
        {slide.layout === 'bullets' && slide.bullets && (
          <BulletsContent
            slide={slide}
            primaryColor={primaryColor}
            accentColor={accentColor}
            textColor={textColor}
          />
        )}
        {slide.layout === 'quote' && slide.bigQuote && (
          <QuoteContent quote={slide.bigQuote} accentColor={accentColor} />
        )}
        {slide.layout === 'diagram' && slide.diagram && (
          <DiagramRenderer
            diagram={slide.diagram}
            primaryColor={primaryColor}
            accentColor={accentColor}
            textColor={textColor}
            staggerDelayFrames={Math.round((slide.staggerDelayMs ?? 350) / (1000 / 30))}
          />
        )}
        {slide.layout === 'end' && (
          <EndContent slide={slide} accentColor={accentColor} textColor={textColor} />
        )}
      </div>

      {/* 底部水印 */}
      {accountName && (
        <div
          style={{
            position: 'absolute',
            bottom: 60,
            left: 0,
            right: 0,
            textAlign: 'center',
            fontSize: 28,
            color: textColor,
            opacity: 0.5,
          }}
        >
          @{accountName}
        </div>
      )}
    </AbsoluteFill>
  );
};

// 顶部 header:页码 + 进度条
const SlideHeader: React.FC<{ index: number; total: number; primaryColor: string; accentColor: string }> = ({
  index,
  total,
  primaryColor,
  accentColor,
}) => {
  const frame = useCurrentFrame();
  // 进度条:跟视频整体进度同步(此处简化:单 slide 内从 0 走到 1)
  const progress = interpolate(frame, [0, 30], [0, 1], { extrapolateRight: 'clamp' });
  return (
    <div style={{ position: 'absolute', top: 40, left: 80, right: 80 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <div style={{ fontSize: 32, fontWeight: 700, color: primaryColor }}>
          {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
        </div>
        <div style={{ fontSize: 24, color: '#9CA3AF' }}>PPT 风</div>
      </div>
      <div style={{ height: 4, background: '#E5E7EB', borderRadius: 2 }}>
        <div
          style={{
            width: `${((index + progress) / total) * 100}%`,
            height: '100%',
            background: accentColor,
            borderRadius: 2,
          }}
        />
      </div>
    </div>
  );
};

const CoverContent: React.FC<{ slide: PPTSlideData; accentColor: string }> = ({ slide, accentColor }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame: frame - 18, fps, config: { damping: 14 } });
  // 封面右侧加个装饰条
  return (
    <div style={{ display: 'flex', alignItems: 'center', height: '100%' }}>
      <div
        style={{
          width: 12,
          height: 240,
          background: accentColor,
          opacity: enter,
          transform: `scaleY(${enter})`,
          transformOrigin: 'center',
        }}
      />
    </div>
  );
};

const BulletsContent: React.FC<{
  slide: PPTSlideData;
  primaryColor: string;
  accentColor: string;
  textColor: string;
}> = ({ slide, accentColor, textColor }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const bullets = slide.bullets ?? [];
  const staggerFrames = Math.round((slide.staggerDelayMs ?? 350) / (1000 / 30));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
      {bullets.map((b, i) => {
        const delay = 15 + i * staggerFrames; // 标题先出 0.5s,再 stagger
        const enter = spring({ frame: frame - delay, fps, config: { damping: 14 } });
        const yOffset = (1 - enter) * 30;
        return (
          <div
            key={i}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 20,
              opacity: enter,
              transform: `translateY(${yOffset}px)`,
            }}
          >
            <div style={{ fontSize: 48 }}>{b.icon ?? '▸'}</div>
            <div style={{ fontSize: 56, fontWeight: 700, color: textColor, lineHeight: 1.3 }}>
              {b.text}
            </div>
          </div>
        );
      })}
    </div>
  );
};

const QuoteContent: React.FC<{ quote: string; accentColor: string }> = ({ quote, accentColor }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame: frame - 12, fps, config: { damping: 12 } });
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100%',
        opacity: enter,
      }}
    >
      <div style={{ position: 'relative', padding: '0 40px' }}>
        <span
          style={{
            position: 'absolute',
            top: -60,
            left: -20,
            fontSize: 200,
            color: accentColor,
            opacity: 0.3,
            fontFamily: 'serif',
          }}
        >
          "
        </span>
        <div style={{ fontSize: 72, fontWeight: 800, lineHeight: 1.3, textAlign: 'center', maxWidth: 800 }}>
          {quote}
        </div>
      </div>
    </div>
  );
};

const EndContent: React.FC<{ slide: PPTSlideData; accentColor: string; textColor: string }> = ({
  slide,
  accentColor,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame: frame - 15, fps, config: { damping: 14 } });
  // 简单 end:大文字 + 装饰边
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100%',
        gap: 40,
      }}
    >
      <div
        style={{
          width: 200,
          height: 8,
          background: accentColor,
          opacity: enter,
          transform: `scaleX(${enter})`,
        }}
      />
      <div
        style={{
          fontSize: 72,
          fontWeight: 900,
          opacity: enter,
          transform: `translateY(${(1 - enter) * 20}px)`,
          textAlign: 'center',
        }}
      >
        关注 + 收藏
      </div>
      <div style={{ fontSize: 36, color: '#6B7280', opacity: enter }}>
        评论你的版本 · 不迷路
      </div>
    </div>
  );
};
