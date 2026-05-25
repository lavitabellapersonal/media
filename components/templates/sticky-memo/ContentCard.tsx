'use client';

import { ContentCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['sticky-memo'];

const noteColors = [c.yellow, c.green, c.blue, c.pink, c.orange];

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
      {/* Cork texture */}
      <div style={{
        position: 'absolute', inset: 0,
        background: 'radial-gradient(circle, rgba(0,0,0,0.06) 1px, transparent 1px)',
        backgroundSize: '20px 20px',
      }} />

      {/* Title on sticky */}
      <div style={{
        position: 'relative', display: 'inline-block',
        background: c.yellow, padding: '22px 46px 22px 40px',
        fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 800,
        letterSpacing: 2, color: c.ink,
        transform: 'rotate(-1deg)',
        boxShadow: '4px 4px 8px rgba(0,0,0,0.15)',
        marginBottom: 40, zIndex: 1,
      }}>
        <div style={{
          width: 12, height: 12, borderRadius: '50%', background: c.pin,
          position: 'absolute', top: -6, left: '50%', marginLeft: -6,
        }} />
        {data.title}
      </div>

      {/* Paragraphs as sticky notes */}
      <div style={{
        fontSize: paraSize, lineHeight: 1.75, color: c.ink, fontWeight: 500,
        flex: 1, display: 'flex', flexDirection: 'column' as const, gap,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
        zIndex: 1,
      }}>
        {paragraphs.map((p, i) => {
          const noteColor = noteColors[i % noteColors.length];
          const rotation = (i % 2 === 0 ? -0.8 : 1.2);
          return (
            <div key={i} style={{
              position: 'relative',
              background: noteColor,
              padding: '24px 32px',
              transform: `rotate(${rotation}deg)`,
              boxShadow: '4px 4px 8px rgba(0,0,0,0.15)',
            }}>
              <div style={{
                width: 12, height: 12, borderRadius: '50%', background: c.pin,
                position: 'absolute', top: -6, left: 30,
              }} />
              {p}
            </div>
          );
        })}
      </div>

      {/* Brand */}
      <div style={{
        position: 'absolute', right: 90, bottom: 55,
        fontSize: 26, color: 'rgba(255,255,255,0.7)', letterSpacing: 1, fontWeight: 600,
        zIndex: 1,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
