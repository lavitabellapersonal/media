'use client';

import { ContentCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['biz-report'];

export default function ContentCard({ data }: { data: ContentCardData }) {
  const brand = useBrand();
  const paragraphs = clampItems(data.paragraphs || [], 8);
  const { titleSize: paraSize, gap } = calcItemScale(paragraphs.length, 4, 34, 28, 30, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      display: 'flex', flexDirection: 'column' as const,
      background: c.bg,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      paddingTop: data.fontSizes?.paddingTop ?? 80,
      paddingBottom: data.fontSizes?.paddingBottom ?? 120,
      paddingLeft: 80,
      paddingRight: 80,
    }}>
      {/* Title with blue underline accent */}
      <div style={{ marginBottom: 44 }}>
        <div style={{
          fontSize: data.fontSizes?.titleFontSize || 52, fontWeight: 800, color: c.ink,
          lineHeight: 1.3,
        }}>
          {data.title}
        </div>
        <div style={{
          width: 80, height: 4, background: c.primary,
          borderRadius: 2, marginTop: 16,
        }} />
      </div>

      {/* Paragraphs */}
      <div style={{ display: 'flex', flexDirection: 'column', gap, flex: 1, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign) }}>
        {paragraphs.map((p, i) => (
          <div key={i}>
            <div style={{
              fontSize: paraSize, color: c.ink, lineHeight: 1.9,
              fontWeight: 400,
            }}>
              {p}
            </div>
            {/* Gray section divider */}
            {i < paragraphs.length - 1 && (
              <div style={{
                height: 1, background: c.line, marginTop: gap,
              }} />
            )}
          </div>
        ))}
      </div>

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 40, right: 80,
        fontSize: 24, color: c.muted, fontWeight: 600,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
