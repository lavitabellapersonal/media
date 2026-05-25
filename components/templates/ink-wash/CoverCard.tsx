'use client';

import { CoverCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcTitleFontSize } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['ink-wash'];

export default function CoverCard({ data }: { data: CoverCardData }) {
  const brand = useBrand();
  const mainSize = calcTitleFontSize(data.titleMain || '', 84, 920, data.fontSizes?.titleFontSize);
  const accentSize = calcTitleFontSize(data.titleAccent || '', 84, 920, data.fontSizes?.titleFontSize);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg,
      fontFamily: '"Noto Serif SC", "Source Han Serif SC", Georgia, serif',
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center',
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 180,
      paddingLeft: 80,
      paddingRight: 80,
    }}>
      {/* Ink brush stroke decorative edges */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: 8,
        background: 'linear-gradient(90deg, transparent 0%, rgba(44,44,44,0.3) 20%, rgba(44,44,44,0.6) 50%, rgba(44,44,44,0.3) 80%, transparent 100%)',
      }} />
      <div style={{
        position: 'absolute', bottom: 160, left: 0, right: 0, height: 4,
        background: 'linear-gradient(90deg, transparent 0%, rgba(44,44,44,0.2) 30%, rgba(44,44,44,0.4) 50%, rgba(44,44,44,0.2) 70%, transparent 100%)',
      }} />

      {/* Badge */}
      {data.badge && (
        <div style={{
          border: `1px solid ${c.ink}`, color: c.ink,
          fontSize: 28, fontWeight: 700, padding: '10px 36px',
          letterSpacing: 4, marginBottom: 50,
        }}>
          {data.badge}
        </div>
      )}

      {/* Main Title */}
      <div style={{ textAlign: 'center', marginTop: 40, maxWidth: 920, wordBreak: 'break-all' as const }}>
        <div style={{
          fontSize: mainSize, fontWeight: 900, color: c.ink, lineHeight: 1.4,
          letterSpacing: 6,
        }}>
          {data.titleMain}
        </div>
        {data.titleAccent && (
          <div style={{
            fontSize: accentSize, fontWeight: 900, lineHeight: 1.4, marginTop: 20,
            color: c.accent, letterSpacing: 4,
          }}>
            {data.titleAccent}
          </div>
        )}
      </div>

      {/* Subtitle */}
      {data.subtitle && (
        <div style={{
          fontSize: data.fontSizes?.bodyFontSize || 36, fontWeight: 500, color: c.muted,
          marginTop: 60, textAlign: 'center', lineHeight: 2.0,
          letterSpacing: 3,
        }}>
          {data.subtitle}
        </div>
      )}

      {/* Red seal stamp */}
      <div style={{
        position: 'absolute', bottom: 200, right: 100,
        width: 80, height: 80, background: c.accent,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        transform: 'rotate(-5deg)',
        border: '2px solid rgba(196,30,58,0.6)',
      }}>
        <span style={{ color: '#fff', fontSize: 28, fontWeight: 900 }}>印</span>
      </div>

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        height: 160, background: c.paper,
        borderTop: `1px solid ${c.line}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexDirection: 'column', gap: 8,
      }}>
        <div style={{ fontSize: 42, fontWeight: 900, color: c.ink, letterSpacing: 4 }}>
          {brand.name}
        </div>
        <div style={{ fontSize: 22, color: c.muted, letterSpacing: 2 }}>
          {brand.slogan}
        </div>
      </div>
    </div>
  );
}
