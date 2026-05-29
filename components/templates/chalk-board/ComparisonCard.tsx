'use client';

import { ComparisonCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { clampText, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['chalk-board'];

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
      paddingLeft: 80,
      paddingRight: 80,
      justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
      border: `10px solid ${c.frame}`,
    }}>
      {/* Chalk dust texture */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
        backgroundImage: 'radial-gradient(circle, rgba(240,237,228,0.06) 1px, transparent 1px)',
        backgroundSize: '20px 20px',
        pointerEvents: 'none',
      }} />

      {/* Title */}
      <div style={{
        display: 'inline-block', border: `2px dashed ${c.primary}`, color: c.primary,
        padding: '16px 36px', fontSize: data.fontSizes?.titleFontSize || 42, fontWeight: 800,
        borderRadius: '14px 14px 14px 0', marginBottom: 50,
        letterSpacing: 2,
      }}>
        {data.title || data.sceneName}
      </div>

      {/* Before */}
      <div style={{ marginTop: 30 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}>
          <span style={{
            border: `2px solid ${c.secondary}`, color: c.secondary, fontSize: 28, fontWeight: 900,
            padding: '6px 20px', borderRadius: 8,
          }}>
            {data.beforeLabel || 'BEFORE'}
          </span>
          <span style={{ fontSize: 34, fontWeight: 800, color: c.ink }}>
            {data.beforeNote ?? ''}
          </span>
        </div>
        <div style={{
          background: 'rgba(0,0,0,0.15)', borderLeft: `6px solid ${c.secondary}`,
          padding: '26px 32px', fontSize: data.fontSizes?.bodyFontSize || 30, lineHeight: 1.7,
          color: c.muted, borderRadius: 8, whiteSpace: 'pre-line',
        }}>
          {beforeText}
        </div>
      </div>

      {/* Divider */}
      <div style={{
        height: 0, borderTop: '2px dashed rgba(240,237,228,0.3)', margin: '40px 0 20px',
      }} />

      {/* After */}
      <div style={{ marginTop: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}>
          <span style={{
            border: `2px solid ${c.primary}`, color: c.primary, fontSize: 28, fontWeight: 900,
            padding: '6px 20px', borderRadius: 8,
          }}>
            {data.afterLabel || 'AFTER'}
          </span>
          <span style={{ fontSize: 34, fontWeight: 800, color: c.ink }}>
            {data.afterNote ?? ''}
          </span>
        </div>
        <div style={{
          background: 'rgba(0,0,0,0.15)', borderLeft: `6px solid ${c.primary}`,
          padding: '26px 32px', fontSize: data.fontSizes?.bodyFontSize || 30, lineHeight: 1.7,
          color: c.ink, borderRadius: 8, whiteSpace: 'pre-line',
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
