'use client';

import { CoverCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcTitleFontSize } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['newspaper-ed'];

export default function CoverCard({ data }: { data: CoverCardData }) {
  const brand = useBrand();
  const mainSize = calcTitleFontSize(data.titleMain || '', 82, 880, data.fontSizes?.titleFontSize);
  const accentSize = calcTitleFontSize(data.titleAccent || '', 72, 880, data.fontSizes?.titleFontSize);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.paper,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center',
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 180,
      paddingLeft: 100,
      paddingRight: 100,
    }}>
      {/* Top thick rule */}
      <div style={{
        position: 'absolute', top: 60, left: 80, right: 80,
        height: 4, background: c.ink,
      }} />
      <div style={{
        position: 'absolute', top: 68, left: 80, right: 80,
        height: 1, background: c.ink,
      }} />

      {/* Date stamp badge */}
      {data.badge && (
        <div style={{
          fontSize: 22, fontWeight: 700, color: c.muted,
          padding: '8px 30px',
          border: `1px solid ${c.lineLight}`,
          letterSpacing: 4, marginBottom: 50,
          fontFamily: '"Courier New", "Noto Serif SC", monospace',
          textTransform: 'uppercase' as const,
        }}>
          {data.badge}
        </div>
      )}

      {/* Main Title */}
      <div style={{ textAlign: 'center', maxWidth: 880, wordBreak: 'break-all' as const }}>
        {/* Thick/thin rules above title */}
        <div style={{ height: 3, background: c.ink, marginBottom: 6 }} />
        <div style={{ height: 1, background: c.ink, marginBottom: 30 }} />

        <div style={{
          fontSize: mainSize, fontWeight: 900, color: c.ink, lineHeight: 1.3,
          fontFamily: '"Noto Serif SC", Georgia, "Times New Roman", serif',
        }}>
          {data.titleMain}
        </div>
        {data.titleAccent && (
          <div style={{
            fontSize: accentSize, fontWeight: 900, lineHeight: 1.3, marginTop: 16,
            fontFamily: '"Noto Serif SC", Georgia, "Times New Roman", serif',
            color: c.accent,
          }}>
            {data.titleAccent}
          </div>
        )}

        {/* Thick/thin rules below title */}
        <div style={{ height: 1, background: c.ink, marginTop: 30 }} />
        <div style={{ height: 3, background: c.ink, marginTop: 6 }} />
      </div>

      {/* Subtitle */}
      {data.subtitle && (
        <div style={{
          fontSize: data.fontSizes?.bodyFontSize || 36, fontWeight: 500, color: c.muted,
          marginTop: 50, textAlign: 'center', lineHeight: 1.6,
          fontFamily: '"Noto Serif SC", Georgia, serif',
        }}>
          {data.subtitle}
        </div>
      )}

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        height: 150,
        borderTop: `3px solid ${c.ink}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexDirection: 'column', gap: 6,
        background: c.paper,
      }}>
        <div style={{
          fontSize: 38, fontWeight: 900, color: c.ink,
          fontFamily: '"Noto Serif SC", Georgia, serif',
        }}>
          {brand.name}
        </div>
        <div style={{ fontSize: 20, color: c.muted, letterSpacing: 3 }}>
          {brand.slogan}
        </div>
      </div>
    </div>
  );
}
