'use client';

import { ContentCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['notion-style'];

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
      paddingLeft: 80,
      paddingRight: 80,
    }}>
      {/* Notion page container */}
      <div style={{
        background: c.paper, borderRadius: 12,
        padding: '50px 50px', border: `1px solid ${c.line}`,
        height: '100%', display: 'flex', flexDirection: 'column',
      }}>
        {/* Breadcrumb */}
        <div style={{
          fontSize: 20, color: c.muted, marginBottom: 24,
          display: 'flex', alignItems: 'center', gap: 8,
        }}>
          <span>📄</span>
          <span>知识库</span>
          <span style={{ color: c.line }}>/</span>
          <span style={{ color: c.ink, fontWeight: 500 }}>正文</span>
        </div>

        {/* Title with toggle */}
        <div style={{
          fontSize: data.fontSizes?.titleFontSize || 44, fontWeight: 700, color: c.ink, lineHeight: 1.3,
          marginBottom: 30, paddingBottom: 20,
          borderBottom: `1px solid ${c.line}`,
          display: 'flex', alignItems: 'center', gap: 14,
        }}>
          <span style={{ color: c.muted, fontSize: 24 }}>▶</span>
          <span>{data.title}</span>
        </div>

        {/* Paragraphs as Notion text blocks */}
        <div style={{
          display: 'flex', flexDirection: 'column', gap, flex: 1,
          justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
        }}>
          {paragraphs.map((p, i) => (
            <div key={i} style={{
              fontSize: paraSize, color: c.ink, lineHeight: 1.8,
              paddingLeft: 20,
              borderLeft: i === 0 ? `3px solid ${c.primary}` : `3px solid transparent`,
              background: i === 0 ? 'rgba(46,170,220,0.04)' : 'transparent',
              padding: i === 0 ? '12px 20px' : '4px 20px',
              borderRadius: i === 0 ? 4 : 0,
            }}>
              {p}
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
