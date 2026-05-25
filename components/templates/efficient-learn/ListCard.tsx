'use client';


import { ListCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['efficient-learn'];

export default function ListCard({ data }: { data: ListCardData }) {
  const brand = useBrand();
  const items = clampItems(data.items || [], 10);
  const { titleSize, descSize, gap } = calcItemScale(items.length, 5, undefined, undefined, undefined, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg,
      fontFamily: '"Noto Sans SC", -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif',
      display: 'flex', flexDirection: 'column' as const,
    }}>
      {/* Header */}
      <div style={{
        background: c.paper, padding: '50px 70px 40px',
        borderBottom: `3px solid ${c.primary}`,
      }}>
        <h2 style={{
          fontSize: data.fontSizes?.titleFontSize || 42, fontWeight: 800, color: c.ink, margin: 0,
          display: 'flex', alignItems: 'center', gap: 14,
        }}>
          <span style={{
            display: 'inline-block', width: 8, height: 40,
            background: c.primary, borderRadius: 4,
          }} />
          {data.title}
        </h2>
      </div>

      {/* Items with orange numbered circles and progress separators */}
      <div style={{ paddingTop: data.fontSizes?.paddingTop ?? 30, paddingBottom: data.fontSizes?.paddingBottom ?? 0, paddingLeft: 70, paddingRight: 70, flex: 1, display: 'flex', flexDirection: 'column' as const, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign) }}>
        {items.map((item, i) => (
          <div key={i}>
            <div style={{
              display: 'flex', alignItems: 'flex-start', gap: 22,
              background: c.paper, borderRadius: 16,
              padding: '30px 28px',
              boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
            }}>
              {/* Orange numbered circle */}
              <div style={{
                width: 52, height: 52, flexShrink: 0,
                background: c.primary, color: '#fff',
                borderRadius: '50%', display: 'flex',
                alignItems: 'center', justifyContent: 'center',
                fontSize: 26, fontWeight: 800,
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
                    fontSize: descSize, color: c.muted, marginTop: 10, lineHeight: 1.6,
                  }}>
                    {item.desc}
                  </div>
                )}
              </div>
            </div>
            {/* Progress-bar separator */}
            {i < items.length - 1 && (
              <div style={{
                margin: `${gap / 2}px 40px`, height: 6, borderRadius: 3,
                background: c.progressBg, position: 'relative', overflow: 'hidden',
              }}>
                <div style={{
                  position: 'absolute', left: 0, top: 0, height: '100%',
                  width: `${((i + 1) / items.length) * 100}%`,
                  borderRadius: 3,
                  background: c.progressFill,
                }} />
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Footer */}
      <div style={{
        position: 'absolute', bottom: 0, width: '100%', height: 80,
        background: `linear-gradient(90deg, ${c.primary}, ${c.accent})`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ color: '#fff', fontSize: 26 }}>{brand.footer}</span>
      </div>
    </div>
  );
}
