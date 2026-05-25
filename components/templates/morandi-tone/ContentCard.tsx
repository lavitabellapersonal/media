'use client';

import { ContentCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['morandi-tone'];

export default function ContentCard({ data }: { data: ContentCardData }) {
  const brand = useBrand();
  const paragraphs = clampItems(data.paragraphs || [], 8);
  const { titleSize: paraSize, gap } = calcItemScale(paragraphs.length, 4, 34, 28, 28, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      display: 'flex', flexDirection: 'column' as const,
      background: c.paper,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      paddingTop: data.fontSizes?.paddingTop ?? 80,
      paddingBottom: data.fontSizes?.paddingBottom ?? 160,
      paddingLeft: 90,
      paddingRight: 90,
    }}>
      {/* Title */}
      <div style={{
        fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 700, color: c.ink,
        marginBottom: 20, lineHeight: 1.3,
        fontFamily: '"Noto Serif SC", Georgia, serif',
        letterSpacing: 3,
      }}>
        {data.title}
      </div>

      {/* Thin divider */}
      <div style={{
        width: 50, height: 1, background: c.primary, marginBottom: 40,
      }} />

      {/* Paragraphs */}
      <div style={{ display: 'flex', flexDirection: 'column', gap, flex: 1, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign) }}>
        {paragraphs.map((p, i) => (
          <div key={i} style={{
            fontSize: paraSize, color: c.ink, lineHeight: 1.85, fontWeight: 400,
            letterSpacing: 0.5,
            background: i % 2 === 0 ? 'transparent' : c.primaryLight,
            padding: i % 2 === 0 ? '0' : '18px 22px',
            borderRadius: i % 2 === 0 ? 0 : 6,
          }}>
            {p}
          </div>
        ))}
      </div>

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 50, right: 90,
        fontSize: 22, color: c.muted, fontWeight: 500,
        fontFamily: '"Noto Serif SC", Georgia, serif',
        letterSpacing: 2,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
