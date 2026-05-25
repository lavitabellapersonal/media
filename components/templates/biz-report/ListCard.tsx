'use client';

import { ListCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['biz-report'];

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
      paddingBottom: data.fontSizes?.paddingBottom ?? 120,
      paddingLeft: 80,
      paddingRight: 80,
      display: 'flex', flexDirection: 'column' as const,
    }}>
      {/* Blue left sidebar stripe */}
      <div style={{
        position: 'absolute', top: 0, left: 0, bottom: 0,
        width: 8, background: c.primary,
      }} />

      {/* Title */}
      <div style={{
        fontSize: data.fontSizes?.titleFontSize || 52, fontWeight: 800, color: c.ink,
        marginBottom: 44, lineHeight: 1.3, paddingLeft: 16,
      }}>
        {data.title}
      </div>

      {/* Items */}
      <div style={{ display: 'flex', flexDirection: 'column', gap, flex: 1, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign), paddingLeft: 16 }}>
        {items.map((item, i) => (
          <div key={i}>
            <div style={{
              display: 'flex', alignItems: 'flex-start', gap: 22,
            }}>
              <div style={{
                width: 48, height: 48, borderRadius: '50%',
                background: c.primary, color: c.bg,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 24, fontWeight: 800, flexShrink: 0, marginTop: 4,
                fontFamily: 'Arial, sans-serif',
              }}>
                {i + 1}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{
                  fontSize: titleSize, fontWeight: 700, color: c.ink, lineHeight: 1.4,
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
            {/* Separator line */}
            {i < items.length - 1 && (
              <div style={{
                height: 1, background: c.line, marginTop: gap / 2,
                marginLeft: 70,
              }} />
            )}
          </div>
        ))}
      </div>

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 40, right: 80,
        fontSize: 24, color: c.muted, fontWeight: 600,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
