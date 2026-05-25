'use client';

import { ContentCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['ink-wash'];

export default function ContentCard({ data }: { data: ContentCardData }) {
  const brand = useBrand();
  const paragraphs = clampItems(data.paragraphs || [], 8);
  const { titleSize: paraSize, gap } = calcItemScale(paragraphs.length, 4, 34, 28, 28, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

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
    }}>
      {/* Ink brush stroke top */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: 6,
        background: 'linear-gradient(90deg, transparent 0%, rgba(44,44,44,0.4) 30%, rgba(44,44,44,0.7) 50%, rgba(44,44,44,0.4) 70%, transparent 100%)',
      }} />

      {/* Title */}
      <div style={{
        fontSize: data.fontSizes?.titleFontSize || 52, fontWeight: 800, color: c.ink,
        marginBottom: 50, lineHeight: 1.4,
        letterSpacing: 4,
      }}>
        {data.title}
      </div>

      {/* Vertical divider line */}
      <div style={{
        position: 'absolute', top: 100, left: 60, width: 1, bottom: 160,
        background: `linear-gradient(180deg, transparent, ${c.line}, transparent)`,
      }} />

      {/* Paragraphs */}
      <div style={{ display: 'flex', flexDirection: 'column', gap, flex: 1, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign) }}>
        {paragraphs.map((p, i) => (
          <div key={i} style={{
            fontSize: paraSize, color: c.ink, lineHeight: 2.0, fontWeight: 500,
            letterSpacing: 1,
          }}>
            {p}
          </div>
        ))}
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
