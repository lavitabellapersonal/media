'use client';


import { ListCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['hand-account'];

export default function ListCard({ data }: { data: ListCardData }) {
  const brand = useBrand();
  const items = clampItems(data.items || [], 10);
  const { titleSize, descSize, gap } = calcItemScale(items.length, 5, undefined, undefined, undefined, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg, border: `6px solid ${c.orange}`, borderRadius: 28,
      fontFamily: '-apple-system, "PingFang SC", "Microsoft YaHei", sans-serif',
      paddingTop: data.fontSizes?.paddingTop ?? 80,
      paddingBottom: data.fontSizes?.paddingBottom ?? 110,
      paddingLeft: 90,
      paddingRight: 90,
      display: 'flex', flexDirection: 'column' as const,
    }}>
      {/* Title bar */}
      <div style={{
        display: 'inline-block', background: c.orange, color: c.ink,
        padding: '22px 46px 22px 40px', fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 800,
        letterSpacing: 2, borderRadius: '14px 14px 14px 0',
        marginBottom: 50,
      }}>
        {data.title}
      </div>

      {/* Items */}
      <div style={{ flex: 1, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign), display: 'flex', flexDirection: 'column' as const }}>
      {items.map((item, i) => (
        <div key={i} style={{
          display: 'flex', alignItems: 'flex-start', marginBottom: gap,
          fontSize: titleSize, lineHeight: 1.6,
        }}>
          <div style={{
            width: 52, height: 52, borderRadius: '50%',
            background: c.orange, color: '#fff',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 30, fontWeight: 900, marginRight: 20, flexShrink: 0,
            marginTop: 4, fontFamily: 'Arial, sans-serif',
          }}>
            {i + 1}
          </div>
          <div style={{ flex: 1 }}>
            <span style={{ fontWeight: 800 }}>{item.title}</span>
            {item.desc && (
              <span style={{ fontWeight: 500, color: c.ink2, fontSize: descSize }}> {item.desc}</span>
            )}
          </div>
        </div>
      ))}
      </div>

      {/* Brand */}
      <div style={{
        position: 'absolute', right: 90, bottom: 55,
        fontSize: 26, color: '#999', letterSpacing: 1, fontWeight: 600,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
