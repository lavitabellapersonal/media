'use client';
import { ListCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['checklist-planner'];

const checkColors = [c.green, c.primary, c.yellow, c.red];

export default function ListCard({ data }: { data: ListCardData }) {
  const brand = useBrand();
  const items = clampItems(data.items || [], 10);
  const { titleSize, descSize, gap } = calcItemScale(items.length, 5, undefined, undefined, undefined, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      display: 'flex', flexDirection: 'column' as const,
    }}>
      {/* Left margin line (notebook feel) */}
      <div style={{
        position: 'absolute', top: 0, bottom: 0, left: 100,
        width: 2, background: c.red, opacity: 0.15,
      }} />

      {/* Horizontal notebook lines */}
      {Array.from({ length: 28 }).map((_, i) => (
        <div key={i} style={{
          position: 'absolute', top: 180 + i * 44, left: 60, right: 60,
          height: 1, background: c.line, opacity: 0.4,
        }} />
      ))}

      {/* Title with blue underline marker */}
      <div style={{
        padding: '60px 80px 0 120', position: 'relative',
      }}>
        <div style={{ display: 'inline-block', position: 'relative' }}>
          <div style={{
            position: 'absolute', bottom: 2, left: -6, right: -6,
            height: 8, background: c.primaryLight, borderRadius: 4,
          }} />
          <span style={{
            fontSize: data.fontSizes?.titleFontSize || 52, fontWeight: 900, color: c.ink,
            position: 'relative', letterSpacing: 2,
          }}>
            {data.title}
          </span>
        </div>
      </div>

      {/* Items with colorful checkboxes */}
      <div style={{
        paddingTop: data.fontSizes?.paddingTop ?? 40,
        paddingBottom: data.fontSizes?.paddingBottom ?? 0,
        paddingLeft: 120, paddingRight: 80,
        flex: 1, display: 'flex', flexDirection: 'column' as const,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
      }}>
        {items.map((item, i) => {
          const color = checkColors[i % checkColors.length];
          return (
            <div key={i} style={{
              display: 'flex', gap: 24, marginBottom: gap, alignItems: 'flex-start',
            }}>
              {/* Colorful checkbox square */}
              <div style={{
                width: 38, height: 38, borderRadius: 8,
                border: `3px solid ${color}`, flexShrink: 0,
                marginTop: 4, display: 'flex', alignItems: 'center',
                justifyContent: 'center', background: c.paper,
              }}>
                <span style={{
                  fontSize: 22, color: color, fontWeight: 900,
                }}>
                  ✓
                </span>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{
                  fontSize: titleSize, fontWeight: 700, color: c.ink,
                  lineHeight: 1.4,
                }}>
                  {item.title}
                </div>
                {item.desc && (
                  <div style={{
                    fontSize: descSize, color: c.muted, lineHeight: 1.7,
                    marginTop: 6,
                  }}>
                    {item.desc}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <div style={{
        position: 'absolute', bottom: 50, left: 80, right: 80,
        fontSize: 22, color: c.muted, textAlign: 'center',
      }}>
        {brand.footer}
      </div>
    </div>
  );
}
