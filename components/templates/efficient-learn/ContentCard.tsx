'use client';


import { ContentCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['efficient-learn'];

export default function ContentCard({ data }: { data: ContentCardData }) {
  const brand = useBrand();
  const paragraphs = clampItems(data.paragraphs || [], 8);
  const { titleSize: paraSize, gap } = calcItemScale(paragraphs.length, 4, 28, 28, 24, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      display: 'flex', flexDirection: 'column' as const,
      background: c.bg,
      fontFamily: '"Noto Sans SC", -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif',
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 100,
      paddingLeft: 0,
      paddingRight: 0,
    }}>
      {/* Title with orange underline */}
      <div style={{ padding: '60px 70px 0' }}>
        <h2 style={{
          fontSize: data.fontSizes?.titleFontSize || 46, fontWeight: 800, color: c.ink, margin: 0,
          paddingBottom: 16,
          display: 'inline-block',
        }}>
          {data.title}
        </h2>
        <div style={{
          height: 6, width: 120, borderRadius: 3,
          background: `linear-gradient(90deg, ${c.primary}, ${c.accent})`,
          marginTop: 8,
        }} />
      </div>

      {/* Paragraphs with warm left border */}
      <div style={{ padding: '35px 70px', flex: 1, display: 'flex', flexDirection: 'column' as const, gap, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign) }}>
        {paragraphs.map((p, i) => (
          <div key={i} style={{
            background: c.paper,
            borderLeft: `5px solid ${c.primary}`,
            borderRadius: '0 14px 14px 0',
            padding: '28px 35px',
            marginBottom: gap,
            boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
          }}>
            {/* Study note indicator */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8,
              marginBottom: 10,
            }}>
              <span style={{ fontSize: 20, color: c.primary, fontWeight: 700 }}>
                ✏️ 笔记 {i + 1}
              </span>
            </div>
            <p style={{
              fontSize: paraSize, color: c.ink, lineHeight: 1.8, margin: 0,
              whiteSpace: 'pre-line',
            }}>
              {p}
            </p>
          </div>
        ))}
      </div>

      {/* Footer */}
      <div style={{
        position: 'absolute', bottom: 0, width: '100%', height: 80,
        background: `linear-gradient(90deg, ${c.primary}, ${c.accent})`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ color: '#fff', fontSize: 26 }}>{brand.footer}</span>
      </div>
    </div>
  );
}
