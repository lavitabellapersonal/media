'use client';

import { CoverCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcTitleFontSize } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['sticky-memo'];

export default function CoverCard({ data }: { data: CoverCardData }) {
  const brand = useBrand();
  const mainSize = calcTitleFontSize(data.titleMain || '', 48, 800, data.fontSizes?.titleFontSize);
  const accentSize = calcTitleFontSize(data.titleAccent || '', 96, 800, data.fontSizes?.titleFontSize);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg,
      fontFamily: '"PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif',
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center',
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 110,
      paddingLeft: 90, paddingRight: 90,
    }}>
      {/* Cork board texture dots */}
      <div style={{
        position: 'absolute', inset: 0,
        background: 'radial-gradient(circle, rgba(0,0,0,0.06) 1px, transparent 1px)',
        backgroundSize: '20px 20px',
      }} />

      {/* Badge as small note */}
      {data.badge && (
        <div style={{
          position: 'absolute', top: 50, right: 60,
          background: c.blue, padding: '12px 24px',
          fontSize: 26, fontWeight: 700, color: c.ink,
          transform: 'rotate(3deg)',
          boxShadow: '3px 3px 6px rgba(0,0,0,0.15)',
        }}>
          <div style={{
            width: 12, height: 12, borderRadius: '50%', background: c.pin,
            position: 'absolute', top: -6, left: '50%', marginLeft: -6,
          }} />
          {data.badge}
        </div>
      )}

      {/* Main title on large yellow sticky note */}
      <div style={{
        position: 'relative',
        background: c.yellow, padding: '60px 70px',
        transform: 'rotate(-1deg)',
        boxShadow: '4px 4px 8px rgba(0,0,0,0.15)',
        marginBottom: 50,
        maxWidth: 860,
        zIndex: 1,
      }}>
        {/* Pin */}
        <div style={{
          width: 12, height: 12, borderRadius: '50%', background: c.pin,
          position: 'absolute', top: -6, left: '50%', marginLeft: -6,
        }} />
        <div style={{
          fontSize: mainSize, fontWeight: 800, color: c.ink,
          letterSpacing: 2, textAlign: 'center',
        }}>
          {data.titleMain}
        </div>
      </div>

      {/* Big accent title on another sticky */}
      <div style={{
        position: 'relative',
        background: c.pink, padding: '50px 60px',
        transform: 'rotate(1.5deg)',
        boxShadow: '4px 4px 8px rgba(0,0,0,0.15)',
        maxWidth: 900,
        zIndex: 1,
      }}>
        <div style={{
          width: 12, height: 12, borderRadius: '50%', background: c.pin,
          position: 'absolute', top: -6, left: '50%', marginLeft: -6,
        }} />
        <div style={{
          fontSize: accentSize, fontWeight: 900, lineHeight: 1.25,
          color: c.ink, letterSpacing: 2, textAlign: 'center',
          wordBreak: 'break-all' as const,
        }}>
          {data.titleAccent && data.titleAccent.split('\n').map((line, i) => (
            <div key={i}>
              {line.startsWith('[hl]') ? (
                <span style={{
                  display: 'inline-block', background: c.orange, color: '#fff',
                  padding: '6px 22px', borderRadius: 4, fontSize: accentSize,
                }}>
                  {line.replace('[hl]', '')}
                </span>
              ) : line}
            </div>
          ))}
        </div>
      </div>

      {/* Subtitle on green note */}
      {data.subtitle && (
        <div style={{
          position: 'relative',
          background: c.green, padding: '30px 50px',
          transform: 'rotate(-0.5deg)',
          boxShadow: '4px 4px 8px rgba(0,0,0,0.15)',
          marginTop: 40,
          zIndex: 1,
        }}>
          <div style={{
            width: 12, height: 12, borderRadius: '50%', background: c.pin,
            position: 'absolute', top: -6, left: '50%', marginLeft: -6,
          }} />
          <div style={{
            fontSize: data.fontSizes?.bodyFontSize || 44, color: c.ink, fontWeight: 600,
            textAlign: 'center',
          }}>
            {data.subtitle}
          </div>
        </div>
      )}

      {/* Brand */}
      <div style={{
        position: 'absolute', right: 90, bottom: 55,
        fontSize: 26, color: 'rgba(255,255,255,0.7)', letterSpacing: 1, fontWeight: 600,
        zIndex: 1,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
