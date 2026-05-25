'use client';

import { ContentCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['kraft-paper'];

export default function ContentCard({ data }: { data: ContentCardData }) {
  const brand = useBrand();
  const paragraphs = clampItems(data.paragraphs || [], 8);
  const { titleSize: paraSize, gap } = calcItemScale(paragraphs.length, 4, 34, 28, 28, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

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
    }}>
      {/* Title */}
      <div style={{
        fontSize: data.fontSizes?.titleFontSize || 52, fontWeight: 800, color: c.ink,
        marginBottom: 50, lineHeight: 1.3,
      }}>
        {data.title}
      </div>

      {/* Dashed separator */}
      <div style={{
        borderTop: `3px dashed ${c.primary}`, marginBottom: 30,
      }} />

      {/* Paragraphs */}
      <div style={{ display: 'flex', flexDirection: 'column', gap, flex: 1, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign) }}>
        {paragraphs.map((p, i) => (
          <div key={i} style={{
            fontSize: paraSize, color: c.ink, lineHeight: 1.75, fontWeight: 500,
            background: c.paper, borderRadius: 8, padding: '20px 24px',
          }}>
            {p}
          </div>
        ))}
      </div>

      {/* Stamp badge */}
      <div style={{
        position: 'absolute', bottom: 100, right: 80,
        width: 80, height: 80, borderRadius: '50%',
        border: `3px dashed ${c.stamp}`, color: c.stamp,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 16, fontWeight: 700, textAlign: 'center',
        transform: 'rotate(-8deg)',
      }}>
        CRAFT
      </div>

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 50, left: 80,
        fontSize: 24, color: c.muted, fontWeight: 600,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
