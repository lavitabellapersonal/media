'use client';

import { ComparisonCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { clampText, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['ink-wash'];

export default function ComparisonCard({ data }: { data: ComparisonCardData }) {
  const brand = useBrand();
  const beforeText = clampText(data.beforeText || '', 80);
  const afterText = clampText(data.afterText || '', 80);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      display: 'flex', flexDirection: 'column' as const,
      background: c.paper,
      fontFamily: '"Noto Serif SC", "Source Han Serif SC", Georgia, serif',
      paddingTop: data.fontSizes?.paddingTop ?? 80,
      paddingBottom: data.fontSizes?.paddingBottom ?? 160,
      paddingLeft: 80,
      paddingRight: 80,
      justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
    }}>
      {/* Ink brush stroke top */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: 6,
        background: 'linear-gradient(90deg, transparent 0%, rgba(44,44,44,0.4) 30%, rgba(44,44,44,0.7) 50%, rgba(44,44,44,0.4) 70%, transparent 100%)',
      }} />

      {/* Title */}
      <div style={{
        display: 'inline-block', color: c.ink,
        padding: '16px 0', fontSize: data.fontSizes?.titleFontSize || 42, fontWeight: 800,
        marginBottom: 50, letterSpacing: 4,
        borderBottom: `2px solid ${c.ink}`,
      }}>
        {data.title || data.sceneName}
      </div>

      {/* Before - lighter ink wash panel */}
      <div style={{ marginTop: 30 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}>
          <span style={{
            background: c.light, color: c.muted, fontSize: 28, fontWeight: 900,
            padding: '6px 20px', border: `1px solid ${c.line}`,
          }}>
            {data.beforeLabel || 'BEFORE'}
          </span>
          <span style={{ fontSize: 34, fontWeight: 800, color: c.ink }}>
            {data.beforeNote ?? ''}
          </span>
        </div>
        <div style={{
          background: c.light, borderLeft: `4px solid ${c.line}`,
          padding: '26px 32px', fontSize: data.fontSizes?.bodyFontSize || 30, lineHeight: 2.0,
          color: c.muted, whiteSpace: 'pre-line',
        }}>
          {beforeText}
        </div>
      </div>

      {/* Vertical thin line divider */}
      <div style={{
        width: 1, height: 60, background: c.ink, margin: '30px auto',
        opacity: 0.3,
      }} />

      {/* After - darker ink wash panel */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}>
          <span style={{
            background: c.accent, color: '#fff', fontSize: 28, fontWeight: 900,
            padding: '6px 20px',
          }}>
            {data.afterLabel || 'AFTER'}
          </span>
          <span style={{ fontSize: 34, fontWeight: 800, color: c.ink }}>
            {data.afterNote ?? ''}
          </span>
        </div>
        <div style={{
          background: 'linear-gradient(135deg, rgba(44,44,44,0.06), rgba(44,44,44,0.02))',
          borderLeft: `4px solid ${c.ink}`,
          padding: '26px 32px', fontSize: data.fontSizes?.bodyFontSize || 30, lineHeight: 2.0,
          color: c.ink, whiteSpace: 'pre-line',
        }}>
          {afterText}
        </div>
      </div>

      {/* Red seal stamp */}
      <div style={{
        position: 'absolute', bottom: 100, right: 80,
        width: 64, height: 64, background: c.accent,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        transform: 'rotate(-5deg)',
      }}>
        <span style={{ color: '#fff', fontSize: 22, fontWeight: 900 }}>印</span>
      </div>

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 50, left: 80,
        fontSize: 24, color: c.muted, fontWeight: 600, letterSpacing: 2,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
