'use client';


import { ContentCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['study-cover'];

export default function ContentCard({ data }: { data: ContentCardData }) {
  const brand = useBrand();
  const paragraphs = clampItems(data.paragraphs || [], 8);
  const { titleSize: paraSize, gap } = calcItemScale(paragraphs.length, 4, 30, 28, 32, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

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
      {/* Title with orange left border */}
      <div style={{
        borderLeft: `6px solid ${c.orange}`,
        paddingLeft: 24,
        marginBottom: 50,
      }}>
        <div style={{
          fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 800, color: c.ink, lineHeight: 1.3,
        }}>
          {data.title}
        </div>
      </div>

      {/* Paragraphs */}
      <div style={{
        display: 'flex', flexDirection: 'column', gap, flex: 1,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
      }}>
        {paragraphs.map((p, i) => (
          <div key={i} style={{
            fontSize: paraSize, color: c.ink, lineHeight: 1.8,
            background: c.white, borderRadius: 16, padding: '28px 32px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
          }}>
            {p}
          </div>
        ))}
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
