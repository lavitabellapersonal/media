'use client';


import { CoverCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcTitleFontSize } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['solid-clean'];

export default function CoverCard({ data }: { data: CoverCardData }) {
  const brand = useBrand();
  const mainSize = calcTitleFontSize(data.titleMain || '', 84, 920, data.fontSizes?.titleFontSize);
  const accentSize = calcTitleFontSize(data.titleAccent || '', 84, 920, data.fontSizes?.titleFontSize);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.yellow,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 100,
      paddingLeft: 90,
      paddingRight: 90,
    }}>
      {/* Badge */}
      {data.badge && (
        <div style={{
          background: c.ink, color: c.white,
          fontSize: 26, fontWeight: 700,
          padding: '10px 32px', borderRadius: 30,
          marginBottom: 50, letterSpacing: 2,
        }}>
          {data.badge}
        </div>
      )}

      {/* Main Title */}
      <div style={{
        fontSize: mainSize, fontWeight: 900, color: c.ink,
        lineHeight: 1.3, textAlign: 'center',
        maxWidth: 920, wordBreak: 'break-all' as const,
      }}>
        {data.titleMain}
      </div>

      {/* Accent Title with decorative quote marks */}
      {data.titleAccent && (
        <div style={{
          fontSize: accentSize, fontWeight: 900, color: c.ink,
          lineHeight: 1.3, textAlign: 'center', marginTop: 20,
          position: 'relative',
        }}>
          <span style={{
            color: c.quoteColor, fontSize: 100, fontWeight: 900,
            position: 'relative', top: 10,
          }}>
            {'\u300C'}
          </span>
          {data.titleAccent}
          <span style={{
            color: c.quoteColor, fontSize: 100, fontWeight: 900,
            position: 'relative', top: 10,
          }}>
            {'\u300D'}
          </span>
        </div>
      )}

      {/* Subtitle */}
      {data.subtitle && (
        <div style={{
          fontSize: data.fontSizes?.bodyFontSize || 36, color: c.muted, marginTop: 50,
          textAlign: 'center', lineHeight: 1.5, fontWeight: 600,
        }}>
          {data.subtitle}
        </div>
      )}

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 50, left: 0, right: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        gap: 16,
      }}>
        <span style={{ fontSize: 28, fontWeight: 800, color: c.ink }}>
          {brand.name}
        </span>
        <span style={{ fontSize: 22, color: c.muted }}>
          {brand.slogan}
        </span>
      </div>
    </div>
  );
}
