'use client';

import { ListCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['blueprint'];
const mono = '"SF Mono", Menlo, "Courier New", monospace';
const gridBg = `repeating-linear-gradient(0deg, transparent, transparent 39px, ${c.grid} 39px, ${c.grid} 40px), repeating-linear-gradient(90deg, transparent, transparent 39px, ${c.grid} 39px, ${c.grid} 40px)`;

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
      {/* Grid overlay */}
      <div style={{ position: 'absolute', inset: 0, backgroundImage: gridBg }} />

      {/* Header */}
      <div style={{
        position: 'relative',
        borderBottom: `2px solid ${c.line}`,
        padding: '35px 70px',
        display: 'flex', alignItems: 'center', gap: 20,
      }}>
        {/* Corner tick mark */}
        <div style={{
          position: 'absolute', top: 10, left: 10,
          width: 20, height: 20,
          borderLeft: `2px solid ${c.primary}`, borderTop: `2px solid ${c.primary}`,
        }} />
        <div style={{
          position: 'absolute', top: 10, right: 10,
          width: 20, height: 20,
          borderRight: `2px solid ${c.primary}`, borderTop: `2px solid ${c.primary}`,
        }} />
        <h2 style={{
          color: '#fff', fontSize: data.fontSizes?.titleFontSize || 40, fontWeight: 700, margin: 0,
        }}>
          {data.title}
        </h2>
      </div>

      {/* Items */}
      <div style={{
        position: 'relative',
        paddingTop: data.fontSizes?.paddingTop ?? 30,
        paddingBottom: data.fontSizes?.paddingBottom ?? 0,
        paddingLeft: 60, paddingRight: 60,
        flex: 1, display: 'flex', flexDirection: 'column' as const,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
      }}>
        {items.map((item, i) => (
          <div key={i} style={{
            border: `1px dashed ${c.line}`,
            borderRadius: 4, padding: '22px 30px', marginBottom: gap,
            position: 'relative',
          }}>
            {/* Corner ticks */}
            <div style={{
              position: 'absolute', top: -1, left: -1,
              width: 12, height: 12,
              borderLeft: `2px solid ${c.primary}`, borderTop: `2px solid ${c.primary}`,
            }} />
            <div style={{
              position: 'absolute', top: -1, right: -1,
              width: 12, height: 12,
              borderRight: `2px solid ${c.primary}`, borderTop: `2px solid ${c.primary}`,
            }} />
            <div style={{
              position: 'absolute', bottom: -1, left: -1,
              width: 12, height: 12,
              borderLeft: `2px solid ${c.primary}`, borderBottom: `2px solid ${c.primary}`,
            }} />
            <div style={{
              position: 'absolute', bottom: -1, right: -1,
              width: 12, height: 12,
              borderRight: `2px solid ${c.primary}`, borderBottom: `2px solid ${c.primary}`,
            }} />

            {/* Dimension label */}
            <span style={{
              fontFamily: mono, fontSize: 18, color: c.accent, fontWeight: 700,
              marginRight: 14,
            }}>
              [{String(i + 1).padStart(2, '0')}]
            </span>
            <span style={{
              fontSize: titleSize, fontWeight: 700, color: '#fff',
            }}>
              {item.title}
            </span>
            {item.desc && (
              <p style={{
                fontSize: descSize, color: c.muted, marginTop: 12, lineHeight: 1.6,
                paddingLeft: 50,
              }}>
                {item.desc}
              </p>
            )}
          </div>
        ))}
      </div>

      {/* Footer */}
      <div style={{
        position: 'absolute', bottom: 0, width: '100%', height: 80,
        background: 'rgba(10,36,99,0.9)', borderTop: `2px solid ${c.line}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ fontFamily: mono, color: c.primary, fontSize: 24 }}>{brand.footer}</span>
      </div>
    </div>
  );
}
