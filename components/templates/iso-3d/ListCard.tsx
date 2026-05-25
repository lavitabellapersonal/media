'use client';

import { ListCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['iso-3d'];

export default function ListCard({ data }: { data: ListCardData }) {
  const brand = useBrand();
  const items = clampItems(data.items || [], 10);
  const { titleSize, descSize, gap } = calcItemScale(items.length, 5, undefined, undefined, undefined, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: `linear-gradient(160deg, ${c.bg} 0%, ${c.bgEnd} 100%)`,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      paddingTop: data.fontSizes?.paddingTop ?? 80,
      paddingBottom: data.fontSizes?.paddingBottom ?? 160,
      paddingLeft: 60,
      paddingRight: 60,
      display: 'flex', flexDirection: 'column' as const,
    }}>
      {/* Geometric decorations */}
      <div style={{
        position: 'absolute', top: 40, right: 60,
        width: 30, height: 30, borderRadius: '50%',
        background: c.secondary, opacity: 0.3,
      }} />
      <div style={{
        position: 'absolute', bottom: 200, left: 40,
        width: 20, height: 20, background: c.accent, opacity: 0.25,
        transform: 'rotate(45deg)',
      }} />

      {/* Title */}
      <div style={{
        fontSize: data.fontSizes?.titleFontSize || 52, fontWeight: 800, color: '#fff',
        marginBottom: 40, lineHeight: 1.3, paddingLeft: 20,
        borderLeft: `5px solid ${c.primary}`,
      }}>
        {data.title}
      </div>

      {/* Items as floating 3D cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap, marginTop: 10, flex: 1, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign) }}>
        {items.map((item, i) => (
          <div key={i} style={{
            display: 'flex', alignItems: 'flex-start', gap: 20,
            background: c.paper, borderRadius: 16, padding: '22px 28px',
            boxShadow: '0 6px 20px rgba(108,99,255,0.15), 0 2px 8px rgba(0,0,0,0.1)',
            transform: `perspective(800px) rotateY(${i % 2 === 0 ? '-1' : '1'}deg)`,
          }}>
            <div style={{
              width: 48, height: 48, borderRadius: 12,
              background: `linear-gradient(135deg, ${c.primary}, ${c.accent})`,
              color: '#fff',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 24, fontWeight: 900, flexShrink: 0, marginTop: 2,
              fontFamily: 'Arial, sans-serif',
            }}>
              {i + 1}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{
                fontSize: titleSize, fontWeight: 800, color: c.ink, lineHeight: 1.4,
              }}>
                {item.title}
              </div>
              {item.desc && (
                <div style={{
                  fontSize: descSize, color: c.muted, marginTop: 6, lineHeight: 1.6,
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
        position: 'absolute', bottom: 50, right: 60,
        fontSize: 24, color: 'rgba(255,255,255,0.5)', fontWeight: 600,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
