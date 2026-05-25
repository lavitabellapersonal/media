'use client';

import { ListCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['textbook'];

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
      paddingLeft: 80,
      paddingRight: 80,
      display: 'flex', flexDirection: 'column' as const,
    }}>
      {/* Title with blue underline */}
      <div style={{
        fontSize: data.fontSizes?.titleFontSize || 50, fontWeight: 800, color: c.ink,
        marginBottom: 50, lineHeight: 1.3,
        borderBottom: `3px solid ${c.primary}`,
        paddingBottom: 18,
      }}>
        {data.title}
      </div>

      {/* Items as numbered definitions */}
      <div style={{ display: 'flex', flexDirection: 'column', gap, marginTop: 10, flex: 1, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign) }}>
        {items.map((item, i) => (
          <div key={i} style={{
            display: 'flex', alignItems: 'flex-start', gap: 18,
            background: i % 2 === 0 ? c.sidebar : 'transparent',
            padding: '18px 22px', borderRadius: 6,
            borderLeft: `4px solid ${c.primary}`,
          }}>
            <div style={{
              fontSize: 28, fontWeight: 900, color: c.secondary,
              flexShrink: 0, marginTop: 4,
              fontFamily: 'Georgia, serif',
              minWidth: 36,
            }}>
              {i + 1}.
            </div>
            <div style={{ flex: 1 }}>
              <div style={{
                fontSize: titleSize, fontWeight: 700, color: c.ink, lineHeight: 1.4,
              }}>
                <span style={{
                  background: c.highlight, padding: '2px 8px', borderRadius: 3,
                }}>
                  {item.title}
                </span>
              </div>
              {item.desc && (
                <div style={{
                  fontSize: descSize, color: c.muted, marginTop: 10, lineHeight: 1.7,
                }}>
                  {item.desc}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Page number */}
      <div style={{
        position: 'absolute', bottom: 50, left: 80,
        fontSize: 20, color: c.muted, fontFamily: 'Georgia, serif',
      }}>
        {brand.handle}
      </div>
      <div style={{
        position: 'absolute', bottom: 50, right: 80,
        fontSize: 20, color: c.muted, fontFamily: 'Georgia, serif',
      }}>
        2
      </div>
    </div>
  );
}
