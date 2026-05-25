'use client';

import { ListCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['newspaper-ed'];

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
      paddingLeft: 80,
      paddingRight: 80,
      display: 'flex', flexDirection: 'column' as const,
    }}>
      {/* Title with thick/thin rules */}
      <div style={{ marginBottom: 40 }}>
        <div style={{ height: 3, background: c.ink, marginBottom: 6 }} />
        <div style={{ height: 1, background: c.ink, marginBottom: 20 }} />
        <div style={{
          fontSize: data.fontSizes?.titleFontSize || 50, fontWeight: 900, color: c.ink,
          lineHeight: 1.3,
          fontFamily: '"Noto Serif SC", Georgia, "Times New Roman", serif',
        }}>
          {data.title}
        </div>
        <div style={{ height: 1, background: c.ink, marginTop: 20 }} />
      </div>

      {/* Items - dense newspaper feel */}
      <div style={{ display: 'flex', flexDirection: 'column', gap, marginTop: 10, flex: 1, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign) }}>
        {items.map((item, i) => (
          <div key={i} style={{
            display: 'flex', alignItems: 'flex-start', gap: 18,
            paddingBottom: gap, borderBottom: i < items.length - 1 ? `1px solid ${c.lineLight}` : 'none',
          }}>
            {/* Small black square bullet */}
            <div style={{
              width: 14, height: 14,
              background: c.ink,
              flexShrink: 0, marginTop: 12,
            }} />
            <div style={{ flex: 1 }}>
              <div style={{
                fontSize: titleSize, fontWeight: 800, color: c.ink, lineHeight: 1.4,
                fontFamily: '"Noto Serif SC", Georgia, serif',
              }}>
                {item.title}
              </div>
              {item.desc && (
                <div style={{
                  fontSize: descSize, color: c.muted, marginTop: 6, lineHeight: 1.6,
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
        fontSize: 22, color: c.muted, fontWeight: 700,
        fontFamily: '"Noto Serif SC", Georgia, serif',
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
