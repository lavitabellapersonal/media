'use client';

import { ListCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['mind-map'];
const branches = [c.branch1, c.branch2, c.branch3, c.branch4, c.branch5, c.branch6];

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
      {/* Title as central topic */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 20, marginBottom: 40,
      }}>
        <div style={{
          width: 18, height: 18, borderRadius: '50%',
          background: c.center, flexShrink: 0,
        }} />
        <div style={{
          fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 800, color: c.ink,
          lineHeight: 1.3,
        }}>
          {data.title}
        </div>
      </div>

      {/* Items as mind-map nodes */}
      <div style={{
        display: 'flex', flexDirection: 'column', gap,
        position: 'relative', flex: 1,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
        paddingLeft: 30,
      }}>
        {/* Vertical connecting line */}
        <div style={{
          position: 'absolute', left: 0, top: 0, bottom: 0,
          width: 4, background: c.center, opacity: 0.15,
          borderRadius: 2,
        }} />

        {items.map((item, i) => {
          const branchColor = branches[i % branches.length];
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'stretch', gap: 0 }}>
              {/* Horizontal branch line */}
              <div style={{
                width: 30, display: 'flex', alignItems: 'center',
              }}>
                <div style={{
                  width: '100%', height: 3, background: branchColor, opacity: 0.5,
                }} />
              </div>

              {/* Node */}
              <div style={{
                flex: 1, background: c.paper, borderRadius: 12,
                padding: '20px 28px',
                borderLeft: `5px solid ${branchColor}`,
                boxShadow: '0 1px 6px rgba(0,0,0,0.05)',
                border: `1px solid ${c.line}`,
                borderLeftWidth: 5,
                borderLeftColor: branchColor,
              }}>
                <div style={{
                  fontSize: titleSize, fontWeight: 700, color: c.ink, lineHeight: 1.4,
                  display: 'flex', alignItems: 'center', gap: 10,
                }}>
                  <div style={{
                    width: 12, height: 12, borderRadius: '50%',
                    background: branchColor, flexShrink: 0,
                  }} />
                  {item.title}
                </div>
                {item.desc && (
                  <div style={{
                    fontSize: descSize, color: c.muted, marginTop: 8, lineHeight: 1.6,
                    paddingLeft: 22,
                  }}>
                    {item.desc}
                  </div>
                )}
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
