'use client';

import { ContentCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['pop-bold'];

export default function ContentCard({ data }: { data: ContentCardData }) {
  const brand = useBrand();
  const paragraphs = clampItems(data.paragraphs || [], 8);
  const { titleSize: paraSize, gap } = calcItemScale(paragraphs.length, 4, 40, 28, 32, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      display: 'flex', flexDirection: 'column' as const,
      background: c.bg,
      fontFamily: '"PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif',
      paddingTop: data.fontSizes?.paddingTop ?? 80,
      paddingBottom: data.fontSizes?.paddingBottom ?? 110,
      paddingLeft: 90, paddingRight: 90,
    }}>
      {/* Halftone dot pattern */}
      <div style={{
        position: 'absolute', inset: 0,
        background: 'radial-gradient(circle, rgba(0,0,0,0.08) 1px, transparent 1px)',
        backgroundSize: '12px 12px',
      }} />

      {/* Title */}
      <div style={{
        display: 'inline-block', background: c.primary, color: c.paper,
        border: `4px solid ${c.ink}`, boxShadow: '6px 6px 0 #000000',
        padding: '22px 46px 22px 40px',
        fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 900,
        letterSpacing: 2, marginBottom: 40, zIndex: 1,
      }}>
        {data.title}
      </div>

      {/* Content in bordered container */}
      <div style={{
        background: c.paper, border: `4px solid ${c.ink}`,
        boxShadow: '6px 6px 0 #000000',
        padding: '40px 44px', flex: 1,
        display: 'flex', flexDirection: 'column' as const, gap,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
        fontSize: paraSize, lineHeight: 1.75, color: c.ink, fontWeight: 600,
        zIndex: 1,
      }}>
        {paragraphs.map((p, i) => (
          <p key={i} style={{
            marginBottom: gap,
            paddingLeft: 20,
            borderLeft: `6px solid ${i % 2 === 0 ? c.primary : c.secondary}`,
          }}>{p}</p>
        ))}
      </div>

      {/* Brand */}
      <div style={{
        position: 'absolute', right: 90, bottom: 55,
        fontSize: 26, color: c.ink, letterSpacing: 1, fontWeight: 900,
        zIndex: 1,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
