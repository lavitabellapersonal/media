'use client';

import { ContentCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['iso-3d'];

export default function ContentCard({ data }: { data: ContentCardData }) {
  const brand = useBrand();
  const paragraphs = clampItems(data.paragraphs || [], 8);
  const { titleSize: paraSize, gap } = calcItemScale(paragraphs.length, 4, 34, 28, 28, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      display: 'flex', flexDirection: 'column' as const,
      background: `linear-gradient(160deg, ${c.bg} 0%, ${c.bgEnd} 100%)`,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      paddingTop: data.fontSizes?.paddingTop ?? 80,
      paddingBottom: data.fontSizes?.paddingBottom ?? 160,
      paddingLeft: 60,
      paddingRight: 60,
    }}>
      {/* Geometric decorations */}
      <div style={{
        position: 'absolute', top: 60, right: 80,
        width: 36, height: 36, borderRadius: '50%',
        background: c.accent, opacity: 0.2,
      }} />
      <div style={{
        position: 'absolute', bottom: 220, right: 50,
        width: 20, height: 20, background: c.secondary, opacity: 0.3,
        transform: 'rotate(45deg)',
      }} />

      {/* Title */}
      <div style={{
        fontSize: data.fontSizes?.titleFontSize || 52, fontWeight: 800, color: c.primary,
        marginBottom: 40, lineHeight: 1.3,
        background: c.paper, borderRadius: 16, padding: '24px 32px',
        boxShadow: '0 6px 20px rgba(108,99,255,0.15), 0 2px 8px rgba(0,0,0,0.1)',
        transform: 'perspective(1000px) rotateY(-1deg)',
      }}>
        {data.title}
      </div>

      {/* Paragraphs in 3D panel */}
      <div style={{
        background: c.paper, borderRadius: 20, padding: '36px 40px',
        boxShadow: '0 10px 30px rgba(108,99,255,0.2), 0 4px 12px rgba(0,0,0,0.15)',
        transform: 'perspective(1000px) rotateY(-2deg)',
        flex: 1, display: 'flex', flexDirection: 'column',
      }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap, flex: 1, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign) }}>
          {paragraphs.map((p, i) => (
            <div key={i} style={{
              fontSize: paraSize, color: c.ink, lineHeight: 1.75, fontWeight: 500,
            }}>
              {p}
            </div>
          ))}
        </div>
      </div>

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 50, right: 60,
        fontSize: 24, color: 'rgba(255,255,255,0.5)', fontWeight: 600,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
