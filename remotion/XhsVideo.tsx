import React from 'react';
import {
  AbsoluteFill,
  Sequence,
  Audio,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  spring,
  staticFile,
} from 'remotion';

// 类型 + DEFAULT_VIDEO_PROPS + calcDurationInFrames 抽到 ./types 是为了让
// server-side(render-manager / tRPC router)能引用而不触发 'remotion' runtime
export type {
  Caption,
  CoverData,
  Tool,
  VideoProps,
} from './types';
export {
  DEFAULT_VIDEO_PROPS,
  calcDurationInFrames,
} from './types';

import type { VideoProps, Tool, Caption } from './types';

// ===== 主组件 =====
export const XhsVideo: React.FC<VideoProps> = ({
  brand,
  title,
  subtitle,
  bgm,
  cover,
  tools,
}) => {
  const { fps } = useVideoConfig();
  const coverFrames = Math.max(1, Math.round(cover.durationInSeconds * fps));

  let cursor = coverFrames;
  const toolSequences = tools.map((tool) => {
    const frames = Math.max(1, Math.round(tool.durationInSeconds * fps));
    const seq = { from: cursor, durationInFrames: frames, tool };
    cursor += frames;
    return seq;
  });

  return (
    <AbsoluteFill style={{ backgroundColor: '#FFF8F0' }}>
      {/* 全程 BGM(可选) */}
      {bgm && <Audio src={staticFile(bgm)} volume={0.12} />}

      {/* 封面 */}
      <Sequence from={0} durationInFrames={coverFrames}>
        {cover.audioSrc && <Audio src={staticFile(cover.audioSrc)} />}
        <Cover brand={brand} title={title} subtitle={subtitle} />
        <CaptionTrack captions={cover.captions} />
      </Sequence>

      {/* 工具页 */}
      {toolSequences.map((seq, i) => (
        <Sequence
          key={i}
          from={seq.from}
          durationInFrames={seq.durationInFrames}
        >
          {seq.tool.audioSrc && <Audio src={staticFile(seq.tool.audioSrc)} />}
          <ToolCard index={i + 1} total={tools.length} {...seq.tool} />
          <CaptionTrack captions={seq.tool.captions} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};

// ===== 封面页 =====
const Cover: React.FC<{ brand: string; title: string; subtitle: string }> = ({
  brand,
  title,
  subtitle,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const slide = spring({ frame, fps, config: { damping: 12 } });
  const opacity = interpolate(frame, [0, 15], [0, 1], {
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        justifyContent: 'center',
        alignItems: 'center',
        padding: 80,
      }}
    >
      <div
        style={{
          opacity,
          transform: `translateY(${(1 - slide) * 80}px)`,
          textAlign: 'center',
        }}
      >
        <div
          style={{
            display: 'inline-block',
            backgroundColor: '#FF2442',
            color: 'white',
            padding: '16px 40px',
            borderRadius: 60,
            fontSize: 44,
            fontWeight: 700,
            marginBottom: 60,
          }}
        >
          {brand}
        </div>
        <h1
          style={{
            fontSize: 110,
            fontWeight: 900,
            lineHeight: 1.2,
            color: '#1A1A1A',
            margin: 0,
            marginBottom: 40,
          }}
        >
          {title}
        </h1>
        <p style={{ fontSize: 52, color: '#666', margin: 0 }}>{subtitle}</p>
      </div>
    </AbsoluteFill>
  );
};

// ===== 工具卡片 =====
const ToolCard: React.FC<Tool & { index: number; total: number }> = ({
  index,
  total,
  name,
  tagline,
  scene,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cardScale = spring({ frame, fps, config: { damping: 14 } });
  const sceneOpacity = interpolate(frame, [25, 45], [0, 1], {
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        justifyContent: 'center',
        alignItems: 'center',
        padding: 80,
        paddingBottom: 400,
      }}
    >
      <div
        style={{
          transform: `scale(${cardScale})`,
          backgroundColor: 'white',
          borderRadius: 40,
          padding: 80,
          width: '85%',
          boxShadow: '0 20px 60px rgba(0,0,0,0.08)',
        }}
      >
        <div
          style={{
            fontSize: 44,
            color: '#FF2442',
            fontWeight: 700,
            marginBottom: 30,
          }}
        >
          {String(index).padStart(2, '0')} / {String(total).padStart(2, '0')}
        </div>
        <h2
          style={{
            fontSize: 120,
            fontWeight: 900,
            color: '#1A1A1A',
            margin: 0,
            marginBottom: 24,
          }}
        >
          {name}
        </h2>
        <p
          style={{
            fontSize: 60,
            color: '#FF2442',
            fontWeight: 700,
            margin: 0,
            marginBottom: 60,
          }}
        >
          {tagline}
        </p>
        <div
          style={{
            opacity: sceneOpacity,
            fontSize: 44,
            color: '#444',
            lineHeight: 1.5,
            backgroundColor: '#FFF8F0',
            padding: 40,
            borderRadius: 20,
          }}
        >
          {scene}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ===== 字幕轨道 =====
const CaptionTrack: React.FC<{ captions: Caption[] }> = ({ captions }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentSec = frame / fps;

  const active = captions.find(
    (c) => currentSec >= c.start && currentSec < c.end,
  );
  if (!active) return null;

  const localFrame = frame - Math.round(active.start * fps);
  const opacity = interpolate(localFrame, [0, 5], [0, 1], {
    extrapolateRight: 'clamp',
  });
  const translateY = interpolate(localFrame, [0, 5], [20, 0], {
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        justifyContent: 'flex-end',
        alignItems: 'center',
        paddingBottom: 240,
      }}
    >
      <div
        style={{
          opacity,
          transform: `translateY(${translateY}px)`,
          backgroundColor: 'rgba(0,0,0,0.78)',
          color: 'white',
          fontSize: 56,
          fontWeight: 700,
          padding: '20px 48px',
          borderRadius: 16,
          maxWidth: '85%',
          textAlign: 'center',
          lineHeight: 1.3,
        }}
      >
        {active.text}
      </div>
    </AbsoluteFill>
  );
};

// DEFAULT_VIDEO_PROPS 与 calcDurationInFrames 已在 ./types 定义并 re-export
