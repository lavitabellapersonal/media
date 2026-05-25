'use client';

import { CoverCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcTitleFontSize } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['sticker-fun'];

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
      {/* Sparkle decorations */}
      <div style={{ position: 'absolute', top: 60, left: 80, fontSize: 48, opacity: 0.3 }}>✦</div>
      <div style={{ position: 'absolute', top: 120, right: 100, fontSize: 36, opacity: 0.25 }}>✧</div>
      <div style={{ position: 'absolute', bottom: 200, left: 120, fontSize: 40, opacity: 0.2 }}>★</div>
      <div style={{ position: 'absolute', bottom: 300, right: 80, fontSize: 52, opacity: 0.3 }}>✦</div>

      {/* Badge as pill tag */}
      {data.badge && (
        <div style={{
          position: 'absolute', top: 50, right: 60,
          fontSize: 26, fontWeight: 700, color: c.paper,
          background: c.accent, padding: '10px 28px',
          borderRadius: 999, zIndex: 1,
        }}>
          {data.badge}
        </div>
      )}

      {/* Emoji icon */}
      <div style={{ fontSize: 80, marginBottom: 30, zIndex: 1 }}>🌟</div>

      {/* Main title in bubble shape */}
      <div style={{
        position: 'relative',
        background: c.primary, color: c.paper,
        padding: '28px 56px',
        borderRadius: '30% 70% 70% 30% / 30% 30% 70% 70%',
        fontSize: mainSize, fontWeight: 800,
        letterSpacing: 2, marginBottom: 50,
        boxShadow: '0 4px 20px rgba(255,107,107,0.3)',
        zIndex: 1,
      }}>
        {data.titleMain}
      </div>

      {/* Big accent title */}
      <div style={{
        background: c.paper, padding: '40px 50px',
        borderRadius: 30,
        border: `4px solid ${c.primary}`,
        boxShadow: `0 4px 20px rgba(255,107,107,0.15)`,
        maxWidth: 880, zIndex: 1,
      }}>
        <div style={{
          fontSize: accentSize, fontWeight: 900, lineHeight: 1.25,
          color: c.ink, letterSpacing: 2, textAlign: 'center',
          wordBreak: 'break-all' as const,
        }}>
          {data.titleAccent && data.titleAccent.split('\n').map((line, i) => (
            <div key={i}>
              {line.startsWith('[hl]') ? (
                <span style={{
                  display: 'inline-block',
                  background: `linear-gradient(135deg, ${c.primary}, ${c.purple})`,
                  color: c.paper, padding: '6px 22px',
                  borderRadius: 16, fontSize: accentSize,
                }}>
                  {line.replace('[hl]', '')}
                </span>
              ) : line}
            </div>
          ))}
        </div>
      </div>

      {/* Subtitle as pill */}
      {data.subtitle && (
        <div style={{
          marginTop: 40,
          background: c.secondaryLight, color: c.secondary,
          padding: '14px 36px', borderRadius: 999,
          fontSize: data.fontSizes?.bodyFontSize || 40, fontWeight: 700,
          zIndex: 1,
        }}>
          ✧ {data.subtitle} ✧
        </div>
      )}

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
