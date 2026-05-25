'use client';

import { ContentCardData } from '@/lib/types';

import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = {
  bg: '#FFF8E7',
  cream: '#F5E6D0',
  amber: '#8B4513',
  olive: '#6B705C',
  orange: '#CC7832',
  red: '#C0392B',
  ink: '#3E2723',
  ink2: '#5D4037',
  paper: '#FFF3DC',
};

export default function ContentCard({ data }: { data: ContentCardData }) {
  const brand = useBrand();
  const paragraphs = clampItems(data.paragraphs || [], 8);
  const { titleSize: paraSize, gap } = calcItemScale(paragraphs.length, 4, 40, 28, 32, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      display: 'flex', flexDirection: 'column' as const,
      background: c.bg, borderRadius: 28,
      fontFamily: 'Georgia, "Noto Serif SC", "Source Han Serif SC", "PingFang SC", serif',
      paddingTop: data.fontSizes?.paddingTop ?? 80,
      paddingBottom: data.fontSizes?.paddingBottom ?? 110,
      paddingLeft: 90,
      paddingRight: 90,
    }}>
      {/* Decorative corner marks - top left */}
      <div style={{ position: 'absolute', top: 30, left: 30 }}>
        <div style={{ width: 40, height: 3, background: c.amber, position: 'absolute', top: 0, left: 0 }} />
        <div style={{ width: 3, height: 40, background: c.amber, position: 'absolute', top: 0, left: 0 }} />
      </div>
      {/* Top right */}
      <div style={{ position: 'absolute', top: 30, right: 30 }}>
        <div style={{ width: 40, height: 3, background: c.amber, position: 'absolute', top: 0, right: 0 }} />
        <div style={{ width: 3, height: 40, background: c.amber, position: 'absolute', top: 0, right: 0 }} />
      </div>
      {/* Bottom left */}
      <div style={{ position: 'absolute', bottom: 30, left: 30 }}>
        <div style={{ width: 40, height: 3, background: c.amber, position: 'absolute', bottom: 0, left: 0 }} />
        <div style={{ width: 3, height: 40, background: c.amber, position: 'absolute', bottom: 0, left: 0 }} />
      </div>
      {/* Bottom right */}
      <div style={{ position: 'absolute', bottom: 30, right: 30 }}>
        <div style={{ width: 40, height: 3, background: c.amber, position: 'absolute', bottom: 0, right: 0 }} />
        <div style={{ width: 3, height: 40, background: c.amber, position: 'absolute', bottom: 0, right: 0 }} />
      </div>

      {/* Title with vintage thick underline */}
      <div style={{ marginBottom: 50 }}>
        <div style={{
          fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 800,
          color: c.ink, letterSpacing: 2, display: 'inline-block',
          paddingBottom: 12,
        }}>
          {data.title}
        </div>
        <div style={{
          height: 6, background: c.amber, borderRadius: 3, marginTop: 4,
          width: '60%',
        }} />
      </div>

      {/* Paragraphs in inset paper areas */}
      <div style={{
        fontSize: paraSize, lineHeight: 1.85, color: c.ink, fontWeight: 500,
        flex: 1, display: 'flex', flexDirection: 'column' as const, gap,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
      }}>
        {paragraphs.map((p, i) => (
          <div key={i} style={{
            background: c.paper,
            padding: '24px 32px',
            borderRadius: 12,
            borderLeft: `4px solid ${c.orange}`,
            boxShadow: 'inset 0 1px 3px rgba(139,69,19,0.08)',
          }}>
            {p}
          </div>
        ))}
      </div>

      {/* Brand */}
      <div style={{
        position: 'absolute', right: 90, bottom: 50,
        fontSize: 24, color: c.olive, letterSpacing: 1, fontWeight: 600,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
