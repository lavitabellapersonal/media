'use client';

import { ContentCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['blueprint'];
const mono = '"SF Mono", Menlo, "Courier New", monospace';
const gridBg = `repeating-linear-gradient(0deg, transparent, transparent 39px, ${c.grid} 39px, ${c.grid} 40px), repeating-linear-gradient(90deg, transparent, transparent 39px, ${c.grid} 39px, ${c.grid} 40px)`;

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
      paddingTop: data.fontSizes?.paddingTop ?? 80,
      paddingBottom: data.fontSizes?.paddingBottom ?? 160,
      paddingLeft: 80,
      paddingRight: 80,
    }}>
      {/* Grid overlay */}
      <div style={{ position: 'absolute', inset: 0, backgroundImage: gridBg }} />

      <div style={{
        position: 'relative',
        fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 800, color: c.primary, marginBottom: 50,
      }}>
        {data.title}
        {/* Annotation label */}
        <span style={{
          fontFamily: mono, fontSize: 18, color: c.accent, fontWeight: 700,
          marginLeft: 20, verticalAlign: 'super',
        }}>
          [SPEC]
        </span>
      </div>

      <div style={{ position: 'relative', display: 'flex', flexDirection: 'column' as const, gap, flex: 1, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign) }}>
        {paragraphs.map((p, i) => (
          <div key={i} style={{
            border: `1px dashed ${c.line}`,
            borderRadius: 4, padding: '24px 32px', marginBottom: gap,
            position: 'relative', background: c.primaryLight,
          }}>
            {/* Corner ticks */}
            <div style={{
              position: 'absolute', top: -1, left: -1,
              width: 10, height: 10,
              borderLeft: `2px solid ${c.primary}`, borderTop: `2px solid ${c.primary}`,
            }} />
            <div style={{
              position: 'absolute', bottom: -1, right: -1,
              width: 10, height: 10,
              borderRight: `2px solid ${c.primary}`, borderBottom: `2px solid ${c.primary}`,
            }} />
            <p style={{ fontSize: paraSize, color: 'rgba(255,255,255,0.9)', lineHeight: 1.7 }}>
              {p}
            </p>
          </div>
        ))}
      </div>

      <div style={{
        position: 'absolute', bottom: 0, width: '100%', left: 0,
        height: 80, background: 'rgba(10,36,99,0.9)',
        borderTop: `2px solid ${c.line}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ fontFamily: mono, color: c.primary, fontSize: 24 }}>{brand.footer}</span>
      </div>
    </div>
  );
}
