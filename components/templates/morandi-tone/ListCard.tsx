'use client';

import { ListCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['morandi-tone'];

const CIRCLE_COLORS = ['#9B8B7A', '#7D8B7A', '#B08B8B', '#8B7D9B', '#7A8B9B'];

export default function ListCard({ data }: { data: ListCardData }) {
  const brand = useBrand();
  const items = clampItems(data.items || [], 10);
  const { titleSize, descSize, gap } = calcItemScale(items.length, 5, undefined, undefined, undefined, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.paper,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      paddingTop: data.fontSizes?.paddingTop ?? 80,
      paddingBottom: data.fontSizes?.paddingBottom ?? 160,
      paddingLeft: 90,
      paddingRight: 90,
      display: 'flex', flexDirection: 'column' as const,
    }}>
      {/* Title */}
      <div style={{
        fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 700, color: c.ink,
        marginBottom: 20, lineHeight: 1.3,
        fontFamily: '"Noto Serif SC", Georgia, serif',
        letterSpacing: 3,
      }}>
        {data.title}
      </div>

      {/* Thin divider */}
      <div style={{
        width: '100%', height: 1, background: c.line, marginBottom: 40,
      }} />

      {/* Items */}
      <div style={{ display: 'flex', flexDirection: 'column', gap, marginTop: 10, flex: 1, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign) }}>
        {items.map((item, i) => (
          <div key={i} style={{
            display: 'flex', alignItems: 'flex-start', gap: 22,
          }}>
            <div style={{
              width: 38, height: 38, borderRadius: '50%',
              background: CIRCLE_COLORS[i % CIRCLE_COLORS.length],
              color: '#fff',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 20, fontWeight: 600, flexShrink: 0, marginTop: 6,
              fontFamily: 'Georgia, serif',
            }}>
              {i + 1}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{
                fontSize: titleSize, fontWeight: 600, color: c.ink, lineHeight: 1.5,
                letterSpacing: 1,
              }}>
                {item.title}
              </div>
              {item.desc && (
                <div style={{
                  fontSize: descSize, color: c.muted, marginTop: 8, lineHeight: 1.7,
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
        position: 'absolute', bottom: 50, right: 90,
        fontSize: 22, color: c.muted, fontWeight: 500,
        fontFamily: '"Noto Serif SC", Georgia, serif',
        letterSpacing: 2,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
