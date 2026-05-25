'use client';

import { ContentCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['sticker-fun'];

const borderColors = [c.primary, c.secondary, c.accent, c.purple, c.yellow];

export default function ContentCard({ data }: { data: ContentCardData }) {
  const brand = useBrand();
  const paragraphs = clampItems(data.paragraphs || [], 8);
  const { titleSize: paraSize, gap } = calcItemScale(paragraphs.length, 4, 40, 28, 32, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      display: 'flex', flexDirection: 'column' as const,
      background: c.bg,
      fontFamily: '"PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif',
      paddingTop: data.fontSizes?.paddingTop ?? 80,
      paddingBottom: data.fontSizes?.paddingBottom ?? 110,
      paddingLeft: 90, paddingRight: 90,
    }}>
      {/* Sparkles */}
      <div style={{ position: 'absolute', top: 50, right: 70, fontSize: 40, opacity: 0.25 }}>★</div>
      <div style={{ position: 'absolute', bottom: 180, left: 50, fontSize: 32, opacity: 0.2 }}>✦</div>

      {/* Title pill */}
      <div style={{
        display: 'inline-block',
        background: c.accent, color: c.paper,
        padding: '22px 46px 22px 40px',
        fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 800,
        letterSpacing: 2, borderRadius: 999,
        marginBottom: 40, zIndex: 1,
        boxShadow: '0 4px 16px rgba(51,154,240,0.25)',
      }}>
        📝 {data.title}
      </div>

      {/* Paragraphs in bubble containers */}
      <div style={{
        fontSize: paraSize, lineHeight: 1.75, color: c.ink, fontWeight: 500,
        flex: 1, display: 'flex', flexDirection: 'column' as const, gap,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
        zIndex: 1,
      }}>
        {paragraphs.map((p, i) => (
          <div key={i} style={{
            background: c.paper,
            border: `3px solid ${borderColors[i % borderColors.length]}`,
            borderRadius: '30% 70% 70% 30% / 30% 30% 70% 70%',
            padding: '24px 36px',
            boxShadow: `0 3px 12px rgba(0,0,0,0.06)`,
          }}>
            {p}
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
