'use client';

import { ContentCardData } from '@/lib/types';

import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

export default function ContentCard({ data }: { data: ContentCardData }) {
  const brand = useBrand();
  const paragraphs = clampItems(data.paragraphs || [], 8);
  const { titleSize: paraSize, gap } = calcItemScale(paragraphs.length, 4, 28, 28, 25, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      display: 'flex', flexDirection: 'column' as const,
      background: '#0a0a1a',
      fontFamily: '"Noto Sans SC", -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif',
      paddingTop: data.fontSizes?.paddingTop ?? 80,
      paddingBottom: data.fontSizes?.paddingBottom ?? 160,
      paddingLeft: 80,
      paddingRight: 80,
    }}>
      {/* Subtle cyber grid overlay */}
      <div style={{
        position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
        backgroundImage: 'linear-gradient(rgba(0,240,255,0.02) 1px, transparent 1px), linear-gradient(90deg, rgba(0,240,255,0.02) 1px, transparent 1px)',
        backgroundSize: '80px 80px',
        pointerEvents: 'none',
      }} />

      <div style={{
        fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 800,
        color: '#00f0ff', marginBottom: 50,
        textShadow: '0 0 20px rgba(0,240,255,0.5), 0 0 40px rgba(0,240,255,0.2)',
      }}>
        {data.title}
      </div>

      <div style={{
        display: 'flex', flexDirection: 'column' as const, gap, flex: 1,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
      }}>
        {paragraphs.map((p, i) => (
          <div key={i} style={{
            background: 'rgba(255,255,255,0.04)', borderRadius: 16,
            padding: '28px 35px', marginBottom: gap,
            borderLeft: '4px solid #00f0ff',
            boxShadow: '-4px 0 20px rgba(0,240,255,0.15), 0 0 10px rgba(0,240,255,0.05)',
          }}>
            <p style={{
              fontSize: paraSize, color: 'rgba(255,255,255,0.85)', lineHeight: 1.7,
              textShadow: '0 0 4px rgba(255,255,255,0.1)',
            }}>
              {p}
            </p>
          </div>
        ))}
      </div>

      <div style={{
        position: 'absolute', bottom: 0, width: '100%', left: 0,
        height: 80, background: 'rgba(0,0,0,0.6)',
        borderTop: '1px solid rgba(0,240,255,0.2)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ color: '#00f0ff', fontSize: 26, textShadow: '0 0 8px rgba(0,240,255,0.3)' }}>{brand.footer}</span>
      </div>
    </div>
  );
}
