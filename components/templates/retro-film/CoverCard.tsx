'use client';

import { CoverCardData } from '@/lib/types';

import { calcTitleFontSize } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = {
  bg: '#FFF8E7',
  cream: '#F5E6D0',
  amber: '#8B4513',
  olive: '#6B705C',
  orange: '#CC7832',
  red: '#C0392B',
  ink: '#3E2723',
  ink2: '#5D4037',
};

export default function CoverCard({ data }: { data: CoverCardData }) {
  const brand = useBrand();
  const mainSize = calcTitleFontSize(data.titleMain || '', 48, 820, data.fontSizes?.titleFontSize);
  const accentSize = calcTitleFontSize(data.titleAccent || '', 96, 820, data.fontSizes?.titleFontSize);

  // Film sprocket holes
  const sprocketHoles = Array.from({ length: 18 }, (_, i) => i);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg, borderRadius: 28,
      fontFamily: 'Georgia, "Noto Serif SC", "Source Han Serif SC", "PingFang SC", serif',
      display: 'flex', flexDirection: 'column', alignItems: 'flex-start',
      justifyContent: 'center',
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 110,
      paddingLeft: 120,
      paddingRight: 90,
    }}>
      {/* Vignette overlay */}
      <div style={{
        position: 'absolute', inset: 0, pointerEvents: 'none',
        background: 'radial-gradient(ellipse at center, transparent 50%, rgba(62,39,35,0.15) 100%)',
        borderRadius: 28,
      }} />

      {/* Film sprocket holes - left edge */}
      <div style={{
        position: 'absolute', left: 18, top: 40, bottom: 40,
        display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
        alignItems: 'center', width: 40,
      }}>
        {sprocketHoles.map((i) => (
          <div key={i} style={{
            width: 22, height: 22, borderRadius: '50%',
            background: 'rgba(62,39,35,0.2)',
            border: '2px solid rgba(62,39,35,0.3)',
          }} />
        ))}
      </div>

      {/* Film strip border left */}
      <div style={{
        position: 'absolute', left: 55, top: 0, bottom: 0, width: 4,
        background: 'rgba(139,69,19,0.25)',
      }} />

      {/* Badge - film date stamp style */}
      {data.badge && (
        <div style={{
          position: 'absolute', top: 50, right: 60,
          fontSize: 24, fontWeight: 700, color: c.orange,
          letterSpacing: 3, textTransform: 'uppercase' as const,
          border: `2px solid ${c.orange}`,
          padding: '8px 20px',
          borderRadius: 4,
          fontFamily: '"Courier New", Courier, monospace',
        }}>
          {data.badge}
        </div>
      )}

      {/* Title bar */}
      <div style={{
        display: 'inline-block', background: c.amber, color: c.bg,
        padding: '20px 44px 20px 38px', fontSize: mainSize, fontWeight: 800,
        letterSpacing: 2, borderRadius: '12px 12px 12px 0',
        marginBottom: 60,
      }}>
        {data.titleMain}
      </div>

      {/* Big accent title */}
      <div style={{
        fontSize: accentSize, fontWeight: 900, lineHeight: 1.3, color: c.ink, letterSpacing: 2,
        maxWidth: 820, wordBreak: 'break-all' as const,
      }}>
        {data.titleAccent && (
          <>
            {data.titleAccent.split('\n').map((line, i) => (
              <div key={i}>
                {line.startsWith('[hl]') ? (
                  <span style={{
                    display: 'inline-block', background: c.orange, color: c.bg,
                    padding: '6px 22px', borderRadius: 4, fontSize: accentSize,
                  }}>
                    {line.replace('[hl]', '')}
                  </span>
                ) : line}
              </div>
            ))}
          </>
        )}
      </div>

      {/* Subtitle */}
      {data.subtitle && (
        <div style={{
          fontSize: data.fontSizes?.bodyFontSize || 42, color: c.ink2, marginTop: 50, fontWeight: 600,
          fontStyle: 'italic',
        }}>
          {data.subtitle}
        </div>
      )}

      {/* Brand footer */}
      <div style={{
        position: 'absolute', left: 120, bottom: 50,
        display: 'flex', alignItems: 'center', gap: 20,
      }}>
        <span style={{ fontSize: 26, color: c.ink2, fontWeight: 700, letterSpacing: 1 }}>
          {brand.name}
        </span>
        <span style={{ fontSize: 22, color: c.olive, fontWeight: 500 }}>
          {brand.handle}
        </span>
      </div>
      <div style={{
        position: 'absolute', right: 90, bottom: 50,
        fontSize: 22, color: c.olive, letterSpacing: 1, fontWeight: 500,
        fontStyle: 'italic',
      }}>
        {brand.slogan}
      </div>
    </div>
  );
}
