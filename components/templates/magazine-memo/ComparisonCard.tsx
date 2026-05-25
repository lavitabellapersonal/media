'use client';


import { ComparisonCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { clampText, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['magazine-memo'];

export default function ComparisonCard({ data }: { data: ComparisonCardData }) {
  const brand = useBrand();
  const beforeText = clampText(data.beforeText || '', 150);
  const afterText = clampText(data.afterText || '', 150);
  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      display: 'flex', flexDirection: 'column' as const,
      background: c.bg,
      paddingTop: data.fontSizes?.paddingTop ?? 80,
      paddingBottom: data.fontSizes?.paddingBottom ?? 80,
      paddingLeft: 80,
      paddingRight: 80,
      fontFamily: c.serif,
      justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
    }}>
      {/* Title */}
      <div style={{
        fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 900, color: c.ink,
        letterSpacing: 3, lineHeight: 1.3,
      }}>
        {data.title}
      </div>
      {data.sceneName && (
        <div style={{
          fontSize: 26, color: c.muted, marginTop: 12,
          letterSpacing: 2, fontFamily: '"Noto Sans SC", sans-serif',
        }}>
          {data.sceneName}
        </div>
      )}

      {/* Horizontal rule */}
      <div style={{
        width: '100%', height: 1, background: c.line, marginTop: 40, marginBottom: 48,
      }} />

      {/* Before section */}
      <div style={{ marginBottom: 48 }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24,
        }}>
          <div style={{
            fontSize: 20, fontWeight: 700, color: '#fff',
            background: c.accent, padding: '8px 24px',
            letterSpacing: 4, fontFamily: '"Noto Sans SC", sans-serif',
          }}>
            {data.beforeLabel}
          </div>
        </div>
        <div style={{
          fontSize: data.fontSizes?.bodyFontSize || 30, color: c.ink, lineHeight: 1.9,
          paddingLeft: 24, borderLeft: `3px solid ${c.accent}`,
          fontFamily: '"Noto Sans SC", sans-serif',
        }}>
          {beforeText}
        </div>
      </div>

      {/* Horizontal rule between sections */}
      <div style={{
        width: '100%', height: 1, background: c.line, marginBottom: 48,
      }} />

      {/* After section */}
      <div>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24,
        }}>
          <div style={{
            fontSize: 20, fontWeight: 700, color: '#fff',
            background: c.ink, padding: '8px 24px',
            letterSpacing: 4, fontFamily: '"Noto Sans SC", sans-serif',
          }}>
            {data.afterLabel}
          </div>
        </div>
        <div style={{
          fontSize: data.fontSizes?.bodyFontSize || 30, color: c.ink, lineHeight: 1.9,
          paddingLeft: 24, borderLeft: `3px solid ${c.ink}`,
          fontFamily: '"Noto Sans SC", sans-serif',
        }}>
          {afterText}
        </div>
      </div>

      {/* Footer */}
      <div style={{
        position: 'absolute', bottom: 60, left: 80, right: 80,
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      }}>
        <div style={{
          fontSize: 22, color: c.muted, letterSpacing: 1,
          fontFamily: '"Noto Sans SC", sans-serif',
        }}>
          {brand.footer}
        </div>
      </div>
    </div>
  );
}
