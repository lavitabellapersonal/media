'use client';

import { ComparisonCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { clampText, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['notion-style'];

export default function ComparisonCard({ data }: { data: ComparisonCardData }) {
  const brand = useBrand();
  const beforeText = clampText(data.beforeText || '', 150);
  const afterText = clampText(data.afterText || '', 150);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      display: 'flex', flexDirection: 'column' as const,
      background: c.bg,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      paddingTop: data.fontSizes?.paddingTop ?? 80,
      paddingBottom: data.fontSizes?.paddingBottom ?? 160,
      paddingLeft: 80,
      paddingRight: 80,
      justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
    }}>
      {/* Title as Notion heading */}
      <div style={{
        fontSize: data.fontSizes?.titleFontSize || 44, fontWeight: 700, color: c.ink,
        marginBottom: 40, lineHeight: 1.3,
        display: 'flex', alignItems: 'center', gap: 14,
      }}>
        <span style={{ color: c.muted, fontSize: 24 }}>▶</span>
        <span>{data.title || data.sceneName}</span>
      </div>

      {/* Before - Notion callout style */}
      <div style={{
        background: c.paper, borderRadius: 8, padding: '28px 32px',
        border: `1px solid ${c.line}`, marginBottom: 24,
      }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16,
        }}>
          <span style={{ fontSize: 28 }}>❌</span>
          <span style={{
            background: '#FFE2DD', color: c.accent,
            fontSize: 22, fontWeight: 600, padding: '4px 14px',
            borderRadius: 4,
          }}>
            {data.beforeLabel || 'BEFORE'}
          </span>
        </div>
        <div style={{
          fontSize: data.fontSizes?.bodyFontSize || 30, color: c.muted, lineHeight: 1.7,
          paddingLeft: 42, whiteSpace: 'pre-line',
          textDecoration: 'line-through', opacity: 0.7,
        }}>
          {beforeText}
        </div>
      </div>

      {/* Divider */}
      <div style={{
        height: 1, background: c.line, margin: '8px 0 24px',
      }} />

      {/* After - Notion callout style */}
      <div style={{
        background: '#F1F8F1', borderRadius: 8, padding: '28px 32px',
        border: `1px solid #DBEDDB`,
      }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16,
        }}>
          <span style={{ fontSize: 28 }}>✅</span>
          <span style={{
            background: '#DBEDDB', color: c.green,
            fontSize: 22, fontWeight: 600, padding: '4px 14px',
            borderRadius: 4,
          }}>
            {data.afterLabel || 'AFTER'}
          </span>
        </div>
        <div style={{
          fontSize: data.fontSizes?.bodyFontSize || 30, color: c.ink, lineHeight: 1.7,
          paddingLeft: 42, whiteSpace: 'pre-line',
        }}>
          {afterText}
        </div>
      </div>

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 50, right: 80,
        fontSize: 24, color: c.muted, fontWeight: 600,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
