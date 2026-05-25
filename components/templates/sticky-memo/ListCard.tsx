'use client';

import { ListCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['sticky-memo'];

const noteColors = [c.yellow, c.pink, c.blue, c.green, c.orange];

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
      {/* Cork texture */}
      <div style={{
        position: 'absolute', inset: 0,
        background: 'radial-gradient(circle, rgba(0,0,0,0.06) 1px, transparent 1px)',
        backgroundSize: '20px 20px',
      }} />

      {/* Title on sticky note */}
      <div style={{
        position: 'relative',
        display: 'inline-block', background: c.yellow,
        padding: '22px 46px 22px 40px', fontSize: data.fontSizes?.titleFontSize || 48,
        fontWeight: 800, letterSpacing: 2,
        transform: 'rotate(-1deg)',
        boxShadow: '4px 4px 8px rgba(0,0,0,0.15)',
        marginBottom: 40, color: c.ink, zIndex: 1,
      }}>
        <div style={{
          width: 12, height: 12, borderRadius: '50%', background: c.pin,
          position: 'absolute', top: -6, left: '50%', marginLeft: -6,
        }} />
        {data.title}
      </div>

      {/* Items as colored mini-notes */}
      <div style={{ flex: 1, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign), display: 'flex', flexDirection: 'column' as const, zIndex: 1 }}>
        {items.map((item, i) => {
          const noteColor = noteColors[i % noteColors.length];
          const rotation = (i % 2 === 0 ? -1 : 1.5) + (i * 0.3);
          return (
            <div key={i} style={{
              position: 'relative',
              background: noteColor,
              padding: '16px 24px 16px 60px',
              marginBottom: gap,
              transform: `rotate(${rotation}deg)`,
              boxShadow: '4px 4px 8px rgba(0,0,0,0.15)',
              fontSize: titleSize, lineHeight: 1.6,
            }}>
              {/* Pin dot */}
              <div style={{
                width: 12, height: 12, borderRadius: '50%', background: c.pin,
                position: 'absolute', top: -6, left: 20,
              }} />
              {/* Number */}
              <div style={{
                position: 'absolute', left: 16, top: '50%', marginTop: -16,
                width: 32, height: 32, borderRadius: '50%',
                background: 'rgba(0,0,0,0.15)', color: c.ink,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 22, fontWeight: 900, fontFamily: 'Arial, sans-serif',
              }}>
                {i + 1}
              </div>
              <div>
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
        fontSize: 26, color: 'rgba(255,255,255,0.7)', letterSpacing: 1, fontWeight: 600,
        zIndex: 1,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
