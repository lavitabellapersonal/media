'use client';


import { ContentCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['hand-account'];

export default function ContentCard({ data }: { data: ContentCardData }) {
  const brand = useBrand();
  const paragraphs = clampItems(data.paragraphs || [], 8);
  const { titleSize: paraSize, gap } = calcItemScale(paragraphs.length, 4, 40, 28, 32, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      display: 'flex', flexDirection: 'column' as const,
      background: c.bg, border: `6px solid ${c.orange}`, borderRadius: 28,
      fontFamily: '-apple-system, "PingFang SC", "Microsoft YaHei", sans-serif',
      paddingTop: data.fontSizes?.paddingTop ?? 80,
      paddingBottom: data.fontSizes?.paddingBottom ?? 110,
      paddingLeft: 90,
      paddingRight: 90,
    }}>
      <div style={{
        display: 'inline-block', background: c.orange, color: c.ink,
        padding: '22px 46px 22px 40px', fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 800,
        letterSpacing: 2, borderRadius: '14px 14px 14px 0',
        marginBottom: 50,
      }}>
        {data.title}
      </div>

      <div style={{ fontSize: paraSize, lineHeight: 1.75, color: c.ink, fontWeight: 500, flex: 1, display: 'flex', flexDirection: 'column' as const, gap, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign) }}>
        {paragraphs.map((p, i) => (
          <p key={i} style={{ marginBottom: gap }}>{p}</p>
        ))}
      </div>

      <div style={{
        position: 'absolute', right: 90, bottom: 55,
        fontSize: 26, color: '#999', letterSpacing: 1, fontWeight: 600,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
