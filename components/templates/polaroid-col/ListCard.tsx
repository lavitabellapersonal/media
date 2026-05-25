'use client';

import { ListCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['polaroid-col'];

export default function ListCard({ data }: { data: ListCardData }) {
  const brand = useBrand();
  const items = clampItems(data.items || [], 10);
  const { titleSize, descSize, gap } = calcItemScale(items.length, 5, undefined, undefined, undefined, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg,
      fontFamily: '"PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif',
      paddingTop: data.fontSizes?.paddingTop ?? 80,
      paddingBottom: data.fontSizes?.paddingBottom ?? 110,
      paddingLeft: 90, paddingRight: 90,
      display: 'flex', flexDirection: 'column' as const,
    }}>
      {/* Washi tape decoration */}
      <div style={{
        position: 'absolute', top: 20, left: -10,
        width: 180, height: 36, background: c.tape,
        transform: 'rotate(-12deg)', borderRadius: 2, zIndex: 2,
      }} />
      <div style={{
        position: 'absolute', top: 50, right: -10,
        width: 140, height: 32, background: 'rgba(173,216,230,0.5)',
        transform: 'rotate(8deg)', borderRadius: 2, zIndex: 2,
      }} />

      {/* Title as polaroid caption style */}
      <div style={{
        background: c.paper,
        padding: '10px 10px 50px 10px',
        boxShadow: `0 4px 16px ${c.shadow}`,
        transform: 'rotate(-1deg)',
        marginBottom: 30, zIndex: 1,
      }}>
        <div style={{
          background: c.primary, color: c.paper,
          padding: '22px 40px',
          fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 800,
          letterSpacing: 2, textAlign: 'center',
        }}>
          {data.title}
        </div>
        <div style={{
          textAlign: 'center', marginTop: 12,
          fontFamily: 'Georgia, "Noto Serif SC", serif',
          fontSize: 24, color: c.caption, fontStyle: 'italic',
        }}>
          {brand.slogan}
        </div>
      </div>

      {/* Items as mini polaroid cards */}
      <div style={{
        flex: 1, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
        display: 'flex', flexDirection: 'column' as const, zIndex: 1,
      }}>
        {items.map((item, i) => {
          const rotation = (i % 2 === 0 ? -1 : 1.5);
          return (
            <div key={i} style={{
              background: c.paper,
              padding: '14px 14px 36px 14px',
              boxShadow: `0 3px 10px ${c.shadow}`,
              transform: `rotate(${rotation}deg)`,
              marginBottom: gap,
              display: 'flex', alignItems: 'flex-start',
            }}>
              {/* Number in colored circle */}
              <div style={{
                width: 44, height: 44, borderRadius: '50%',
                background: c.primary, color: c.paper,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 26, fontWeight: 900, marginRight: 16, flexShrink: 0,
                fontFamily: 'Arial, sans-serif',
              }}>
                {i + 1}
              </div>
              <div style={{ flex: 1, fontSize: titleSize, lineHeight: 1.6 }}>
                <span style={{ fontWeight: 800, color: c.ink }}>{item.title}</span>
                {item.desc && (
                  <span style={{ fontWeight: 500, color: c.muted, fontSize: descSize }}> {item.desc}</span>
                )}
              </div>
            </div>
          );
        })}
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
