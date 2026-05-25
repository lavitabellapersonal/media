'use client';

import { CoverCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcTitleFontSize } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['glass-morph'];

export default function CoverCard({ data }: { data: CoverCardData }) {
  const brand = useBrand();
  const mainSize = calcTitleFontSize(data.titleMain || '', 72, 920, data.fontSizes?.titleFontSize);
  const accentSize = calcTitleFontSize(data.titleAccent || '', 96, 920, data.fontSizes?.titleFontSize);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: `linear-gradient(160deg, ${c.bg} 0%, ${c.bgEnd} 100%)`,
      fontFamily: '"Noto Sans SC", -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif',
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center',
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 200,
      paddingLeft: 80,
      paddingRight: 80,
    }}>
      {/* Decorative glow orbs */}
      <div style={{
        position: 'absolute', top: -120, right: -120, width: 400, height: 400,
        borderRadius: '50%', background: 'rgba(167,139,250,0.15)', filter: 'blur(80px)',
      }} />
      <div style={{
        position: 'absolute', bottom: 200, left: -100, width: 350, height: 350,
        borderRadius: '50%', background: 'rgba(56,189,248,0.12)', filter: 'blur(80px)',
      }} />

      {/* Badge */}
      {data.badge && (
        <div style={{
          background: c.paper, border: `1px solid ${c.paperBorder}`,
          backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)',
          color: '#fff', fontSize: 28, fontWeight: 700,
          padding: '12px 40px', borderRadius: 30, letterSpacing: 2,
          marginBottom: 50,
          boxShadow: '0 8px 32px rgba(167,139,250,0.2)',
        }}>
          {data.badge}
        </div>
      )}

      {/* Title */}
      <div style={{
        textAlign: 'center', maxWidth: 920, wordBreak: 'break-all' as const,
      }}>
        <div style={{
          fontSize: mainSize, fontWeight: 900, color: '#fff', lineHeight: 1.3,
          textShadow: '0 0 30px rgba(167,139,250,0.4)',
        }}>
          {data.titleMain}
        </div>
        {data.titleAccent && (
          <div style={{
            fontSize: accentSize, fontWeight: 900, lineHeight: 1.4,
            background: `linear-gradient(135deg, ${c.primary}, ${c.accent})`,
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}>
            {data.titleAccent}
          </div>
        )}
      </div>

      {/* Subtitle */}
      {data.subtitle && (
        <div style={{
          background: c.paper, border: `1px solid ${c.paperBorder}`,
          backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)',
          borderRadius: 20, padding: '20px 50px', marginTop: 40,
        }}>
          <span style={{
            fontSize: data.fontSizes?.bodyFontSize || 42, fontWeight: 700,
            color: c.accent,
            textShadow: '0 0 20px rgba(56,189,248,0.3)',
          }}>
            {data.subtitle}
          </span>
        </div>
      )}

      {/* Footer */}
      <div style={{
        position: 'absolute', bottom: 0, width: '100%', height: 200,
        background: 'rgba(0,0,0,0.25)',
        backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)',
        display: 'flex', alignItems: 'center', padding: '0 80px', gap: 30,
      }}>
        <div>
          <div style={{ fontSize: 48, fontWeight: 900, color: '#fff', textShadow: '0 0 20px rgba(167,139,250,0.4)' }}>{brand.name}</div>
          <div style={{ fontSize: 24, color: c.primary, marginTop: 8 }}>{brand.slogan}</div>
        </div>
      </div>
    </div>
  );
}
