// 小红书短视频封面 (still) · 专门做静态封面图,不参与视频动画。
// 比视频内嵌 cover 更大字号、更突出钩子词,适合发布到小红书作为单独上传的封面。
//
// Composition id 叫 'XhsCover',1080×1920 9:16 与视频对齐,但视觉密度更高。
//
// 渲染入口: @remotion/renderer renderStill({ composition: 'XhsCover', inputProps })

import React from 'react';
import { AbsoluteFill } from 'remotion';

export interface CoverStillProps {
  brand: string;
  /** 主钩子词,3-8 字,会被超大字号呈现 */
  hookBig: string;
  /** 主标题完整一行,9-15 字 */
  title: string;
  /** 副标题/驱动行动,7-15 字 */
  cta: string;
  /** 可选:醒目数字(如"3" "5"),会在标题旁/上方放大显示 */
  bigNumber?: string;
  /** 调色:'warm'(米色+黑红,稳)/'dark'(深底+亮红,反差强)/'gradient'(粉橙渐变,情绪) */
  palette?: 'warm' | 'dark' | 'gradient';
}

const PALETTES = {
  warm: {
    bg: '#FFF8F0',
    fg: '#1A1A1A',
    accent: '#FF2442',
    cardBg: '#FFFFFF',
    cardShadow: '0 20px 60px rgba(0,0,0,0.10)',
    ctaBg: '#1A1A1A',
    ctaFg: '#FFFFFF',
  },
  dark: {
    bg: '#0E0E14',
    fg: '#FFFFFF',
    accent: '#FF3358',
    cardBg: '#1A1A22',
    cardShadow: '0 20px 80px rgba(255,51,88,0.20)',
    ctaBg: '#FF3358',
    ctaFg: '#FFFFFF',
  },
  gradient: {
    bg: 'linear-gradient(135deg, #FFE0E9 0%, #FFD8B8 50%, #FFE9CF 100%)',
    fg: '#1A1A1A',
    accent: '#FF2442',
    cardBg: '#FFFFFF',
    cardShadow: '0 20px 60px rgba(255,36,66,0.15)',
    ctaBg: '#FF2442',
    ctaFg: '#FFFFFF',
  },
} as const;

export const XhsCoverStill: React.FC<CoverStillProps> = ({
  brand,
  hookBig,
  title,
  cta,
  bigNumber,
  palette = 'warm',
}) => {
  const p = PALETTES[palette];
  return (
    <AbsoluteFill
      style={{
        background: p.bg,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 80,
        fontFamily: 'PingFang SC, Microsoft YaHei, sans-serif',
      }}
    >
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          alignItems: 'stretch',
        }}
      >
        {/* 顶部 brand 徽章 */}
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <div
            style={{
              display: 'inline-block',
              backgroundColor: p.accent,
              color: '#fff',
              padding: '14px 36px',
              borderRadius: 60,
              fontSize: 40,
              fontWeight: 700,
              letterSpacing: 1,
            }}
          >
            ✨ {brand}
          </div>
        </div>

        {/* 中部主体卡片 */}
        <div
          style={{
            background: p.cardBg,
            borderRadius: 40,
            padding: '80px 60px',
            boxShadow: p.cardShadow,
            textAlign: 'center',
          }}
        >
          {/* 大数字(可选) */}
          {bigNumber && (
            <div
              style={{
                fontSize: 280,
                fontWeight: 900,
                color: p.accent,
                lineHeight: 1,
                marginBottom: 20,
                textShadow: `0 0 40px ${p.accent}33`,
              }}
            >
              {bigNumber}
            </div>
          )}

          {/* 主钩子(超大) */}
          <div
            style={{
              fontSize: 130,
              fontWeight: 900,
              color: p.fg,
              lineHeight: 1.1,
              marginBottom: 30,
              letterSpacing: 2,
            }}
          >
            {hookBig}
          </div>

          {/* 主标题完整一行 */}
          <div
            style={{
              fontSize: 70,
              fontWeight: 800,
              color: p.fg,
              lineHeight: 1.3,
              backgroundImage: `linear-gradient(180deg, transparent 70%, ${p.accent}55 70%)`,
              display: 'inline-block',
              padding: '0 8px',
            }}
          >
            {title}
          </div>
        </div>

        {/* 底部 CTA */}
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <div
            style={{
              backgroundColor: p.ctaBg,
              color: p.ctaFg,
              padding: '28px 56px',
              borderRadius: 80,
              fontSize: 56,
              fontWeight: 700,
              boxShadow: '0 14px 40px rgba(0,0,0,0.15)',
            }}
          >
            👉 {cta}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const COVER_DEFAULT: CoverStillProps = {
  brand: '奇哥讲AI',
  hookBig: '简历没人回？',
  title: '90%是这3个坑',
  cta: '投前 30 秒看这条',
  bigNumber: '3',
  palette: 'warm',
};
