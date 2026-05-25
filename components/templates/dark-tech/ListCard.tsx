'use client';


import { ListCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['dark-tech'];

export default function ListCard({ data }: { data: ListCardData }) {
  const brand = useBrand();
  const items = clampItems(data.items || [], 10);
  const { titleSize, descSize, gap } = calcItemScale(items.length, 5, undefined, undefined, undefined, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: `linear-gradient(180deg, ${c.cardBg} 0%, #e8ecf1 100%)`,
      fontFamily: '"Noto Sans SC", -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif',
      display: 'flex', flexDirection: 'column' as const,
    }}>
      {/* Top bar */}
      <div style={{
        background: c.gray, height: 120,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <h2 style={{ color: '#fff', fontSize: data.fontSizes?.titleFontSize || 40, fontWeight: 700, margin: 0 }}>
          📋 {data.title}
        </h2>
      </div>

      {/* Items */}
      <div style={{ paddingTop: data.fontSizes?.paddingTop ?? 50, paddingBottom: data.fontSizes?.paddingBottom ?? 0, paddingLeft: 70, paddingRight: 70, flex: 1, display: 'flex', flexDirection: 'column' as const, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign) }}>
        {items.map((item, i) => (
          <div key={i} style={{
            background: '#fff', borderRadius: 20, padding: 40, marginBottom: gap,
            boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
          }}>
            <span style={{
              display: 'inline-block', width: 50, height: 50,
              background: c.blue, color: '#fff', borderRadius: '50%',
              textAlign: 'center', lineHeight: '50px',
              fontSize: 24, fontWeight: 700, marginRight: 16, verticalAlign: 'middle',
            }}>
              {i + 1}
            </span>
            <span style={{
              fontSize: titleSize, fontWeight: 700, color: c.gray,
              display: 'inline', verticalAlign: 'middle',
            }}>
              {item.title}
            </span>
            {item.desc && (
              <p style={{
                fontSize: descSize, color: c.grayLight, marginTop: 16, lineHeight: 1.6,
              }}>
                {item.desc}
              </p>
            )}
          </div>
        ))}
      </div>

      {/* Footer */}
      <div style={{
        position: 'absolute', bottom: 0, width: '100%', height: 80,
        background: c.gray, display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ color: '#fff', fontSize: 26 }}>{brand.footer}</span>
      </div>
    </div>
  );
}
