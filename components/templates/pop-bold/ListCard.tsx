'use client';

import { ListCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['pop-bold'];

const numberColors = [c.primary, c.secondary, c.accent, c.primary, c.secondary];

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
      {/* Halftone dot pattern */}
      <div style={{
        position: 'absolute', inset: 0,
        background: 'radial-gradient(circle, rgba(0,0,0,0.08) 1px, transparent 1px)',
        backgroundSize: '12px 12px',
      }} />

      {/* Title bar with thick border */}
      <div style={{
        display: 'inline-block', background: c.paper,
        border: `4px solid ${c.ink}`, boxShadow: '6px 6px 0 #000000',
        padding: '22px 46px 22px 40px',
        fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 900,
        letterSpacing: 2, color: c.ink,
        marginBottom: 40, zIndex: 1,
      }}>
        {data.title}
      </div>

      {/* Items */}
      <div style={{ flex: 1, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign), display: 'flex', flexDirection: 'column' as const, zIndex: 1 }}>
        {items.map((item, i) => (
          <div key={i} style={{
            display: 'flex', alignItems: 'flex-start', marginBottom: gap,
            fontSize: titleSize, lineHeight: 1.6,
            background: c.paper, border: `3px solid ${c.ink}`,
            boxShadow: '4px 4px 0 #000000',
            padding: '14px 20px',
          }}>
            <div style={{
              width: 52, height: 52, borderRadius: '50%',
              background: numberColors[i % numberColors.length],
              border: `3px solid ${c.ink}`,
              color: c.paper,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 30, fontWeight: 900, marginRight: 20, flexShrink: 0,
              fontFamily: 'Arial, sans-serif',
            }}>
              {i + 1}
            </div>
            <div style={{ flex: 1 }}>
              <span style={{ fontWeight: 900, color: c.ink }}>{item.title}</span>
              {item.desc && (
                <span style={{ fontWeight: 600, color: '#555', fontSize: descSize }}> {item.desc}</span>
              )}
            </div>
          </div>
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
