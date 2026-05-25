'use client';


import { ContentCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['study-handbook'];

const dividerColors = [c.primary, c.green, c.blue, c.yellow];

export default function ContentCard({ data }: { data: ContentCardData }) {
  const brand = useBrand();
  const paragraphs = clampItems(data.paragraphs || [], 8);
  const { titleSize: paraSize, gap } = calcItemScale(paragraphs.length, 4, 30, 28, 24, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      display: 'flex', flexDirection: 'column' as const,
      background: c.bg,
      fontFamily: '"Noto Sans SC", -apple-system, "PingFang SC", sans-serif',
    }}>
      {/* Notebook lines background */}
      {Array.from({ length: 28 }).map((_, i) => (
        <div key={i} style={{
          position: 'absolute', top: 180 + i * 44, left: 60, right: 60,
          height: 1, background: c.line, opacity: 0.4,
        }} />
      ))}

      {/* Title with marker highlight */}
      <div style={{
        paddingTop: data.fontSizes?.paddingTop ?? 60, paddingBottom: data.fontSizes?.paddingBottom ?? 0, paddingLeft: 80, paddingRight: 80, position: 'relative',
      }}>
        <div style={{ display: 'inline-block', position: 'relative' }}>
          <div style={{
            position: 'absolute', bottom: 4, left: -6, right: -6,
            height: '40%', background: c.marker, opacity: 0.6, borderRadius: 4,
          }} />
          <span style={{
            fontSize: data.fontSizes?.titleFontSize || 50, fontWeight: 900, color: c.ink,
            position: 'relative', letterSpacing: 2,
          }}>
            {data.title}
          </span>
        </div>
      </div>

      {/* Paragraphs on lined paper */}
      <div style={{ padding: '40px 80px 0', flex: 1, display: 'flex', flexDirection: 'column' as const, gap, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign) }}>
        {paragraphs.map((p, i) => (
          <div key={i}>
            {/* Colorful section divider */}
            {i > 0 && (
              <div style={{
                display: 'flex', alignItems: 'center', gap: 12,
                margin: `${gap}px 0`,
              }}>
                <div style={{
                  width: 28, height: 4, borderRadius: 2,
                  background: dividerColors[i % dividerColors.length],
                }} />
                <div style={{
                  width: 16, height: 4, borderRadius: 2,
                  background: dividerColors[i % dividerColors.length], opacity: 0.5,
                }} />
                <div style={{
                  width: 8, height: 4, borderRadius: 2,
                  background: dividerColors[i % dividerColors.length], opacity: 0.3,
                }} />
              </div>
            )}
            <div style={{
              fontSize: paraSize, color: c.ink, lineHeight: 2.0,
              marginBottom: 20, position: 'relative',
            }}>
              {p}
            </div>
          </div>
        ))}
      </div>

      {/* Decorative washi tape at bottom right */}
      <div style={{
        position: 'absolute', bottom: 100, right: -10,
        width: 160, height: 32, background: c.greenLight,
        transform: 'rotate(-8deg)', opacity: 0.7, borderRadius: 2,
      }} />

      {/* Footer */}
      <div style={{
        position: 'absolute', bottom: 50, left: 80, right: 80,
        fontSize: 22, color: c.muted, textAlign: 'center',
      }}>
        {brand.footer}
      </div>
    </div>
  );
}
