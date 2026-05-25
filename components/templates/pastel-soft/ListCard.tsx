'use client';

import { ListCardData } from '@/lib/types';

import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const NUMBER_COLORS = ['#FF69B4', '#B388FF', '#A5D6A7', '#FFB6C1', '#CE93D8', '#80CBC4'];

export default function ListCard({ data }: { data: ListCardData }) {
  const brand = useBrand();
  const items = clampItems(data.items || [], 10);
  const { titleSize, descSize, gap } = calcItemScale(items.length, 5, undefined, undefined, undefined, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: 'linear-gradient(180deg, #FFF0F5 0%, #F8F0FF 100%)',
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      paddingTop: data.fontSizes?.paddingTop ?? 80,
      paddingBottom: data.fontSizes?.paddingBottom ?? 160,
      paddingLeft: 80,
      paddingRight: 80,
      display: 'flex', flexDirection: 'column' as const,
    }}>
      {/* Title */}
      <div style={{
        fontSize: data.fontSizes?.titleFontSize || 52, fontWeight: 800, color: '#4A1942',
        marginBottom: 50, lineHeight: 1.3,
        borderBottom: '4px solid #FF69B4',
        paddingBottom: 20, display: 'inline-block',
      }}>
        {data.title}
      </div>

      {/* Items */}
      <div style={{ display: 'flex', flexDirection: 'column', gap, marginTop: 20, flex: 1, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign) }}>
        {items.map((item, i) => (
          <div key={i} style={{
            display: 'flex', alignItems: 'flex-start', gap: 20,
            background: 'rgba(255, 255, 255, 0.75)',
            borderRadius: 20, padding: '20px 24px',
            boxShadow: '0 2px 12px rgba(179, 136, 255, 0.1)',
          }}>
            <div style={{
              width: 52, height: 52, borderRadius: '50%',
              background: NUMBER_COLORS[i % NUMBER_COLORS.length], color: '#fff',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 26, fontWeight: 900, flexShrink: 0, marginTop: 4,
              fontFamily: 'Arial, sans-serif',
              boxShadow: `0 3px 10px ${NUMBER_COLORS[i % NUMBER_COLORS.length]}44`,
            }}>
              {i + 1}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{
                fontSize: titleSize, fontWeight: 800, color: '#4A1942', lineHeight: 1.4,
              }}>
                {item.title}
              </div>
              {item.desc && (
                <div style={{
                  fontSize: descSize, color: '#7B5EA7', marginTop: 8, lineHeight: 1.6,
                }}>
                  {item.desc}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 50, right: 80,
        fontSize: 24, color: '#7B5EA7', fontWeight: 600,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
