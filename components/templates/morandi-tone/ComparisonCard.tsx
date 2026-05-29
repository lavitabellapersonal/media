'use client';

import { ComparisonCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { clampText, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['morandi-tone'];

export default function ComparisonCard({ data }: { data: ComparisonCardData }) {
  const brand = useBrand();
  const beforeText = clampText(data.beforeText || '', 80);
  const afterText = clampText(data.afterText || '', 80);
  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      display: 'flex', flexDirection: 'column' as const,
      background: c.paper,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      paddingTop: data.fontSizes?.paddingTop ?? 80,
      paddingBottom: data.fontSizes?.paddingBottom ?? 160,
      paddingLeft: 90,
      paddingRight: 90,
      justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
    }}>
      {/* Title */}
      <div style={{
        fontSize: data.fontSizes?.titleFontSize || 44, fontWeight: 700,
        color: c.ink, marginBottom: 50,
        fontFamily: '"Noto Serif SC", Georgia, serif',
        letterSpacing: 3,
        borderBottom: `1px solid ${c.line}`,
        paddingBottom: 20,
      }}>
        {data.title || data.sceneName}
      </div>

      {/* Before - soft rose tint */}
      <div style={{ marginTop: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}>
          <span style={{
            background: c.accent, color: '#fff', fontSize: 24, fontWeight: 600,
            padding: '8px 24px', borderRadius: 4,
            fontFamily: '"Noto Serif SC", Georgia, serif',
            letterSpacing: 2,
          }}>
            {data.beforeLabel || 'BEFORE'}
          </span>
          <span style={{ fontSize: 30, fontWeight: 600, color: c.muted }}>
            {data.beforeNote ?? ''}
          </span>
        </div>
        <div style={{
          background: '#F0E0E0', borderLeft: `3px solid ${c.accent}`,
          padding: '28px 32px', fontSize: data.fontSizes?.bodyFontSize || 30, lineHeight: 1.75,
          color: c.muted, borderRadius: 4, opacity: 0.8,
          whiteSpace: 'pre-line',
        }}>
          {beforeText}
        </div>
      </div>

      {/* Thin divider */}
      <div style={{
        height: 1, background: c.line, margin: '40px 0 20px',
      }} />

      {/* After - soft sage tint */}
      <div style={{ marginTop: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}>
          <span style={{
            background: c.secondary, color: '#fff', fontSize: 24, fontWeight: 600,
            padding: '8px 24px', borderRadius: 4,
            fontFamily: '"Noto Serif SC", Georgia, serif',
            letterSpacing: 2,
          }}>
            {data.afterLabel || 'AFTER'}
          </span>
          <span style={{ fontSize: 30, fontWeight: 600, color: c.ink }}>
            {data.afterNote ?? ''}
          </span>
        </div>
        <div style={{
          background: c.secondaryLight, borderLeft: `3px solid ${c.secondary}`,
          padding: '28px 32px', fontSize: data.fontSizes?.bodyFontSize || 30, lineHeight: 1.75,
          color: c.ink, borderRadius: 4,
          whiteSpace: 'pre-line',
        }}>
          {afterText}
        </div>
      </div>

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 50, right: 90,
        fontSize: 22, color: c.muted, fontWeight: 500,
        fontFamily: '"Noto Serif SC", Georgia, serif',
        letterSpacing: 2,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
