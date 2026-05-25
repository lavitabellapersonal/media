'use client';

import { ContentCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['mind-map'];
const branches = [c.branch1, c.branch2, c.branch3, c.branch4, c.branch5, c.branch6];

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
      {/* Title node */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 16, marginBottom: 40,
      }}>
        <div style={{
          width: 52, height: 52, borderRadius: '50%',
          background: c.center, display: 'flex',
          alignItems: 'center', justifyContent: 'center',
          fontSize: 24, color: '#fff', fontWeight: 800,
        }}>
          📖
        </div>
        <div style={{
          fontSize: data.fontSizes?.titleFontSize || 44, fontWeight: 800,
          color: c.ink, lineHeight: 1.3,
        }}>
          {data.title}
        </div>
      </div>

      {/* Paragraphs as leaf nodes */}
      <div style={{
        display: 'flex', flexDirection: 'column', gap, flex: 1,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
        paddingLeft: 26,
        position: 'relative',
      }}>
        {/* Vertical line */}
        <div style={{
          position: 'absolute', left: 0, top: 0, bottom: 0,
          width: 3, background: c.center, opacity: 0.15,
        }} />

        {paragraphs.map((p, i) => {
          const branchColor = branches[i % branches.length];
          return (
            <div key={i} style={{
              display: 'flex', alignItems: 'flex-start', gap: 0,
            }}>
              {/* Branch connector */}
              <div style={{
                width: 26, height: 3, background: branchColor,
                opacity: 0.4, marginTop: 18, flexShrink: 0,
              }} />
              <div style={{
                fontSize: paraSize, color: c.ink, lineHeight: 1.8,
                border: `1px solid ${c.nodeStroke}`,
                borderLeft: `4px solid ${branchColor}`,
                borderRadius: '0 10px 10px 0',
                padding: '16px 24px',
                background: c.paper,
                flex: 1,
              }}>
                {p}
              </div>
            </div>
          );
        })}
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
