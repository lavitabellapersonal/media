'use client';

import { ContentCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['ins-clean'];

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
      paddingLeft: 70,
      paddingRight: 70,
    }}>
      {/* Title */}
      <div style={{
        fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 800, color: c.ink,
        marginBottom: 40, lineHeight: 1.3,
        paddingLeft: 10,
      }}>
        {data.title}
      </div>

      {/* Content container */}
      <div style={{
        background: c.paper, borderRadius: 12,
        border: `1px solid ${c.line}`,
        padding: '36px 36px',
        flex: 1,
        display: 'flex', flexDirection: 'column',
      }}>
        {/* Paragraphs */}
        <div style={{ display: 'flex', flexDirection: 'column', gap, flex: 1, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign) }}>
          {paragraphs.map((p, i) => (
            <div key={i} style={{
              fontSize: paraSize, color: c.ink, lineHeight: 1.8, fontWeight: 400,
            }}>
              {p}
            </div>
          ))}
        </div>
      </div>

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 50, right: 70,
        fontSize: 22, color: c.muted, fontWeight: 600,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
