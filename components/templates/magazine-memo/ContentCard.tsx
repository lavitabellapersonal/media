'use client';


import { ContentCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['magazine-memo'];

export default function ContentCard({ data }: { data: ContentCardData }) {
  const brand = useBrand();
  const paragraphs = clampItems(data.paragraphs || [], 8);
  const { titleSize: paraSize, gap } = calcItemScale(paragraphs.length, 4, 30, 28, 36, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      display: 'flex', flexDirection: 'column' as const,
      background: c.bg,
      paddingTop: data.fontSizes?.paddingTop ?? 80,
      paddingBottom: data.fontSizes?.paddingBottom ?? 80,
      paddingLeft: 80,
      paddingRight: 80,
      fontFamily: c.serif,
    }}>
      {/* Title with elegant serif styling */}
      <div style={{
        fontSize: data.fontSizes?.titleFontSize || 52, fontWeight: 900, color: c.ink,
        letterSpacing: 3, lineHeight: 1.3, marginBottom: 12,
      }}>
        {data.title}
      </div>
      {/* Red accent line under title */}
      <div style={{
        width: 60, height: 4, background: c.accent, marginBottom: 48,
      }} />

      {/* Paragraphs - magazine column feel */}
      <div style={{ marginTop: 8, flex: 1, display: 'flex', flexDirection: 'column' as const, gap, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign) }}>
        {paragraphs.map((p, i) => (
          <div key={i} style={{
            fontSize: paraSize, color: c.ink, lineHeight: 2.0,
            marginBottom: gap, fontFamily: '"Noto Sans SC", sans-serif',
            letterSpacing: 0.5,
          }}>
            {/* Red drop-cap effect on first paragraph */}
            {i === 0 && p.length > 0 ? (
              <>
                <span style={{
                  fontSize: 64, fontWeight: 900, color: c.accent,
                  float: 'left', lineHeight: 1, marginRight: 12,
                  marginTop: 6, fontFamily: c.serif,
                }}>
                  {p.charAt(0)}
                </span>
                {p.slice(1)}
              </>
            ) : p}
          </div>
        ))}
      </div>

      {/* Thin rule before footer */}
      <div style={{
        position: 'absolute', bottom: 120, left: 80, right: 80,
        height: 1, background: c.line,
      }} />

      {/* Footer */}
      <div style={{
        position: 'absolute', bottom: 60, left: 80, right: 80,
        fontSize: 22, color: c.muted, letterSpacing: 1,
        fontFamily: '"Noto Sans SC", sans-serif',
      }}>
        {brand.footer}
      </div>
    </div>
  );
}
