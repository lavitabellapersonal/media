'use client';


import { ListCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['ios-note'];

export default function ListCard({ data }: { data: ListCardData }) {
  const brand = useBrand();
  const items = clampItems(data.items || [], 10);
  const { titleSize, descSize, gap } = calcItemScale(items.length, 5, undefined, undefined, undefined, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      display: 'flex', flexDirection: 'column',
    }}>
      {/* Nav Bar */}
      <div style={{
        height: 96, background: c.navBar,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ fontSize: 36, fontWeight: 700, color: '#fff', letterSpacing: 2 }}>
          备忘录
        </span>
      </div>

      {/* Content */}
      <div style={{ paddingTop: data.fontSizes?.paddingTop ?? 60, paddingBottom: data.fontSizes?.paddingBottom ?? 120, paddingLeft: 80, paddingRight: 80, flex: 1, display: 'flex', flexDirection: 'column' as const }}>
        {/* Title with yellow underline */}
        <div style={{ marginBottom: 50, display: 'inline-block' }}>
          <div style={{
            fontSize: data.fontSizes?.titleFontSize || 52, fontWeight: 800, color: c.ink, lineHeight: 1.3,
            paddingBottom: 12,
          }}>
            {data.title}
          </div>
          <div style={{
            height: 6, background: c.tag, borderRadius: 3, marginTop: 4,
          }} />
        </div>

        {/* Items */}
        <div style={{ display: 'flex', flexDirection: 'column', gap, marginTop: 20, flex: 1, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign) }}>
          {items.map((item, i) => (
            <div key={i} style={{
              display: 'flex', alignItems: 'flex-start', gap: 22,
              padding: '24px 0',
              borderBottom: i < items.length - 1 ? `1px solid ${c.line}` : 'none',
            }}>
              <div style={{
                width: 52, height: 52, borderRadius: '50%',
                background: c.accent, color: '#fff',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 26, fontWeight: 900, flexShrink: 0, marginTop: 4,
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
      </div>

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 30, right: 80,
        fontSize: 24, color: c.muted, fontWeight: 600,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
