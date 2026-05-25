'use client';

import { CoverCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcTitleFontSize } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['chalk-board'];

export default function CoverCard({ data }: { data: CoverCardData }) {
  const brand = useBrand();
  const mainSize = calcTitleFontSize(data.titleMain || '', 84, 920, data.fontSizes?.titleFontSize);
  const accentSize = calcTitleFontSize(data.titleAccent || '', 84, 920, data.fontSizes?.titleFontSize);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center',
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 180,
      paddingLeft: 80,
      paddingRight: 80,
      border: `10px solid ${c.frame}`,
    }}>
      {/* Chalk dust texture overlay */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
        backgroundImage: 'radial-gradient(circle, rgba(240,237,228,0.06) 1px, transparent 1px)',
        backgroundSize: '20px 20px',
        pointerEvents: 'none',
      }} />

      {/* Badge */}
      {data.badge && (
        <div style={{
          border: `2px dashed ${c.primary}`, color: c.primary,
          fontSize: 28, fontWeight: 700, padding: '10px 36px',
          borderRadius: 30, letterSpacing: 2, marginBottom: 50,
        }}>
          {data.badge}
        </div>
      )}

      {/* Main Title */}
      <div style={{ textAlign: 'center', marginTop: 40, maxWidth: 920, wordBreak: 'break-all' as const }}>
        <div style={{
          fontSize: mainSize, fontWeight: 900, color: c.ink, lineHeight: 1.3,
          borderBottom: '2px dashed rgba(240,237,228,0.4)',
          paddingBottom: 16,
        }}>
          {data.titleMain}
        </div>
        {data.titleAccent && (
          <div style={{
            fontSize: accentSize, fontWeight: 900, lineHeight: 1.3, marginTop: 20,
            color: c.primary,
          }}>
            {data.titleAccent}
          </div>
        )}
      </div>

      {/* Subtitle */}
      {data.subtitle && (
        <div style={{
          fontSize: data.fontSizes?.bodyFontSize || 40, fontWeight: 600, color: c.accent,
          marginTop: 60, textAlign: 'center', lineHeight: 1.5,
        }}>
          {data.subtitle}
        </div>
      )}

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 0, left: 10, right: 10,
        height: 160, background: 'rgba(0,0,0,0.2)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexDirection: 'column', gap: 8,
      }}>
        <div style={{ fontSize: 42, fontWeight: 900, color: c.ink }}>
          {brand.name}
        </div>
        <div style={{ fontSize: 22, color: c.primary }}>
          {brand.slogan}
        </div>
      </div>
    </div>
  );
}
