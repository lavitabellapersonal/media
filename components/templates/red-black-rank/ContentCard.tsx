'use client';
import { ContentCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['red-black-rank'];

export default function ContentCard({ data }: { data: ContentCardData }) {
  const brand = useBrand();
  const paragraphs = clampItems(data.paragraphs || [], 8);
  const { titleSize: paraSize, gap } = calcItemScale(paragraphs.length, 4, 28, 28, 25, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      display: 'flex', flexDirection: 'column' as const,
      background: c.bg,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      paddingTop: data.fontSizes?.paddingTop ?? 80,
      paddingBottom: data.fontSizes?.paddingBottom ?? 120,
      paddingLeft: 70,
      paddingRight: 70,
    }}>
      {/* Title with gold accent */}
      <div style={{
        fontSize: data.fontSizes?.titleFontSize || 46, fontWeight: 800, color: c.ink,
        marginBottom: 40,
        display: 'flex', alignItems: 'center', gap: 16,
      }}>
        <div style={{
          width: 6, height: 40, background: c.gold, borderRadius: 3, flexShrink: 0,
        }} />
        <span>{data.title}</span>
      </div>

      {/* Paragraphs */}
      <div style={{
        display: 'flex', flexDirection: 'column' as const, gap,
        flex: 1,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
      }}>
        {paragraphs.map((p, i) => (
          <div key={i} style={{
            background: c.paper, borderRadius: 16,
            padding: '28px 32px',
            borderLeft: `3px solid ${c.gold}`,
          }}>
            <p style={{
              fontSize: paraSize, color: 'rgba(255,255,255,0.85)', lineHeight: 1.8, margin: 0,
            }}>
              {p}
            </p>
          </div>
        ))}
      </div>

      {/* Footer */}
      <div style={{
        position: 'absolute', bottom: 0, width: '100%', left: 0,
        height: 70, background: c.cardBg, borderTop: `2px solid ${c.primary}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ color: c.muted, fontSize: 26 }}>{brand.footer}</span>
      </div>
    </div>
  );
}
