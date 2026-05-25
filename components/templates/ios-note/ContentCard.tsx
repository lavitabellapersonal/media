'use client';


import { ContentCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['ios-note'];

export default function ContentCard({ data }: { data: ContentCardData }) {
  const brand = useBrand();
  const paragraphs = clampItems(data.paragraphs || [], 8);
  const { titleSize: paraSize, gap } = calcItemScale(paragraphs.length, 4, 32, 28, 30, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      display: 'flex', flexDirection: 'column',
    }}>
      {/* Nav Bar */}
      <div style={{
        height: 96, background: c.navBar,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ fontSize: 36, fontWeight: 700, color: '#fff', letterSpacing: 2 }}>
          备忘录
        </span>
      </div>

      {/* Content */}
      <div style={{ paddingTop: data.fontSizes?.paddingTop ?? 60, paddingBottom: data.fontSizes?.paddingBottom ?? 120, paddingLeft: 80, paddingRight: 80 }}>
        {/* Section title */}
        <div style={{
          fontSize: data.fontSizes?.titleFontSize || 52, fontWeight: 800, color: c.ink,
          marginBottom: 40, lineHeight: 1.3,
        }}>
          {data.title}
        </div>

        {/* Divider */}
        <div style={{
          height: 1, background: c.line, marginBottom: 40,
        }} />

        {/* Paragraphs */}
        <div style={{
          background: c.sectionBg, borderRadius: 16, padding: '40px 36px',
        }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap, flex: 1, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign) }}>
            {paragraphs.map((p, i) => (
              <div key={i} style={{
                fontSize: paraSize, color: c.ink, lineHeight: 1.85,
                fontWeight: 500,
              }}>
                {p}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 30, right: 80,
        fontSize: 24, color: c.muted, fontWeight: 600,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
