'use client';

import { ListCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['ink-wash'];

export default function ListCard({ data }: { data: ListCardData }) {
  const brand = useBrand();
  const items = clampItems(data.items || [], 10);
  const { titleSize, descSize, gap } = calcItemScale(items.length, 5, undefined, undefined, undefined, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.paper,
      fontFamily: '"Noto Serif SC", "Source Han Serif SC", Georgia, serif',
      paddingTop: data.fontSizes?.paddingTop ?? 80,
      paddingBottom: data.fontSizes?.paddingBottom ?? 160,
      paddingLeft: 80,
      paddingRight: 80,
      display: 'flex', flexDirection: 'column' as const,
    }}>
      {/* Ink brush stroke top */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: 6,
        background: 'linear-gradient(90deg, transparent 0%, rgba(44,44,44,0.4) 30%, rgba(44,44,44,0.7) 50%, rgba(44,44,44,0.4) 70%, transparent 100%)',
      }} />

      {/* Title */}
      <div style={{
        fontSize: data.fontSizes?.titleFontSize || 52, fontWeight: 800, color: c.ink,
        marginBottom: 50, lineHeight: 1.4,
        letterSpacing: 4,
      }}>
        {data.title}
      </div>

      {/* Items */}
      <div style={{ display: 'flex', flexDirection: 'column', gap, marginTop: 20, flex: 1, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign) }}>
        {items.map((item, i) => (
          <div key={i} style={{
            display: 'flex', alignItems: 'flex-start', gap: 20,
          }}>
            <div style={{
              width: 12, height: 12, borderRadius: '50%',
              background: c.ink, flexShrink: 0, marginTop: 16,
            }} />
            <div style={{ flex: 1 }}>
              <div style={{
                fontSize: titleSize, fontWeight: 700, color: c.ink, lineHeight: 1.5,
                letterSpacing: 2,
              }}>
                {item.title}
              </div>
              {item.desc && (
                <div style={{
                  fontSize: descSize, color: c.muted, marginTop: 8, lineHeight: 1.8,
                }}>
                  {item.desc}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Red seal stamp */}
      <div style={{
        position: 'absolute', bottom: 100, right: 80,
        width: 64, height: 64, background: c.accent,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        transform: 'rotate(-5deg)',
      }}>
        <span style={{ color: '#fff', fontSize: 22, fontWeight: 900 }}>印</span>
      </div>

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 50, left: 80,
        fontSize: 24, color: c.muted, fontWeight: 600, letterSpacing: 2,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
