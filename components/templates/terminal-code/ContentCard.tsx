'use client';

import { ContentCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['terminal-code'];
const mono = '"Fira Code", "SF Mono", Menlo, "Courier New", monospace';

export default function ContentCard({ data }: { data: ContentCardData }) {
  const brand = useBrand();
  const paragraphs = clampItems(data.paragraphs || [], 8);
  const { titleSize: paraSize, gap } = calcItemScale(paragraphs.length, 4, 26, 26, 25, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      display: 'flex', flexDirection: 'column' as const,
      background: c.bg,
      fontFamily: '"Noto Sans SC", -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif',
    }}>
      {/* Title bar */}
      <div style={{
        height: 50, background: c.titleBar,
        display: 'flex', alignItems: 'center', padding: '0 20px', gap: 10,
      }}>
        <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#FF5F57' }} />
        <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#FFBD2E' }} />
        <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#28CA41' }} />
        <span style={{ marginLeft: 20, fontFamily: mono, fontSize: 18, color: c.lineNumber }}>content.md</span>
      </div>

      <div style={{
        paddingTop: data.fontSizes?.paddingTop ?? 50,
        paddingBottom: data.fontSizes?.paddingBottom ?? 130,
        paddingLeft: 80, paddingRight: 80,
        flex: 1, display: 'flex', flexDirection: 'column' as const,
      }}>
        <div style={{
          fontFamily: mono, fontSize: data.fontSizes?.titleFontSize || 44, fontWeight: 800,
          color: c.accent, marginBottom: 40,
        }}>
          <span style={{ color: c.purple }}>{'# '}</span>{data.title}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' as const, gap, flex: 1, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign) }}>
          {paragraphs.map((p, i) => (
            <div key={i} style={{
              background: c.paper, borderRadius: 8,
              padding: '24px 30px', marginBottom: gap,
              border: `1px solid ${c.line}`,
              display: 'flex',
            }}>
              <div style={{
                fontFamily: mono, fontSize: 18, color: c.lineNumber,
                width: 40, textAlign: 'right', paddingRight: 16, flexShrink: 0,
                lineHeight: 1.7,
              }}>
                {i + 1}
              </div>
              <p style={{ fontFamily: mono, fontSize: paraSize, color: c.ink, lineHeight: 1.7, flex: 1 }}>
                {p}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div style={{
        position: 'absolute', bottom: 0, width: '100%', left: 0,
        height: 80, background: c.paper, borderTop: `1px solid ${c.line}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ fontFamily: mono, color: c.lineNumber, fontSize: 24 }}>{brand.footer}</span>
      </div>
    </div>
  );
}
