'use client';


import { ContentCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['course-table'];

export default function ContentCard({ data }: { data: ContentCardData }) {
  const brand = useBrand();
  const paragraphs = clampItems(data.paragraphs || [], 8);
  const { titleSize: paraSize, gap } = calcItemScale(paragraphs.length, 4, 28, 28, 25, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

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
      {/* Title bar */}
      <div style={{
        background: c.headerBg, padding: '40px 70px',
        display: 'flex', alignItems: 'center', gap: 16,
      }}>
        <span style={{ fontSize: 36, }}>📝</span>
        <h2 style={{
          fontSize: data.fontSizes?.titleFontSize || 42, fontWeight: 800, color: c.headerText, margin: 0,
        }}>
          {data.title}
        </h2>
      </div>

      {/* Class notes style divider */}
      <div style={{
        height: 4, background: c.accent, margin: '0',
      }} />

      {/* Paragraphs as class notes */}
      <div style={{ padding: '40px 70px', flex: 1, display: 'flex', flexDirection: 'column' as const, gap, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign) }}>
        {paragraphs.map((p, i) => (
          <div key={i} style={{
            background: c.paper,
            borderLeft: `5px solid ${c.primary}`,
            borderRadius: '0 12px 12px 0',
            padding: '28px 35px',
            marginBottom: gap,
            boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
            position: 'relative',
          }}>
            {/* Note number indicator */}
            <div style={{
              position: 'absolute', top: -12, left: -5,
              background: c.primary, color: '#fff',
              fontSize: 18, fontWeight: 700,
              padding: '2px 12px', borderRadius: '0 8px 8px 0',
            }}>
              NOTE {i + 1}
            </div>
            <p style={{
              fontSize: paraSize, color: c.ink, lineHeight: 1.8, margin: '8px 0 0',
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
        background: c.headerBg,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ color: c.headerText, fontSize: 26 }}>{brand.footer}</span>
      </div>
    </div>
  );
}
