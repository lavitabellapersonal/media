'use client';


import { ListCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['data-compare'];

export default function ListCard({ data }: { data: ListCardData }) {
  const brand = useBrand();
  const items = clampItems(data.items || [], 10);
  const { titleSize, descSize, gap } = calcItemScale(items.length, 5, undefined, undefined, undefined, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      paddingTop: data.fontSizes?.paddingTop ?? 80,
      paddingBottom: data.fontSizes?.paddingBottom ?? 160,
      paddingLeft: 60,
      paddingRight: 60,
      display: 'flex', flexDirection: 'column' as const,
    }}>
      {/* Title */}
      <div style={{
        fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 800, color: c.ink,
        marginBottom: 50, lineHeight: 1.3,
        paddingBottom: 20,
        borderBottom: `3px solid ${c.primary}`,
        display: 'inline-block',
      }}>
        {data.title}
      </div>

      {/* Items */}
      <div style={{
        display: 'flex', flexDirection: 'column', gap, marginTop: 20, flex: 1, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
      }}>
        {items.map((item, i) => (
          <div key={i} style={{
            display: 'flex', alignItems: 'flex-start', gap: 24,
            background: c.paper, borderRadius: 16, padding: '28px 32px',
            borderLeft: `5px solid ${c.primary}`,
            boxShadow: '0 1px 8px rgba(0,0,0,0.06)',
          }}>
            <div style={{
              width: 48, height: 48, borderRadius: '50%',
              background: c.primary, color: c.paper,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 24, fontWeight: 900, flexShrink: 0, marginTop: 4,
              fontFamily: 'Arial, sans-serif',
            }}>
              {i + 1}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{
                fontSize: titleSize, fontWeight: 800, color: c.ink, lineHeight: 1.4,
              }}>
                {item.title}
              </div>
              {item.desc && (
                <div style={{
                  fontSize: descSize, color: c.muted, marginTop: 8, lineHeight: 1.6,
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
        fontSize: 24, color: c.muted, fontWeight: 600,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
