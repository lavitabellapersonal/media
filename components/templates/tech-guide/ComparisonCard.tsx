'use client';


import { ComparisonCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { clampText, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['tech-guide'];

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
      {/* Title badge */}
      <div style={{
        display: 'inline-block', background: c.paper,
        border: `2px solid ${c.primary}`,
        color: c.primary,
        padding: '14px 36px', fontSize: data.fontSizes?.titleFontSize || 40, fontWeight: 800,
        borderRadius: 12, marginBottom: 50,
        letterSpacing: 2, fontFamily: 'monospace',
      }}>
        {data.title || data.sceneName}
      </div>

      {/* Before - diff remove style */}
      <div style={{ marginTop: 30 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}>
          <span style={{
            background: '#7F1D1D', color: '#FCA5A5', fontSize: 26, fontWeight: 900,
            padding: '8px 22px', borderRadius: 8, fontFamily: 'monospace',
          }}>
            - {data.beforeLabel || 'BEFORE'}
          </span>
        </div>
        <div style={{
          background: 'rgba(127, 29, 29, 0.15)',
          borderLeft: `4px solid #EF4444`,
          border: `1px solid rgba(239, 68, 68, 0.3)`,
          borderLeftWidth: 4,
          padding: '28px 32px', fontSize: data.fontSizes?.bodyFontSize || 30, lineHeight: 1.7,
          color: c.muted, borderRadius: '0 12px 12px 0',
          whiteSpace: 'pre-line', fontFamily: 'monospace',
        }}>
          {beforeText}
        </div>
      </div>

      {/* Diff divider */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 16,
        margin: '36px 0', color: c.muted,
      }}>
        <div style={{ flex: 1, height: 1, background: c.line }} />
        <span style={{ fontSize: 22, fontFamily: 'monospace' }}>@@  diff  @@</span>
        <div style={{ flex: 1, height: 1, background: c.line }} />
      </div>

      {/* After - diff add style */}
      <div style={{ marginTop: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}>
          <span style={{
            background: c.greenDark, color: c.green, fontSize: 26, fontWeight: 900,
            padding: '8px 22px', borderRadius: 8, fontFamily: 'monospace',
          }}>
            + {data.afterLabel || 'AFTER'}
          </span>
        </div>
        <div style={{
          background: 'rgba(22, 101, 52, 0.15)',
          borderLeft: `4px solid ${c.green}`,
          border: `1px solid rgba(74, 222, 128, 0.3)`,
          borderLeftWidth: 4,
          padding: '28px 32px', fontSize: data.fontSizes?.bodyFontSize || 30, lineHeight: 1.7,
          color: c.ink, borderRadius: '0 12px 12px 0',
          whiteSpace: 'pre-line', fontFamily: 'monospace',
        }}>
          {afterText}
        </div>
      </div>

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 50, right: 80,
        fontSize: 24, color: c.muted, fontWeight: 600, fontFamily: 'monospace',
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
