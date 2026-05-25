'use client';

import { ListCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['infographic'];
const barColors = [c.primary, c.green, c.orange, c.accent, c.red];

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
      {/* Title with stat icon */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 16, marginBottom: 40,
      }}>
        <div style={{
          width: 56, height: 56, borderRadius: 12,
          background: c.primary, display: 'flex',
          alignItems: 'center', justifyContent: 'center',
          fontSize: 28, color: '#fff', fontWeight: 900,
        }}>
          📊
        </div>
        <div style={{
          fontSize: data.fontSizes?.titleFontSize || 46, fontWeight: 800, color: c.ink,
          lineHeight: 1.3,
        }}>
          {data.title}
        </div>
      </div>

      {/* Items with progress bars */}
      <div style={{
        display: 'flex', flexDirection: 'column', gap, flex: 1,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
      }}>
        {items.map((item, i) => {
          const barColor = barColors[i % barColors.length];
          const barWidth = Math.max(30, 100 - i * 12);
          return (
            <div key={i} style={{
              background: c.paper, borderRadius: 14, padding: '24px 28px',
              boxShadow: '0 1px 6px rgba(0,0,0,0.05)',
              border: `1px solid ${c.line}`,
            }}>
              <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                marginBottom: 12,
              }}>
                <div style={{
                  fontSize: titleSize, fontWeight: 700, color: c.ink, lineHeight: 1.4,
                  flex: 1,
                }}>
                  {item.title}
                </div>
                {/* Stat badge */}
                <div style={{
                  fontSize: 22, fontWeight: 900, color: barColor,
                  background: `${barColor}15`, padding: '4px 14px',
                  borderRadius: 6, flexShrink: 0, marginLeft: 12,
                  fontFamily: 'Arial, sans-serif',
                }}>
                  {barWidth}%
                </div>
              </div>

              {item.desc && (
                <div style={{
                  fontSize: descSize, color: c.muted, marginBottom: 12, lineHeight: 1.5,
                }}>
                  {item.desc}
                </div>
              )}

              {/* Progress bar */}
              <div style={{
                height: 8, background: `${barColor}20`, borderRadius: 4,
                overflow: 'hidden',
              }}>
                <div style={{
                  height: '100%', width: `${barWidth}%`,
                  background: barColor, borderRadius: 4,
                }} />
              </div>
            </div>
          );
        })}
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
