'use client';

import { ComparisonCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { clampText, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['newspaper-ed'];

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
      paddingLeft: 80,
      paddingRight: 80,
      justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
    }}>
      {/* Title with newspaper rules */}
      <div style={{ marginBottom: 40 }}>
        <div style={{ height: 3, background: c.ink, marginBottom: 6 }} />
        <div style={{ height: 1, background: c.ink, marginBottom: 20 }} />
        <div style={{
          fontSize: data.fontSizes?.titleFontSize || 46, fontWeight: 900,
          color: c.ink,
          fontFamily: '"Noto Serif SC", Georgia, "Times New Roman", serif',
        }}>
          {data.title || data.sceneName}
        </div>
        <div style={{ height: 1, background: c.ink, marginTop: 20 }} />
      </div>

      {/* Before */}
      <div style={{ marginTop: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}>
          <span style={{
            background: c.ink, color: c.paper, fontSize: 24, fontWeight: 900,
            padding: '8px 22px',
            fontFamily: '"Noto Serif SC", Georgia, serif',
            letterSpacing: 2,
          }}>
            {data.beforeLabel || 'BEFORE'}
          </span>
          <span style={{ fontSize: 30, fontWeight: 800, color: c.muted,
            fontFamily: '"Noto Serif SC", Georgia, serif',
          }}>
            {data.beforeNote ?? ''}
          </span>
        </div>
        <div style={{
          borderLeft: `4px solid ${c.lineLight}`,
          padding: '24px 30px', fontSize: data.fontSizes?.bodyFontSize || 30, lineHeight: 1.75,
          color: c.muted,
          whiteSpace: 'pre-line',
          fontStyle: 'italic',
        }}>
          {beforeText}
        </div>
      </div>

      {/* Thick divider */}
      <div style={{
        height: 3, background: c.ink, margin: '36px 0 16px',
      }} />
      <div style={{
        height: 1, background: c.ink, marginBottom: 20,
      }} />

      {/* After */}
      <div style={{ marginTop: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}>
          <span style={{
            background: c.accent, color: '#fff', fontSize: 24, fontWeight: 900,
            padding: '8px 22px',
            fontFamily: '"Noto Serif SC", Georgia, serif',
            letterSpacing: 2,
          }}>
            {data.afterLabel || 'AFTER'}
          </span>
          <span style={{ fontSize: 30, fontWeight: 800, color: c.ink,
            fontFamily: '"Noto Serif SC", Georgia, serif',
          }}>
            {data.afterNote ?? ''}
          </span>
        </div>
        <div style={{
          borderLeft: `4px solid ${c.accent}`,
          padding: '24px 30px', fontSize: data.fontSizes?.bodyFontSize || 30, lineHeight: 1.75,
          color: c.ink,
          whiteSpace: 'pre-line',
        }}>
          {afterText}
        </div>
      </div>

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 50, right: 80,
        fontSize: 22, color: c.muted, fontWeight: 700,
        fontFamily: '"Noto Serif SC", Georgia, serif',
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
