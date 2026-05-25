'use client';


import { CoverCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcTitleFontSize } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['study-cover'];

export default function CoverCard({ data }: { data: CoverCardData }) {
  const brand = useBrand();
  const mainSize = calcTitleFontSize(data.titleMain || '', 90, 920, data.fontSizes?.titleFontSize);
  const accentSize = calcTitleFontSize(data.titleAccent || '', 90, 920, data.fontSizes?.titleFontSize);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: `linear-gradient(135deg, ${c.orange} 0%, #FFC107 50%, #FFD54F 100%)`,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center',
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 180,
      paddingLeft: 80,
      paddingRight: 80,
    }}>
      {/* Badge */}
      {data.badge && (
        <div style={{
          background: c.accent, color: c.white,
          fontSize: 28, fontWeight: 700, padding: '12px 40px',
          borderRadius: 30, letterSpacing: 2, marginBottom: 40,
        }}>
          {data.badge}
        </div>
      )}

      {/* Main Title */}
      <div style={{ textAlign: 'center', marginTop: 30, maxWidth: 920, wordBreak: 'break-all' as const }}>
        <div style={{
          fontSize: mainSize, fontWeight: 900, color: c.white, lineHeight: 1.25,
          textShadow: '0 4px 12px rgba(0,0,0,0.15)',
        }}>
          {data.titleMain}
        </div>
        {data.titleAccent && (
          <div style={{
            fontSize: accentSize, fontWeight: 900, lineHeight: 1.25, marginTop: 16,
            color: c.white, display: 'inline-block', position: 'relative',
          }}>
            {data.titleAccent}
            {/* Orange underline decoration */}
            <div style={{
              position: 'absolute', bottom: -4, left: -8, right: -8,
              height: 18, background: c.underline, borderRadius: 9,
              opacity: 0.8,
            }} />
          </div>
        )}
      </div>

      {/* Subtitle */}
      {data.subtitle && (
        <div style={{
          fontSize: data.fontSizes?.bodyFontSize || 40, fontWeight: 600, color: 'rgba(255,255,255,0.9)',
          marginTop: 60, textAlign: 'center', lineHeight: 1.5,
        }}>
          {data.subtitle}
        </div>
      )}

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        height: 160, background: c.white,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexDirection: 'column', gap: 8,
      }}>
        <div style={{ fontSize: 42, fontWeight: 900, color: c.ink }}>
          {brand.name}
        </div>
        <div style={{ fontSize: 22, color: c.muted }}>
          {brand.slogan}
        </div>
      </div>
    </div>
  );
}
