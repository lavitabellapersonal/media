'use client';

import { CoverCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcTitleFontSize } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['biz-report'];

export default function CoverCard({ data }: { data: CoverCardData }) {
  const brand = useBrand();
  const mainSize = calcTitleFontSize(data.titleMain || '', 78, 920, data.fontSizes?.titleFontSize);
  const accentSize = calcTitleFontSize(data.titleAccent || '', 60, 920, data.fontSizes?.titleFontSize);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 100,
      paddingLeft: 90,
      paddingRight: 90,
    }}>
      {/* Blue header bar */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0,
        height: 12, background: c.primary,
      }} />

      {/* Badge */}
      {data.badge && (
        <div style={{
          background: c.primaryLight, color: c.primary,
          fontSize: 24, fontWeight: 700,
          padding: '10px 28px', borderRadius: 6,
          marginBottom: 44, letterSpacing: 2,
          border: `1px solid ${c.primary}`,
        }}>
          {data.badge}
        </div>
      )}

      {/* Main Title */}
      <div style={{
        fontSize: mainSize, fontWeight: 800, color: c.ink,
        lineHeight: 1.35, textAlign: 'center',
        maxWidth: 920, wordBreak: 'break-all' as const,
      }}>
        {data.titleMain}
      </div>

      {/* Thin line separator */}
      <div style={{
        width: 120, height: 3, background: c.primary,
        marginTop: 36, marginBottom: 36, borderRadius: 2,
      }} />

      {/* Accent Title */}
      {data.titleAccent && (
        <div style={{
          fontSize: accentSize, fontWeight: 700, color: c.primary,
          lineHeight: 1.4, textAlign: 'center', maxWidth: 920,
        }}>
          {data.titleAccent}
        </div>
      )}

      {/* Subtitle */}
      {data.subtitle && (
        <div style={{
          fontSize: data.fontSizes?.bodyFontSize || 32, color: c.muted, marginTop: 40,
          textAlign: 'center', lineHeight: 1.6, fontWeight: 500,
        }}>
          {data.subtitle}
        </div>
      )}

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 50, left: 0, right: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        gap: 16,
      }}>
        <span style={{ fontSize: 26, fontWeight: 700, color: c.ink }}>
          {brand.name}
        </span>
        <span style={{ width: 1, height: 20, background: c.line }} />
        <span style={{ fontSize: 22, color: c.muted }}>
          {brand.slogan}
        </span>
      </div>
    </div>
  );
}
