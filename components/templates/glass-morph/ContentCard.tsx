'use client';

import { ContentCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['glass-morph'];

export default function ContentCard({ data }: { data: ContentCardData }) {
  const brand = useBrand();
  const paragraphs = clampItems(data.paragraphs || [], 8);
  const { titleSize: paraSize, gap } = calcItemScale(paragraphs.length, 4, 28, 28, 25, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      display: 'flex', flexDirection: 'column' as const,
      background: `linear-gradient(160deg, ${c.bg} 0%, ${c.bgEnd} 100%)`,
      fontFamily: '"Noto Sans SC", -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif',
      paddingTop: data.fontSizes?.paddingTop ?? 80,
      paddingBottom: data.fontSizes?.paddingBottom ?? 160,
      paddingLeft: 80,
      paddingRight: 80,
    }}>
      {/* Glow orbs */}
      <div style={{
        position: 'absolute', top: 100, right: -100, width: 350, height: 350,
        borderRadius: '50%', background: 'rgba(56,189,248,0.1)', filter: 'blur(80px)',
      }} />
      <div style={{
        position: 'absolute', bottom: 200, left: -80, width: 300, height: 300,
        borderRadius: '50%', background: 'rgba(167,139,250,0.12)', filter: 'blur(60px)',
      }} />

      <div style={{
        fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 800, color: '#fff', marginBottom: 50,
        textShadow: '0 0 30px rgba(167,139,250,0.4)',
      }}>
        {data.title}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column' as const, gap, flex: 1, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign) }}>
        {paragraphs.map((p, i) => (
          <div key={i} style={{
            background: c.paper, border: `1px solid ${c.paperBorder}`,
            backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)',
            borderRadius: 20, padding: '28px 35px', marginBottom: gap,
            boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
          }}>
            <p style={{ fontSize: paraSize, color: 'rgba(255,255,255,0.85)', lineHeight: 1.7 }}>
              {p}
            </p>
          </div>
        ))}
      </div>

      <div style={{
        position: 'absolute', bottom: 0, width: '100%', left: 0,
        height: 80, background: 'rgba(0,0,0,0.3)',
        backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ color: '#fff', fontSize: 26 }}>{brand.footer}</span>
      </div>
    </div>
  );
}
