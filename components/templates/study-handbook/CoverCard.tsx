'use client';


import { CoverCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcTitleFontSize } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['study-handbook'];

export default function CoverCard({ data }: { data: CoverCardData }) {
  const brand = useBrand();
  const mainSize = calcTitleFontSize(data.titleMain || '', 78, 920, data.fontSizes?.titleFontSize);
  const accentSize = calcTitleFontSize(data.titleAccent || '', 88, 920, data.fontSizes?.titleFontSize);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg,
      fontFamily: '"Noto Sans SC", -apple-system, "PingFang SC", sans-serif',
      display: 'flex', flexDirection: 'column', alignItems: 'flex-start',
      justifyContent: 'center',
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 180,
      paddingLeft: 80,
      paddingRight: 80,
    }}>
      {/* Washi tape decoration strips at top */}
      <div style={{ display: 'flex', width: '100%', position: 'absolute', top: 0, left: 0, right: 0 }}>
        <div style={{ flex: 1, height: 18, background: c.primary, opacity: 0.85 }} />
        <div style={{ flex: 1, height: 18, background: c.green, opacity: 0.85 }} />
        <div style={{ flex: 1, height: 18, background: c.blue, opacity: 0.85 }} />
        <div style={{ flex: 1, height: 18, background: c.yellow, opacity: 0.85 }} />
      </div>

      {/* Diagonal washi tape accent */}
      <div style={{
        position: 'absolute', top: 60, right: -20,
        width: 200, height: 40, background: c.marker,
        transform: 'rotate(-15deg)', opacity: 0.7,
      }} />

      {/* Sticker-like badge */}
      {data.badge && (
        <div style={{
          background: c.primary, color: '#fff',
          fontSize: 28, fontWeight: 800, padding: '14px 36px',
          borderRadius: 40, transform: 'rotate(-3deg)',
          boxShadow: '2px 4px 8px rgba(0,0,0,0.1)',
          marginBottom: 40,
        }}>
          ⭐ {data.badge}
        </div>
      )}

      {/* Main title area */}
      <div style={{
        maxWidth: 920, wordBreak: 'break-all' as const,
      }}>
        <div style={{
          fontSize: mainSize, fontWeight: 900, color: c.ink,
          lineHeight: 1.35, letterSpacing: 2,
        }}>
          {data.titleMain}
        </div>

        {/* Accent title with marker highlight effect */}
        {data.titleAccent && (
          <div style={{
            display: 'inline-block', marginTop: 20, position: 'relative',
          }}>
            <div style={{
              position: 'absolute', bottom: 4, left: -8, right: -8,
              height: '40%', background: c.marker, opacity: 0.6,
              borderRadius: 4,
            }} />
            <span style={{
              fontSize: accentSize, fontWeight: 900, color: c.primary,
              lineHeight: 1.35, position: 'relative',
            }}>
              {data.titleAccent}
            </span>
          </div>
        )}
      </div>

      {/* Subtitle */}
      {data.subtitle && (
        <div style={{
          fontSize: data.fontSizes?.bodyFontSize || 36, color: c.muted, lineHeight: 1.6,
          fontWeight: 500, marginTop: 40,
        }}>
          {data.subtitle}
        </div>
      )}

      {/* Decorative doodle elements */}
      <div style={{
        position: 'absolute', bottom: 320, right: 80,
        width: 120, height: 120, borderRadius: '50%',
        border: `4px dashed ${c.green}`, opacity: 0.4,
      }} />
      <div style={{
        position: 'absolute', bottom: 380, right: 160,
        width: 60, height: 60, borderRadius: '50%',
        background: c.blueLight, opacity: 0.5,
      }} />

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        padding: '40px 80px', display: 'flex',
        justifyContent: 'space-between', alignItems: 'center',
        borderTop: `3px dashed ${c.line}`,
      }}>
        <div style={{
          background: c.primaryLight, padding: '16px 32px',
          borderRadius: 16, transform: 'rotate(-1deg)',
        }}>
          <div style={{
            fontSize: 36, fontWeight: 800, color: c.primary,
          }}>
            {brand.name}
          </div>
          <div style={{
            fontSize: 22, color: c.muted, marginTop: 4,
          }}>
            {brand.slogan}
          </div>
        </div>
        <div style={{
          fontSize: 24, color: c.muted,
        }}>
          {brand.handle}
        </div>
      </div>
    </div>
  );
}
