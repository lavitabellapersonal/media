'use client';

import { ComparisonCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { clampText, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['ins-clean'];

export default function ComparisonCard({ data }: { data: ComparisonCardData }) {
  const brand = useBrand();
  const beforeText = clampText(data.beforeText || '', 80);
  const afterText = clampText(data.afterText || '', 80);
  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      display: 'flex', flexDirection: 'column' as const,
      background: c.bg,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      paddingTop: data.fontSizes?.paddingTop ?? 80,
      paddingBottom: data.fontSizes?.paddingBottom ?? 160,
      paddingLeft: 70,
      paddingRight: 70,
      justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
    }}>
      {/* Title */}
      <div style={{
        fontSize: data.fontSizes?.titleFontSize || 44, fontWeight: 800,
        color: c.ink, marginBottom: 50,
      }}>
        {data.title || data.sceneName}
      </div>

      {/* Before */}
      <div style={{ marginTop: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}>
          <span style={{
            border: `1px solid ${c.line}`, color: c.muted, fontSize: 24, fontWeight: 600,
            padding: '8px 22px', borderRadius: 50,
            background: c.paper,
          }}>
            {data.beforeLabel || 'BEFORE'}
          </span>
          <span style={{ fontSize: 30, fontWeight: 700, color: c.muted }}>
            {data.beforeNote ?? ''}
          </span>
        </div>
        <div style={{
          background: c.paper, border: `1px solid ${c.line}`,
          borderRadius: 12,
          padding: '26px 30px', fontSize: data.fontSizes?.bodyFontSize || 30, lineHeight: 1.75,
          color: c.muted,
          whiteSpace: 'pre-line',
          opacity: 0.7,
        }}>
          {beforeText}
        </div>
      </div>

      {/* Thin divider */}
      <div style={{
        height: 1, background: c.line, margin: '36px 0 20px',
      }} />

      {/* After */}
      <div style={{ marginTop: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}>
          <span style={{
            background: c.primary, color: '#fff', fontSize: 24, fontWeight: 600,
            padding: '8px 22px', borderRadius: 50,
          }}>
            {data.afterLabel || 'AFTER'}
          </span>
          <span style={{ fontSize: 30, fontWeight: 700, color: c.ink }}>
            {data.afterNote ?? ''}
          </span>
        </div>
        <div style={{
          background: c.paper, border: `1px solid ${c.line}`,
          borderRadius: 12,
          padding: '26px 30px', fontSize: data.fontSizes?.bodyFontSize || 30, lineHeight: 1.75,
          color: c.ink,
          whiteSpace: 'pre-line',
        }}>
          {afterText}
        </div>
      </div>

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 50, right: 70,
        fontSize: 22, color: c.muted, fontWeight: 600,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
