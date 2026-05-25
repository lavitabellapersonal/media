'use client';
import { ContentCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['checklist-planner'];

const timelineColors = [c.primary, c.green, c.yellow, c.red];

export default function ContentCard({ data }: { data: ContentCardData }) {
  const brand = useBrand();
  const paragraphs = clampItems(data.paragraphs || [], 8);
  const { titleSize: paraSize, gap } = calcItemScale(paragraphs.length, 4, 30, 28, 24, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      display: 'flex', flexDirection: 'column' as const,
      background: c.bg,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
    }}>
      {/* Title with blue underline marker */}
      <div style={{
        paddingTop: data.fontSizes?.paddingTop ?? 60,
        paddingBottom: data.fontSizes?.paddingBottom ?? 0,
        paddingLeft: 80, paddingRight: 80, position: 'relative',
      }}>
        <div style={{ display: 'inline-block', position: 'relative' }}>
          <div style={{
            position: 'absolute', bottom: 2, left: -6, right: -6,
            height: 8, background: c.primaryLight, borderRadius: 4,
          }} />
          <span style={{
            fontSize: data.fontSizes?.titleFontSize || 50, fontWeight: 900, color: c.ink,
            position: 'relative', letterSpacing: 2,
          }}>
            {data.title}
          </span>
        </div>
      </div>

      {/* Paragraphs with timeline left border */}
      <div style={{
        padding: '40px 80px 0', flex: 1, display: 'flex',
        flexDirection: 'column' as const, gap,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
      }}>
        {paragraphs.map((p, i) => {
          const color = timelineColors[i % timelineColors.length];
          return (
            <div key={i} style={{
              display: 'flex', alignItems: 'stretch', gap: 24,
            }}>
              {/* Timeline element */}
              <div style={{
                display: 'flex', flexDirection: 'column' as const,
                alignItems: 'center', flexShrink: 0, width: 20,
              }}>
                {/* Dot */}
                <div style={{
                  width: 16, height: 16, borderRadius: '50%',
                  background: color, flexShrink: 0, marginTop: 8,
                }} />
                {/* Line */}
                {i < paragraphs.length - 1 && (
                  <div style={{
                    width: 2, flex: 1, background: c.line, marginTop: 4,
                  }} />
                )}
              </div>
              {/* Content with left border */}
              <div style={{
                flex: 1, borderLeft: `3px solid ${color}`,
                paddingLeft: 20, paddingBottom: 16,
              }}>
                <div style={{
                  fontSize: paraSize, color: c.ink, lineHeight: 2.0,
                }}>
                  {p}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <div style={{
        position: 'absolute', bottom: 50, left: 80, right: 80,
        fontSize: 22, color: c.muted, textAlign: 'center',
      }}>
        {brand.footer}
      </div>
    </div>
  );
}
