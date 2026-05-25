'use client';

import { ListCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['terminal-code'];
const mono = '"Fira Code", "SF Mono", Menlo, "Courier New", monospace';
const syntaxColors = [c.primary, c.secondary, c.accent, c.green, c.purple];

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
      {/* Title bar */}
      <div style={{
        height: 50, background: c.titleBar,
        display: 'flex', alignItems: 'center', padding: '0 20px', gap: 10,
      }}>
        <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#FF5F57' }} />
        <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#FFBD2E' }} />
        <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#28CA41' }} />
        <span style={{ marginLeft: 20, fontFamily: mono, fontSize: 18, color: c.lineNumber }}>list.tsx</span>
      </div>

      {/* Header */}
      <div style={{
        background: c.paper, padding: '25px 70px',
        borderBottom: `1px solid ${c.line}`,
      }}>
        <h2 style={{
          fontFamily: mono, color: c.accent, fontSize: data.fontSizes?.titleFontSize || 36, fontWeight: 700, margin: 0,
        }}>
          <span style={{ color: c.lineNumber }}>{'// '}</span>{data.title}
        </h2>
      </div>

      {/* Items */}
      <div style={{
        paddingTop: data.fontSizes?.paddingTop ?? 20,
        paddingBottom: data.fontSizes?.paddingBottom ?? 0,
        paddingLeft: 30, paddingRight: 50,
        flex: 1, display: 'flex', flexDirection: 'column' as const,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
      }}>
        {items.map((item, i) => (
          <div key={i} style={{
            display: 'flex', marginBottom: gap,
            padding: '18px 20px', borderRadius: 8,
            background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.02)',
          }}>
            {/* Line number */}
            <div style={{
              fontFamily: mono, fontSize: 20, color: c.lineNumber,
              width: 60, textAlign: 'right', paddingRight: 20, flexShrink: 0,
              userSelect: 'none',
            }}>
              {i + 1}
            </div>
            {/* Content */}
            <div style={{ flex: 1 }}>
              <span style={{
                fontFamily: mono, fontSize: titleSize, fontWeight: 700,
                color: syntaxColors[i % syntaxColors.length],
              }}>
                {item.title}
              </span>
              {item.desc && (
                <p style={{
                  fontFamily: mono, fontSize: descSize,
                  color: c.muted, marginTop: 10, lineHeight: 1.6,
                  fontStyle: 'italic',
                }}>
                  {'// '}{item.desc}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Footer */}
      <div style={{
        position: 'absolute', bottom: 0, width: '100%', height: 80,
        background: c.paper, borderTop: `1px solid ${c.line}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ fontFamily: mono, color: c.lineNumber, fontSize: 24 }}>{brand.footer}</span>
      </div>
    </div>
  );
}
