'use client';

import { ContentCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['aurora-glow'];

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
      {/* Aurora blobs */}
      <div style={{
        position: 'absolute', top: 0, right: -100, width: 500, height: 500,
        borderRadius: '50%', background: `radial-gradient(circle, ${c.glow2}28 0%, transparent 70%)`,
        filter: 'blur(60px)',
      }} />
      <div style={{
        position: 'absolute', bottom: 200, left: -80, width: 400, height: 400,
        borderRadius: '50%', background: `radial-gradient(circle, ${c.glow1}22 0%, transparent 70%)`,
        filter: 'blur(50px)',
      }} />
      <div style={{
        position: 'absolute', top: '50%', left: '50%', width: 350, height: 350,
        borderRadius: '50%', background: `radial-gradient(circle, ${c.glow3}18 0%, transparent 70%)`,
        filter: 'blur(60px)', transform: 'translate(-50%, -50%)',
      }} />

      <div style={{
        fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 800, marginBottom: 50,
        background: `linear-gradient(135deg, ${c.primary}, ${c.accent})`,
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
      }}>
        {data.title}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column' as const, gap, flex: 1, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign) }}>
        {paragraphs.map((p, i) => (
          <div key={i} style={{
            background: c.paper, borderRadius: 18,
            padding: '28px 35px', marginBottom: gap,
            border: `1px solid ${c.line}`,
          }}>
            <p style={{ fontSize: paraSize, color: 'rgba(255,255,255,0.85)', lineHeight: 1.7 }}>
              {p}
            </p>
          </div>
        ))}
      </div>

      <div style={{
        position: 'absolute', bottom: 0, width: '100%', left: 0,
        height: 80, background: 'rgba(0,0,0,0.4)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ color: '#fff', fontSize: 26 }}>{brand.footer}</span>
      </div>
    </div>
  );
}
