'use client';

import { CoverCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcTitleFontSize } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['morandi-tone'];

export default function CoverCard({ data }: { data: CoverCardData }) {
  const brand = useBrand();
  const mainSize = calcTitleFontSize(data.titleMain || '', 78, 920, data.fontSizes?.titleFontSize);
  const accentSize = calcTitleFontSize(data.titleAccent || '', 72, 920, data.fontSizes?.titleFontSize);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center',
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 180,
      paddingLeft: 100,
      paddingRight: 100,
    }}>
      {/* Badge */}
      {data.badge && (
        <div style={{
          border: `2px solid ${c.primary}`, color: c.primary,
          fontSize: 26, fontWeight: 500, padding: '10px 40px',
          borderRadius: 0, letterSpacing: 6, marginBottom: 60,
          fontFamily: '"Noto Serif SC", Georgia, serif',
        }}>
          {data.badge}
        </div>
      )}

      {/* Thin decorative line */}
      <div style={{
        width: 60, height: 1, background: c.primary, marginBottom: 50,
      }} />

      {/* Main Title */}
      <div style={{ textAlign: 'center', maxWidth: 920, wordBreak: 'break-all' as const }}>
        <div style={{
          fontSize: mainSize, fontWeight: 700, color: c.ink, lineHeight: 1.4,
          fontFamily: '"Noto Serif SC", Georgia, serif',
          letterSpacing: 4,
        }}>
          {data.titleMain}
        </div>
        {data.titleAccent && (
          <div style={{
            fontSize: accentSize, fontWeight: 700, lineHeight: 1.4, marginTop: 20,
            fontFamily: '"Noto Serif SC", Georgia, serif',
            color: c.accent,
            letterSpacing: 4,
          }}>
            {data.titleAccent}
          </div>
        )}
      </div>

      {/* Thin decorative line */}
      <div style={{
        width: 60, height: 1, background: c.primary, marginTop: 50,
      }} />

      {/* Subtitle */}
      {data.subtitle && (
        <div style={{
          fontSize: data.fontSizes?.bodyFontSize || 34, fontWeight: 400, color: c.muted,
          marginTop: 50, textAlign: 'center', lineHeight: 1.6,
          letterSpacing: 2,
        }}>
          {data.subtitle}
        </div>
      )}

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        height: 150, background: c.paper,
        borderTop: `1px solid ${c.line}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexDirection: 'column', gap: 8,
      }}>
        <div style={{
          fontSize: 36, fontWeight: 700, color: c.ink,
          fontFamily: '"Noto Serif SC", Georgia, serif',
          letterSpacing: 4,
        }}>
          {brand.name}
        </div>
        <div style={{ fontSize: 20, color: c.muted, letterSpacing: 2 }}>
          {brand.slogan}
        </div>
      </div>
    </div>
  );
}
