'use client';

import { CoverCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcTitleFontSize } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['polaroid-col'];

export default function CoverCard({ data }: { data: CoverCardData }) {
  const brand = useBrand();
  const mainSize = calcTitleFontSize(data.titleMain || '', 44, 800, data.fontSizes?.titleFontSize);
  const accentSize = calcTitleFontSize(data.titleAccent || '', 88, 800, data.fontSizes?.titleFontSize);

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
      {/* Washi tape decoration top-left */}
      <div style={{
        position: 'absolute', top: 30, left: -20,
        width: 200, height: 40,
        background: c.tape, transform: 'rotate(-15deg)',
        borderRadius: 2, zIndex: 2,
      }} />
      {/* Washi tape top-right */}
      <div style={{
        position: 'absolute', top: 60, right: -10,
        width: 160, height: 36,
        background: 'rgba(173,216,230,0.5)', transform: 'rotate(12deg)',
        borderRadius: 2, zIndex: 2,
      }} />

      {/* Main polaroid frame */}
      <div style={{
        position: 'relative',
        background: c.paper,
        padding: '16px 16px 80px 16px',
        transform: 'rotate(-2deg)',
        boxShadow: '0 6px 20px rgba(0,0,0,0.12)',
        maxWidth: 860, width: '100%',
        zIndex: 1,
      }}>
        {/* Photo area */}
        <div style={{
          background: c.bg, width: '100%', minHeight: 500,
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
          padding: '60px 40px',
        }}>
          {/* Badge */}
          {data.badge && (
            <div style={{
              fontSize: 24, fontWeight: 600, color: c.muted,
              marginBottom: 30, letterSpacing: 2,
            }}>
              {data.badge}
            </div>
          )}

          {/* Main title */}
          <div style={{
            background: c.primary, color: c.paper,
            padding: '18px 40px', fontSize: mainSize, fontWeight: 800,
            letterSpacing: 2, borderRadius: 8, marginBottom: 40,
          }}>
            {data.titleMain}
          </div>

          {/* Accent title */}
          <div style={{
            fontSize: accentSize, fontWeight: 900, lineHeight: 1.3,
            color: c.ink, letterSpacing: 2, textAlign: 'center',
            wordBreak: 'break-all' as const,
          }}>
            {data.titleAccent && data.titleAccent.split('\n').map((line, i) => (
              <div key={i}>
                {line.startsWith('[hl]') ? (
                  <span style={{
                    display: 'inline-block', background: c.primary, color: c.paper,
                    padding: '4px 20px', borderRadius: 4, fontSize: accentSize,
                  }}>
                    {line.replace('[hl]', '')}
                  </span>
                ) : line}
              </div>
            ))}
          </div>
        </div>

        {/* Caption area (thick white bottom) */}
        <div style={{
          position: 'absolute', bottom: 0, left: 0, right: 0,
          height: 80, display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontFamily: 'Georgia, "Noto Serif SC", serif',
          fontSize: data.fontSizes?.bodyFontSize || 36, color: c.caption,
          fontWeight: 600, fontStyle: 'italic',
        }}>
          {data.subtitle || brand.slogan}
        </div>
      </div>

      {/* Brand */}
      <div style={{
        position: 'absolute', right: 90, bottom: 55,
        fontSize: 26, color: c.muted, letterSpacing: 1, fontWeight: 600,
        zIndex: 1,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
