'use client';

import { ContentCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['textbook'];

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
      {/* Title with blue underline */}
      <div style={{
        fontSize: data.fontSizes?.titleFontSize || 50, fontWeight: 800, color: c.ink,
        marginBottom: 50, lineHeight: 1.3,
        borderBottom: `3px solid ${c.primary}`,
        paddingBottom: 18,
      }}>
        {data.title}
      </div>

      {/* Paragraphs with textbook styling */}
      <div style={{ display: 'flex', flexDirection: 'column', gap, flex: 1, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign) }}>
        {paragraphs.map((p, i) => (
          <div key={i} style={{
            fontSize: paraSize, color: c.ink, lineHeight: 1.9, fontWeight: 400,
            ...(i === 0 ? {
              background: c.sidebar, padding: '22px 26px', borderRadius: 6,
              borderLeft: `4px solid ${c.primary}`,
            } : {}),
          }}>
            {p}
          </div>
        ))}
      </div>

      {/* Margin note */}
      <div style={{
        position: 'absolute', right: 30, top: 300,
        width: 40, fontSize: 18, color: c.primary,
        writingMode: 'vertical-rl' as const,
        letterSpacing: 4, fontWeight: 500,
        opacity: 0.4,
      }}>
        KEY POINTS
      </div>

      {/* Page number */}
      <div style={{
        position: 'absolute', bottom: 50, left: 80,
        fontSize: 20, color: c.muted, fontFamily: 'Georgia, serif',
      }}>
        {brand.handle}
      </div>
      <div style={{
        position: 'absolute', bottom: 50, right: 80,
        fontSize: 20, color: c.muted, fontFamily: 'Georgia, serif',
      }}>
        3
      </div>
    </div>
  );
}
