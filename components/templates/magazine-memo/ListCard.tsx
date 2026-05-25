'use client';


import { ListCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['magazine-memo'];

export default function ListCard({ data }: { data: ListCardData }) {
  const brand = useBrand();
  const items = clampItems(data.items || [], 10);
  const { titleSize, descSize, gap } = calcItemScale(items.length, 5, undefined, undefined, undefined, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg,
      paddingTop: data.fontSizes?.paddingTop ?? 80,
      paddingBottom: data.fontSizes?.paddingBottom ?? 80,
      paddingLeft: 80,
      paddingRight: 80,
      fontFamily: c.serif,
      display: 'flex', flexDirection: 'column' as const,
    }}>
      {/* Title */}
      <div style={{ marginBottom: 16 }}>
        <div style={{
          fontSize: data.fontSizes?.titleFontSize || 56, fontWeight: 900, color: c.ink,
          letterSpacing: 3, lineHeight: 1.3,
        }}>
          {data.title}
        </div>
        {/* Red underline */}
        <div style={{
          width: 60, height: 4, background: c.accent, marginTop: 20,
        }} />
      </div>

      {/* Items */}
      <div style={{ marginTop: 48, flex: 1, display: 'flex', flexDirection: 'column' as const, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign) }}>
        {items.map((item, i) => (
          <div key={i} style={{
            display: 'flex', gap: 32, marginBottom: gap,
          }}>
            {/* Thin black left border */}
            <div style={{
              width: 3, background: i % 2 === 0 ? c.ink : c.accent,
              flexShrink: 0, borderRadius: 2,
            }} />
            <div style={{ flex: 1, paddingTop: 4, paddingBottom: 4 }}>
              <div style={{
                fontSize: titleSize, fontWeight: 700, color: c.ink,
                lineHeight: 1.4, letterSpacing: 1,
              }}>
                {item.title}
              </div>
              {item.desc && (
                <div style={{
                  fontSize: descSize, color: c.muted, lineHeight: 1.7,
                  marginTop: 10, fontFamily: '"Noto Sans SC", sans-serif',
                }}>
                  {item.desc}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Footer */}
      <div style={{
        position: 'absolute', bottom: 60, left: 80, right: 80,
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      }}>
        <div style={{
          fontSize: 22, color: c.muted, letterSpacing: 1,
          fontFamily: '"Noto Sans SC", sans-serif',
        }}>
          {brand.footer}
        </div>
      </div>
    </div>
  );
}
