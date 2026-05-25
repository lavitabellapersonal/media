'use client';

import { CoverCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcTitleFontSize } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['pop-bold'];

export default function CoverCard({ data }: { data: CoverCardData }) {
  const brand = useBrand();
  const mainSize = calcTitleFontSize(data.titleMain || '', 52, 860, data.fontSizes?.titleFontSize);
  const accentSize = calcTitleFontSize(data.titleAccent || '', 100, 860, data.fontSizes?.titleFontSize);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg,
      fontFamily: '"PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif',
      display: 'flex', flexDirection: 'column', alignItems: 'flex-start',
      justifyContent: 'center',
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 110,
      paddingLeft: 90, paddingRight: 90,
    }}>
      {/* Halftone dot pattern */}
      <div style={{
        position: 'absolute', inset: 0,
        background: 'radial-gradient(circle, rgba(0,0,0,0.08) 1px, transparent 1px)',
        backgroundSize: '12px 12px',
      }} />

      {/* Badge */}
      {data.badge && (
        <div style={{
          position: 'absolute', top: 50, right: 60,
          fontSize: 28, fontWeight: 900, color: c.ink,
          background: c.paper, border: `4px solid ${c.ink}`,
          padding: '8px 24px',
          boxShadow: '4px 4px 0 #000000',
          letterSpacing: 2, zIndex: 1,
        }}>
          {data.badge}
        </div>
      )}

      {/* Main title in speech bubble */}
      <div style={{
        position: 'relative',
        background: c.paper, border: `4px solid ${c.ink}`,
        padding: '28px 50px',
        boxShadow: '6px 6px 0 #000000',
        fontSize: mainSize, fontWeight: 900, color: c.ink,
        letterSpacing: 2, marginBottom: 60,
        borderRadius: 20, zIndex: 1,
      }}>
        {data.titleMain}
        {/* Speech bubble tail */}
        <div style={{
          position: 'absolute', bottom: -20, left: 60,
          width: 0, height: 0,
          borderLeft: '20px solid transparent',
          borderRight: '20px solid transparent',
          borderTop: `20px solid ${c.ink}`,
        }} />
      </div>

      {/* Big accent title */}
      <div style={{
        fontSize: accentSize, fontWeight: 900, lineHeight: 1.2, color: c.ink,
        letterSpacing: 3, maxWidth: 900,
        wordBreak: 'break-all' as const, zIndex: 1,
      }}>
        {data.titleAccent && data.titleAccent.split('\n').map((line, i) => (
          <div key={i}>
            {line.startsWith('[hl]') ? (
              <span style={{
                display: 'inline-block', background: c.primary, color: c.paper,
                padding: '8px 26px', border: `4px solid ${c.ink}`,
                boxShadow: '4px 4px 0 #000000',
                fontSize: accentSize,
              }}>
                {line.replace('[hl]', '')}
              </span>
            ) : line}
          </div>
        ))}
      </div>

      {/* Subtitle */}
      {data.subtitle && (
        <div style={{
          fontSize: data.fontSizes?.bodyFontSize || 44, color: c.ink,
          marginTop: 50, fontWeight: 700,
          background: c.accent, padding: '10px 30px',
          border: `4px solid ${c.ink}`,
          boxShadow: '4px 4px 0 #000000',
          zIndex: 1,
        }}>
          {data.subtitle}
        </div>
      )}

      {/* Decorative circles */}
      <div style={{
        position: 'absolute', bottom: 120, left: 60,
        width: 80, height: 80, borderRadius: '50%',
        border: `4px solid ${c.ink}`, background: c.primary,
      }} />
      <div style={{
        position: 'absolute', top: 180, right: 80,
        width: 50, height: 50, borderRadius: '50%',
        border: `4px solid ${c.ink}`, background: c.secondary,
      }} />

      {/* Brand */}
      <div style={{
        position: 'absolute', right: 90, bottom: 55,
        fontSize: 26, color: c.ink, letterSpacing: 1, fontWeight: 900,
        zIndex: 1,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
