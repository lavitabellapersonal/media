'use client';
import { ListCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['red-black-rank'];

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
      {/* Title bar */}
      <div style={{
        padding: '40px 70px 30px',
        borderBottom: `3px solid ${c.line}`,
      }}>
        <h2 style={{
          color: c.ink, fontSize: data.fontSizes?.titleFontSize || 44, fontWeight: 800, margin: 0,
          display: 'inline-block',
          borderBottom: `4px solid ${c.primary}`,
          paddingBottom: 12,
        }}>
          {data.title}
        </h2>
      </div>

      {/* Items */}
      <div style={{
        paddingTop: data.fontSizes?.paddingTop ?? 30,
        paddingBottom: data.fontSizes?.paddingBottom ?? 80,
        paddingLeft: 70, paddingRight: 70,
        flex: 1,
        display: 'flex', flexDirection: 'column' as const,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
      }}>
        {items.map((item, i) => (
          <div key={i} style={{
            display: 'flex', alignItems: 'flex-start', gap: 20,
            marginBottom: gap,
            padding: '20px 0',
            borderBottom: i < items.length - 1 ? `1px solid ${c.line}` : 'none',
          }}>
            <div style={{
              width: 50, height: 50, borderRadius: '50%',
              background: c.primary,
              color: '#fff', fontSize: 24, fontWeight: 700,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0, marginTop: 2,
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
        ))}
      </div>

      {/* Footer */}
      <div style={{
        position: 'absolute', bottom: 0, width: '100%', height: 70,
        background: c.cardBg, borderTop: `2px solid ${c.primary}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ color: c.muted, fontSize: 26 }}>{brand.footer}</span>
      </div>
    </div>
  );
}
