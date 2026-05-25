'use client';

import { ListCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['ai-flow'];
const stepColors = [c.primary, c.secondary, c.accent, c.green, c.primary, c.secondary];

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
      {/* Title with AI badge */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 16, marginBottom: 40,
      }}>
        <div style={{
          fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 800, color: c.ink,
          lineHeight: 1.3,
        }}>
          {data.title}
        </div>
        <div style={{
          background: c.primary, color: '#fff',
          fontSize: 18, fontWeight: 700, padding: '5px 14px',
          borderRadius: 14, flexShrink: 0,
        }}>
          AI
        </div>
      </div>

      {/* Flow steps with vertical timeline */}
      <div style={{
        display: 'flex', flexDirection: 'column', gap: 0,
        position: 'relative', flex: 1,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
      }}>
        {/* Vertical flow line */}
        <div style={{
          position: 'absolute', left: 25, top: 0, bottom: 0,
          width: 3, background: c.primary, opacity: 0.15,
        }} />

        {items.map((item, i) => {
          const color = stepColors[i % stepColors.length];
          return (
            <div key={i}>
              {/* Step node */}
              <div style={{
                display: 'flex', alignItems: 'stretch', gap: 20,
                marginBottom: i < items.length - 1 ? 0 : 0,
              }}>
                {/* Timeline dot */}
                <div style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'center',
                  width: 52, flexShrink: 0,
                }}>
                  <div style={{
                    width: 52, height: 52, borderRadius: '50%',
                    background: color, color: '#fff',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 22, fontWeight: 900, zIndex: 1,
                    boxShadow: `0 2px 8px ${color}40`,
                  }}>
                    {i + 1}
                  </div>
                </div>

                {/* Step content */}
                <div style={{
                  flex: 1, background: c.paper,
                  borderLeft: `4px solid ${color}`,
                  borderRadius: '0 14px 14px 0',
                  padding: '20px 24px',
                  border: `1px solid ${c.line}`,
                  borderLeftWidth: 4,
                  borderLeftColor: color,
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

              {/* Arrow connector between steps */}
              {i < items.length - 1 && (
                <div style={{
                  display: 'flex', alignItems: 'center', paddingLeft: 18,
                  height: gap, position: 'relative',
                }}>
                  <div style={{
                    width: 0, height: 0,
                    borderLeft: '8px solid transparent',
                    borderRight: '8px solid transparent',
                    borderTop: `10px solid ${c.primary}`,
                    opacity: 0.25,
                    position: 'absolute', left: 18,
                    bottom: 0,
                  }} />
                </div>
              )}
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
