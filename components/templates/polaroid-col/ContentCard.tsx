'use client';

import { ContentCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['polaroid-col'];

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
      {/* Washi tape */}
      <div style={{
        position: 'absolute', top: 25, left: -15,
        width: 190, height: 38, background: c.tape,
        transform: 'rotate(-10deg)', borderRadius: 2, zIndex: 2,
      }} />

      {/* Title as polaroid */}
      <div style={{
        background: c.paper,
        padding: '10px 10px 46px 10px',
        boxShadow: `0 4px 16px ${c.shadow}`,
        transform: 'rotate(-1deg)',
        marginBottom: 30, zIndex: 1,
      }}>
        <div style={{
          background: c.accent, color: c.paper,
          padding: '22px 40px',
          fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 800,
          letterSpacing: 2, textAlign: 'center',
        }}>
          {data.title}
        </div>
      </div>

      {/* Content in polaroid frame */}
      <div style={{
        background: c.paper,
        padding: '16px 16px 50px 16px',
        boxShadow: `0 4px 16px ${c.shadow}`,
        transform: 'rotate(0.5deg)',
        flex: 1, display: 'flex', flexDirection: 'column' as const,
        zIndex: 1,
      }}>
        <div style={{
          background: c.bg, padding: '30px 36px', flex: 1,
          display: 'flex', flexDirection: 'column' as const, gap,
          justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
          fontSize: paraSize, lineHeight: 1.75, color: c.ink, fontWeight: 500,
        }}>
          {paragraphs.map((p, i) => (
            <p key={i} style={{ marginBottom: gap }}>{p}</p>
          ))}
        </div>
        {/* Handwritten caption */}
        <div style={{
          textAlign: 'center', marginTop: 8,
          fontFamily: 'Georgia, "Noto Serif SC", serif',
          fontSize: 22, color: c.caption, fontStyle: 'italic',
        }}>
          {brand.slogan}
        </div>
      </div>

      {/* Brand */}
      <div style={{
        position: 'absolute', right: 90, bottom: 55,
        fontSize: 26, color: c.muted, letterSpacing: 1, fontWeight: 600,
        zIndex: 1,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
