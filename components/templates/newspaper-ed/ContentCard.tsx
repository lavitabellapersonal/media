'use client';

import { ContentCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['newspaper-ed'];

export default function ContentCard({ data }: { data: ContentCardData }) {
  const brand = useBrand();
  const paragraphs = clampItems(data.paragraphs || [], 8);
  const { titleSize: paraSize, gap } = calcItemScale(paragraphs.length, 4, 34, 28, 28, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      display: 'flex', flexDirection: 'column' as const,
      background: c.paper,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      paddingTop: data.fontSizes?.paddingTop ?? 80,
      paddingBottom: data.fontSizes?.paddingBottom ?? 160,
      paddingLeft: 80,
      paddingRight: 80,
    }}>
      {/* Title with thick/thin rules */}
      <div style={{ marginBottom: 40 }}>
        <div style={{ height: 3, background: c.ink, marginBottom: 6 }} />
        <div style={{ height: 1, background: c.ink, marginBottom: 20 }} />
        <div style={{
          fontSize: data.fontSizes?.titleFontSize || 50, fontWeight: 900, color: c.ink,
          lineHeight: 1.3,
          fontFamily: '"Noto Serif SC", Georgia, "Times New Roman", serif',
        }}>
          {data.title}
        </div>
        <div style={{ height: 1, background: c.ink, marginTop: 20 }} />
      </div>

      {/* Paragraphs with pull-quote style */}
      <div style={{ display: 'flex', flexDirection: 'column', gap, flex: 1, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign) }}>
        {paragraphs.map((p, i) => (
          <div key={i} style={{
            fontSize: paraSize, color: c.ink, lineHeight: 1.8, fontWeight: 400,
            position: 'relative',
            paddingLeft: i === 0 ? 50 : 0,
          }}>
            {/* Large quotation mark on first paragraph */}
            {i === 0 && (
              <span style={{
                position: 'absolute', left: 0, top: -20,
                fontSize: 80, color: c.accent, fontWeight: 900,
                fontFamily: 'Georgia, serif', lineHeight: 1,
              }}>
                &ldquo;
              </span>
            )}
            {p}
          </div>
        ))}
      </div>

      {/* Column divider accent */}
      <div style={{
        position: 'absolute', left: 540, top: 200, bottom: 200,
        width: 1, background: c.lineLight, opacity: 0.3,
      }} />

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 50, right: 80,
        fontSize: 22, color: c.muted, fontWeight: 700,
        fontFamily: '"Noto Serif SC", Georgia, serif',
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
