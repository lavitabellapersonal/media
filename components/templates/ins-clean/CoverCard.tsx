'use client';

import { CoverCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcTitleFontSize } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['ins-clean'];

export default function CoverCard({ data }: { data: CoverCardData }) {
  const brand = useBrand();
  const mainSize = calcTitleFontSize(data.titleMain || '', 80, 900, data.fontSizes?.titleFontSize);
  const accentSize = calcTitleFontSize(data.titleAccent || '', 72, 900, data.fontSizes?.titleFontSize);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center',
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 180,
      paddingLeft: 90,
      paddingRight: 90,
    }}>
      {/* Badge as IG-style pill */}
      {data.badge && (
        <div style={{
          border: `2px solid ${c.primary}`, color: c.primary,
          fontSize: 24, fontWeight: 600, padding: '10px 32px',
          borderRadius: 50, letterSpacing: 1, marginBottom: 50,
        }}>
          {data.badge}
        </div>
      )}

      {/* Card container */}
      <div style={{
        background: c.paper, borderRadius: 12,
        border: `1px solid ${c.line}`,
        padding: '60px 50px', textAlign: 'center',
        maxWidth: 900, width: '100%',
      }}>
        {/* Main Title */}
        <div style={{
          fontSize: mainSize, fontWeight: 800, color: c.ink, lineHeight: 1.3,
        }}>
          {data.titleMain}
        </div>
        {data.titleAccent && (
          <div style={{
            fontSize: accentSize, fontWeight: 800, lineHeight: 1.3, marginTop: 16,
            color: c.primary,
          }}>
            {data.titleAccent}
          </div>
        )}

        {/* Subtitle */}
        {data.subtitle && (
          <div style={{
            fontSize: data.fontSizes?.bodyFontSize || 34, fontWeight: 400, color: c.muted,
            marginTop: 30, lineHeight: 1.5,
          }}>
            {data.subtitle}
          </div>
        )}
      </div>

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        height: 150,
        borderTop: `1px solid ${c.line}`,
        background: c.paper,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexDirection: 'column', gap: 6,
      }}>
        <div style={{ fontSize: 36, fontWeight: 800, color: c.ink }}>
          {brand.name}
        </div>
        <div style={{ fontSize: 20, color: c.muted }}>
          {brand.slogan}
        </div>
      </div>
    </div>
  );
}
