'use client';

import { ListCardData } from '@/lib/types';

import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = {
  bg: '#FFF8E7',
  cream: '#F5E6D0',
  amber: '#8B4513',
  olive: '#6B705C',
  orange: '#CC7832',
  red: '#C0392B',
  ink: '#3E2723',
  ink2: '#5D4037',
};

export default function ListCard({ data }: { data: ListCardData }) {
  const brand = useBrand();
  const items = clampItems(data.items || [], 10);
  const { titleSize, descSize, gap } = calcItemScale(items.length, 5, undefined, undefined, undefined, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg, borderRadius: 28,
      fontFamily: 'Georgia, "Noto Serif SC", "Source Han Serif SC", "PingFang SC", serif',
      paddingTop: data.fontSizes?.paddingTop ?? 80,
      paddingBottom: data.fontSizes?.paddingBottom ?? 110,
      paddingLeft: 90,
      paddingRight: 90,
      display: 'flex', flexDirection: 'column' as const,
    }}>
      {/* Film strip accent - top */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: 16,
        background: `repeating-linear-gradient(90deg, ${c.amber} 0px, ${c.amber} 40px, transparent 40px, transparent 56px)`,
        opacity: 0.3,
      }} />

      {/* Film strip accent - bottom */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0, height: 16,
        background: `repeating-linear-gradient(90deg, ${c.amber} 0px, ${c.amber} 40px, transparent 40px, transparent 56px)`,
        opacity: 0.3,
      }} />

      {/* Title bar */}
      <div style={{
        display: 'inline-block', background: c.amber, color: c.bg,
        padding: '20px 44px 20px 38px', fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 800,
        letterSpacing: 2, borderRadius: '12px 12px 12px 0',
        marginBottom: 50,
      }}>
        {data.title}
      </div>

      {/* Items */}
      <div style={{ flex: 1, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign), display: 'flex', flexDirection: 'column' as const }}>
        {items.map((item, i) => (
          <div key={i}>
            <div style={{
              display: 'flex', alignItems: 'flex-start', marginBottom: 8,
              fontSize: titleSize, lineHeight: 1.6,
            }}>
              {/* Vintage numbered circle */}
              <div style={{
                width: 50, height: 50, borderRadius: '50%',
                background: 'transparent',
                border: `3px solid ${c.amber}`,
                color: c.amber,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 28, fontWeight: 900, marginRight: 20, flexShrink: 0,
                marginTop: 4, fontFamily: '"Courier New", Courier, monospace',
              }}>
                {i + 1}
              </div>
              <div style={{ flex: 1 }}>
                <span style={{ fontWeight: 800, color: c.ink }}>{item.title}</span>
                {item.desc && (
                  <span style={{ fontWeight: 500, color: c.ink2, fontSize: descSize }}> {item.desc}</span>
                )}
              </div>
            </div>
            {/* Dashed separator */}
            {i < items.length - 1 && (
              <div style={{
                borderBottom: `2px dashed ${c.cream}`,
                marginBottom: gap - 8,
                marginLeft: 70,
              }} />
            )}
          </div>
        ))}
      </div>

      {/* Brand */}
      <div style={{
        position: 'absolute', right: 90, bottom: 50,
        fontSize: 24, color: c.olive, letterSpacing: 1, fontWeight: 600,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
