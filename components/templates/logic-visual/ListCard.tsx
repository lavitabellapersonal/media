'use client';


import { ListCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['logic-visual'];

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
      {/* Title */}
      <div style={{
        fontSize: data.fontSizes?.titleFontSize || 50, fontWeight: 800, color: c.ink,
        marginBottom: 50, lineHeight: 1.3,
        display: 'flex', alignItems: 'center', gap: 16,
      }}>
        <div style={{
          width: 14, height: 14, borderRadius: '50%',
          background: c.primary, flexShrink: 0,
        }} />
        <span>{data.title}</span>
      </div>

      {/* Items as connected nodes */}
      <div style={{
        display: 'flex', flexDirection: 'column', gap: 0,
        position: 'relative', flex: 1, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
      }}>
        {/* Vertical connecting line */}
        <div style={{
          position: 'absolute', left: 25, top: 0, bottom: 0,
          width: 3, background: c.primary, opacity: 0.25,
        }} />

        {items.map((item, i) => (
          <div key={i} style={{
            display: 'flex', alignItems: 'stretch', gap: 24,
            marginBottom: gap,
          }}>
            {/* Node connector dot */}
            <div style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center',
              width: 52, flexShrink: 0,
            }}>
              <div style={{
                width: 52, height: 52, borderRadius: '50%',
                background: c.primary, color: '#fff',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 24, fontWeight: 900, flexShrink: 0,
                zIndex: 1,
              }}>
                {i + 1}
              </div>
            </div>

            {/* Node content */}
            <div style={{
              flex: 1, background: c.nodeBg,
              borderLeft: `4px solid ${c.nodeStroke}`,
              borderRadius: '0 16px 16px 0',
              padding: '22px 28px',
              border: `1px solid ${c.line}`,
              borderLeftWidth: 4,
              borderLeftColor: c.nodeStroke,
            }}>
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
