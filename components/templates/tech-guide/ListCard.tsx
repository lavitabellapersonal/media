'use client';


import { ListCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['tech-guide'];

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
        <span style={{ color: c.primary, fontFamily: 'monospace' }}>$</span>
        <span>{data.title}</span>
      </div>

      {/* Items as terminal output */}
      <div style={{
        background: c.codeBg, borderRadius: 16,
        border: `1px solid ${c.line}`,
        padding: '36px 40px',
        display: 'flex', flexDirection: 'column', gap: 0,
        flex: 1, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
      }}>
        {items.map((item, i) => (
          <div key={i} style={{
            padding: `${gap / 2}px 0`,
            borderBottom: i < items.length - 1 ? `1px solid ${c.line}` : 'none',
          }}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 16,
            }}>
              <span style={{
                fontSize: 24, fontWeight: 900, color: c.bg,
                background: c.primary, width: 44, height: 44,
                borderRadius: 8, display: 'flex', alignItems: 'center',
                justifyContent: 'center', flexShrink: 0,
                fontFamily: 'monospace',
              }}>
                {String(i + 1).padStart(2, '0')}
              </span>
              <div style={{
                fontSize: titleSize, fontWeight: 700, color: c.ink, lineHeight: 1.4,
              }}>
                {item.title}
              </div>
            </div>
            {item.desc && (
              <div style={{
                fontSize: descSize, color: c.muted, marginTop: 10, lineHeight: 1.6,
                paddingLeft: 60, fontFamily: 'monospace',
              }}>
                <span style={{ color: c.codeText }}>// </span>{item.desc}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 50, right: 80,
        fontSize: 24, color: c.muted, fontWeight: 600, fontFamily: 'monospace',
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
