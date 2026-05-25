'use client';

import { ContentCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['infographic'];

export default function ContentCard({ data }: { data: ContentCardData }) {
  const brand = useBrand();
  const paragraphs = clampItems(data.paragraphs || [], 8);
  const { titleSize: paraSize, gap } = calcItemScale(paragraphs.length, 4, 30, 28, 28, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      display: 'flex', flexDirection: 'column' as const,
      background: c.bg,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      paddingTop: data.fontSizes?.paddingTop ?? 80,
      paddingBottom: data.fontSizes?.paddingBottom ?? 160,
      paddingLeft: 60,
      paddingRight: 60,
    }}>
      {/* White card container */}
      <div style={{
        background: c.paper, borderRadius: 16,
        padding: '50px 50px', boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
        height: '100%', display: 'flex', flexDirection: 'column',
        border: `1px solid ${c.line}`,
      }}>
        {/* Title with accent bar */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 16, marginBottom: 36,
          paddingBottom: 20, borderBottom: `2px solid ${c.line}`,
        }}>
          <div style={{
            width: 6, height: 40, borderRadius: 3,
            background: c.accent,
          }} />
          <div style={{
            fontSize: data.fontSizes?.titleFontSize || 44, fontWeight: 800,
            color: c.ink, lineHeight: 1.3,
          }}>
            {data.title}
          </div>
        </div>

        {/* Paragraphs with icon badges */}
        <div style={{
          display: 'flex', flexDirection: 'column', gap, flex: 1,
          justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
        }}>
          {paragraphs.map((p, i) => (
            <div key={i} style={{
              display: 'flex', alignItems: 'flex-start', gap: 18,
            }}>
              {/* Numbered circle badge */}
              <div style={{
                width: 40, height: 40, borderRadius: '50%',
                background: `${c.accent}15`, border: `2px solid ${c.accent}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 20, fontWeight: 800, color: c.accent,
                flexShrink: 0, marginTop: 4,
                fontFamily: 'Arial, sans-serif',
              }}>
                {i + 1}
              </div>
              <div style={{
                fontSize: paraSize, color: c.ink, lineHeight: 1.8,
                flex: 1,
              }}>
                {p}
              </div>
            </div>
          ))}
        </div>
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
