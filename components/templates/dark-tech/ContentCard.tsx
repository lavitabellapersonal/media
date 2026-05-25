'use client';


import { ContentCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['dark-tech'];

export default function ContentCard({ data }: { data: ContentCardData }) {
  const brand = useBrand();
  const paragraphs = clampItems(data.paragraphs || [], 8);
  const { titleSize: paraSize, gap } = calcItemScale(paragraphs.length, 4, 28, 28, 25, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      display: 'flex', flexDirection: 'column' as const,
      background: `linear-gradient(160deg, ${c.bg} 0%, ${c.bgMid} 50%, ${c.bgDeep} 100%)`,
      fontFamily: '"Noto Sans SC", -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif',
      paddingTop: data.fontSizes?.paddingTop ?? 80,
      paddingBottom: data.fontSizes?.paddingBottom ?? 160,
      paddingLeft: 80,
      paddingRight: 80,
    }}>
      <div style={{
        fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 800, color: c.yellow, marginBottom: 50,
      }}>
        {data.title}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column' as const, gap, flex: 1, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign) }}>
        {paragraphs.map((p, i) => (
          <div key={i} style={{
            background: 'rgba(255,255,255,0.06)', borderRadius: 20,
            padding: '28px 35px', marginBottom: gap,
          }}>
            <p style={{ fontSize: paraSize, color: 'rgba(255,255,255,0.85)', lineHeight: 1.7 }}>
              {p}
            </p>
          </div>
        ))}
      </div>

      <div style={{
        position: 'absolute', bottom: 0, width: '100%', left: 0,
        height: 80, background: 'rgba(0,0,0,0.3)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ color: '#fff', fontSize: 26 }}>{brand.footer}</span>
      </div>
    </div>
  );
}
