'use client';

import { ListCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['notion-style'];
const tagColors = [
  { bg: '#E8F4F8', color: c.primary },
  { bg: '#DBEDDB', color: c.green },
  { bg: '#FDECC8', color: c.orange },
  { bg: '#E8DEEE', color: c.purple },
  { bg: '#FADEC9', color: '#D9730D' },
  { bg: '#FFE2DD', color: c.accent },
];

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
      {/* Title with toggle triangle */}
      <div style={{
        fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 700, color: c.ink,
        marginBottom: 40, lineHeight: 1.3,
        display: 'flex', alignItems: 'center', gap: 16,
      }}>
        <span style={{ color: c.muted, fontSize: 28 }}>▶</span>
        <span>{data.title}</span>
      </div>

      {/* Divider */}
      <div style={{ height: 1, background: c.line, marginBottom: 30 }} />

      {/* Items as checkbox list */}
      <div style={{
        display: 'flex', flexDirection: 'column', gap, flex: 1,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
      }}>
        {items.map((item, i) => (
          <div key={i} style={{
            display: 'flex', alignItems: 'flex-start', gap: 18,
            background: c.paper, borderRadius: 8, padding: '22px 28px',
            border: `1px solid ${c.line}`,
          }}>
            {/* Checkbox */}
            <div style={{
              width: 32, height: 32, borderRadius: 4,
              border: `2px solid ${c.primary}`,
              background: i === 0 ? c.primary : 'transparent',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0, marginTop: 4,
              fontSize: 18, color: '#fff', fontWeight: 700,
            }}>
              {i === 0 ? '✓' : ''}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{
                fontSize: titleSize, fontWeight: 600, color: c.ink, lineHeight: 1.4,
                display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' as const,
              }}>
                <span>{item.title}</span>
                {/* Property tag */}
                <span style={{
                  background: tagColors[i % tagColors.length].bg,
                  color: tagColors[i % tagColors.length].color,
                  fontSize: 18, fontWeight: 600, padding: '3px 12px',
                  borderRadius: 4,
                }}>
                  {['标签', '重要', '进行中', '参考', '待办', '完成'][i % 6]}
                </span>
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
