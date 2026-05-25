'use client';


import { ListCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['course-table'];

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
      {/* Table header row */}
      <div style={{
        background: c.headerBg, height: 120,
        display: 'flex', alignItems: 'center', padding: '0 70px',
      }}>
        <div style={{
          width: 70, fontSize: 28, fontWeight: 700, color: c.headerText, textAlign: 'center',
        }}>
          #
        </div>
        <div style={{
          flex: 1, fontSize: data.fontSizes?.titleFontSize || 38, fontWeight: 700, color: c.headerText, paddingLeft: 20,
        }}>
          📋 {data.title}
        </div>
      </div>

      {/* Table rows */}
      <div style={{ paddingTop: data.fontSizes?.paddingTop ?? 0, paddingBottom: data.fontSizes?.paddingBottom ?? 0, paddingLeft: 70, paddingRight: 70, flex: 1, display: 'flex', flexDirection: 'column' as const, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign) }}>
        {items.map((item, i) => (
          <div key={i} style={{
            display: 'flex', alignItems: 'flex-start',
            background: i % 2 === 0 ? c.rowEven : c.rowOdd,
            borderBottom: `1px solid ${c.line}`,
            borderLeft: `1px solid ${c.line}`,
            borderRight: `1px solid ${c.line}`,
            padding: `${gap}px 0`,
          }}>
            {/* Number cell */}
            <div style={{
              width: 70, flexShrink: 0,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              borderRight: `1px solid ${c.line}`,
              minHeight: 60,
            }}>
              <span style={{
                display: 'inline-flex', width: 44, height: 44,
                background: c.primary, color: '#fff', borderRadius: 8,
                alignItems: 'center', justifyContent: 'center',
                fontSize: 24, fontWeight: 700,
              }}>
                {i + 1}
              </span>
            </div>
            {/* Content cell */}
            <div style={{ flex: 1, padding: '0 25px' }}>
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
        ))}
      </div>

      {/* Footer */}
      <div style={{
        position: 'absolute', bottom: 0, width: '100%', height: 80,
        background: c.headerBg,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ color: c.headerText, fontSize: 26 }}>{brand.footer}</span>
      </div>
    </div>
  );
}
