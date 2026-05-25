'use client';

import { ComparisonCardData } from '@/lib/types';

import { clampText, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = {
  bg: '#FFF8E7',
  cream: '#F5E6D0',
  amber: '#8B4513',
  olive: '#6B705C',
  orange: '#CC7832',
  red: '#C0392B',
  ink: '#3E2723',
  ink2: '#5D4037',
  sepia: '#F0DCC0',
  warmBright: '#FFFAF0',
};

export default function ComparisonCard({ data }: { data: ComparisonCardData }) {
  const brand = useBrand();
  const beforeText = clampText(data.beforeText || '', 150);
  const afterText = clampText(data.afterText || '', 150);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      display: 'flex', flexDirection: 'column' as const,
      background: c.bg, borderRadius: 28,
      fontFamily: 'Georgia, "Noto Serif SC", "Source Han Serif SC", "PingFang SC", serif',
      paddingTop: data.fontSizes?.paddingTop ?? 80,
      paddingBottom: data.fontSizes?.paddingBottom ?? 110,
      paddingLeft: 90,
      paddingRight: 90,
      justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
    }}>
      {/* Title */}
      <div style={{
        fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 800,
        color: c.ink, letterSpacing: 2, marginBottom: 40,
      }}>
        {data.title}
      </div>

      {/* Before - Polaroid style with sepia tint */}
      <div style={{
        background: '#FFFFFF', padding: '24px 24px 40px 24px',
        boxShadow: '0 4px 16px rgba(62,39,35,0.12)',
        borderRadius: 8, marginBottom: 40,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 18 }}>
          <span style={{
            background: c.olive, color: '#fff', fontSize: 28, fontWeight: 800,
            padding: '6px 20px', borderRadius: 6,
          }}>
            {data.beforeLabel || 'BEFORE'}
          </span>
          {data.sceneName && (
            <span style={{ fontSize: 32, fontWeight: 700, color: c.olive }}>{data.sceneName}</span>
          )}
        </div>
        <div style={{
          background: c.sepia, borderRadius: 8,
          padding: '28px 32px', fontSize: data.fontSizes?.bodyFontSize || 32, lineHeight: 1.7,
          color: c.ink2, whiteSpace: 'pre-line' as const,
          filter: 'sepia(0.2)',
          opacity: 0.8,
        }}>
          {beforeText}
        </div>
        {/* Handwritten annotation style label */}
        <div style={{
          fontSize: 22, color: c.olive, fontStyle: 'italic', marginTop: 12,
          fontFamily: '"Courier New", Courier, monospace',
          textAlign: 'right' as const,
        }}>
          - faded -
        </div>
      </div>

      {/* After - Polaroid style with warm bright tint */}
      <div style={{
        background: '#FFFFFF', padding: '24px 24px 40px 24px',
        boxShadow: '0 4px 16px rgba(62,39,35,0.12)',
        borderRadius: 8,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 18 }}>
          <span style={{
            background: c.orange, color: '#fff', fontSize: 28, fontWeight: 800,
            padding: '6px 20px', borderRadius: 6,
          }}>
            {data.afterLabel || 'AFTER'}
          </span>
        </div>
        <div style={{
          background: c.warmBright, borderRadius: 8,
          padding: '28px 32px', fontSize: data.fontSizes?.bodyFontSize || 32, lineHeight: 1.7,
          color: c.ink, whiteSpace: 'pre-line' as const,
          borderLeft: `4px solid ${c.orange}`,
        }}>
          {afterText}
        </div>
        {/* Handwritten annotation style label */}
        <div style={{
          fontSize: 22, color: c.orange, fontStyle: 'italic', marginTop: 12,
          fontFamily: '"Courier New", Courier, monospace',
          textAlign: 'right' as const,
        }}>
          - vivid -
        </div>
      </div>

      {/* Brand */}
      <div style={{
        position: 'absolute', right: 90, bottom: 50,
        fontSize: 24, color: c.olive, letterSpacing: 1, fontWeight: 600,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
