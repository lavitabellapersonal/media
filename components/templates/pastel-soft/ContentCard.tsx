'use client';

import { ContentCardData } from '@/lib/types';

import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

export default function ContentCard({ data }: { data: ContentCardData }) {
  const brand = useBrand();
  const paragraphs = clampItems(data.paragraphs || [], 8);
  const { titleSize: paraSize, gap } = calcItemScale(paragraphs.length, 4, 34, 28, 28, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      display: 'flex', flexDirection: 'column' as const,
      background: 'linear-gradient(180deg, #FFF0F5 0%, #F8F0FF 100%)',
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      paddingTop: data.fontSizes?.paddingTop ?? 80,
      paddingBottom: data.fontSizes?.paddingBottom ?? 160,
      paddingLeft: 80,
      paddingRight: 80,
    }}>
      {/* Title with decorative elements */}
      <div style={{
        fontSize: data.fontSizes?.titleFontSize || 52, fontWeight: 800, color: '#4A1942',
        marginBottom: 50, lineHeight: 1.3,
      }}>
        <span style={{ color: '#FF69B4', marginRight: 12 }}>{'★'}</span>
        {data.title}
        <span style={{ color: '#B388FF', marginLeft: 12 }}>{'♥'}</span>
      </div>

      {/* Paragraphs */}
      <div style={{ display: 'flex', flexDirection: 'column', gap, flex: 1, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign) }}>
        {paragraphs.map((p, i) => (
          <div key={i} style={{
            fontSize: paraSize, color: '#4A1942', lineHeight: 1.75, fontWeight: 500,
            background: 'rgba(255, 255, 255, 0.8)',
            borderRadius: 16,
            padding: '20px 28px',
            borderLeft: '5px solid #FF69B4',
            boxShadow: '0 2px 12px rgba(179, 136, 255, 0.08)',
          }}>
            {p}
          </div>
        ))}
      </div>

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 50, right: 80,
        fontSize: 24, color: '#7B5EA7', fontWeight: 600,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
