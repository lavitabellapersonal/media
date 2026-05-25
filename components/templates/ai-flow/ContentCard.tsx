'use client';

import { ContentCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['ai-flow'];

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
      {/* Title with model badge */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 16, marginBottom: 36,
        paddingBottom: 20, borderBottom: `2px solid ${c.line}`,
      }}>
        <div style={{
          fontSize: data.fontSizes?.titleFontSize || 44, fontWeight: 800,
          color: c.ink, lineHeight: 1.3, flex: 1,
        }}>
          {data.title}
        </div>
        <div style={{
          background: c.primaryLight, color: c.primary,
          fontSize: 18, fontWeight: 700, padding: '6px 16px',
          borderRadius: 16, flexShrink: 0,
          border: `1px solid ${c.primary}30`,
        }}>
          AI Flow
        </div>
      </div>

      {/* Paragraphs as flow data blocks */}
      <div style={{
        display: 'flex', flexDirection: 'column', gap, flex: 1,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
      }}>
        {paragraphs.map((p, i) => (
          <div key={i}>
            <div style={{
              background: c.paper, borderRadius: 12,
              padding: '20px 28px',
              borderLeft: `4px solid ${i % 2 === 0 ? c.primary : c.secondary}`,
              border: `1px solid ${c.line}`,
              borderLeftWidth: 4,
              borderLeftColor: i % 2 === 0 ? c.primary : c.secondary,
            }}>
              {/* Label */}
              <div style={{
                fontSize: 18, fontWeight: 700,
                color: i % 2 === 0 ? c.primary : c.secondary,
                marginBottom: 8, textTransform: 'uppercase' as const,
              }}>
                {i % 2 === 0 ? '数据节点' : '处理节点'} {Math.floor(i / 2) + 1}
              </div>
              <div style={{
                fontSize: paraSize, color: c.ink, lineHeight: 1.8,
              }}>
                {p}
              </div>
            </div>

            {/* Arrow connector between paragraphs */}
            {i < paragraphs.length - 1 && (
              <div style={{
                display: 'flex', justifyContent: 'center', padding: '4px 0',
              }}>
                <div style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'center',
                }}>
                  <div style={{ width: 2, height: 8, background: c.primary, opacity: 0.2 }} />
                  <div style={{
                    width: 0, height: 0,
                    borderLeft: '6px solid transparent',
                    borderRight: '6px solid transparent',
                    borderTop: `8px solid ${c.primary}`,
                    opacity: 0.2,
                  }} />
                </div>
              </div>
            )}
          </div>
        ))}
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
