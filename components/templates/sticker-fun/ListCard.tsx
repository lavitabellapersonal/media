'use client';

import { ListCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['sticker-fun'];

const emojis = ['🔥', '💡', '🎯', '⚡', '🌈', '🚀', '✨', '💎', '🎉', '🍀'];
const bgColors = [c.primaryLight, c.secondaryLight, c.accentLight, '#F3E5F5', '#FFF9C4'];

export default function ListCard({ data }: { data: ListCardData }) {
  const brand = useBrand();
  const items = clampItems(data.items || [], 10);
  const { titleSize, descSize, gap } = calcItemScale(items.length, 5, undefined, undefined, undefined, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg,
      fontFamily: '"PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif',
      paddingTop: data.fontSizes?.paddingTop ?? 80,
      paddingBottom: data.fontSizes?.paddingBottom ?? 110,
      paddingLeft: 90, paddingRight: 90,
      display: 'flex', flexDirection: 'column' as const,
    }}>
      {/* Sparkles */}
      <div style={{ position: 'absolute', top: 40, right: 60, fontSize: 36, opacity: 0.3 }}>✦</div>
      <div style={{ position: 'absolute', bottom: 160, left: 60, fontSize: 28, opacity: 0.25 }}>✧</div>

      {/* Title in bubble */}
      <div style={{
        display: 'inline-block',
        background: c.primary, color: c.paper,
        padding: '22px 46px 22px 40px',
        fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 800,
        letterSpacing: 2, borderRadius: 999,
        marginBottom: 40, zIndex: 1,
        boxShadow: '0 4px 16px rgba(255,107,107,0.25)',
      }}>
        ✨ {data.title}
      </div>

      {/* Items with emoji bullets */}
      <div style={{ flex: 1, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign), display: 'flex', flexDirection: 'column' as const, zIndex: 1 }}>
        {items.map((item, i) => (
          <div key={i} style={{
            display: 'flex', alignItems: 'flex-start', marginBottom: gap,
            fontSize: titleSize, lineHeight: 1.6,
            background: bgColors[i % bgColors.length],
            padding: '16px 24px',
            borderRadius: 20,
          }}>
            <div style={{
              fontSize: 36, marginRight: 16, flexShrink: 0, marginTop: -2,
            }}>
              {emojis[i % emojis.length]}
            </div>
            <div style={{ flex: 1 }}>
              <span style={{ fontWeight: 800, color: c.ink }}>{item.title}</span>
              {item.desc && (
                <span style={{ fontWeight: 500, color: c.muted, fontSize: descSize }}> {item.desc}</span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Brand */}
      <div style={{
        position: 'absolute', right: 90, bottom: 55,
        fontSize: 26, color: c.muted, letterSpacing: 1, fontWeight: 600,
        zIndex: 1,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
