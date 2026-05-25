'use client';


import { CoverCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcTitleFontSize } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['data-compare'];

export default function CoverCard({ data }: { data: CoverCardData }) {
  const brand = useBrand();
  const mainSize = calcTitleFontSize(data.titleMain || '', 80, 920, data.fontSizes?.titleFontSize);
  const accentSize = calcTitleFontSize(data.titleAccent || '', 80, 920, data.fontSizes?.titleFontSize);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.paper,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      display: 'flex', flexDirection: 'column',
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 0,
      paddingLeft: 0,
      paddingRight: 0,
    }}>
      {/* Dark blue header bar */}
      <div style={{
        background: c.header, padding: '60px 80px 50px',
      }}>
        {data.badge && (
          <div style={{
            display: 'inline-block',
            background: c.primary, color: c.paper,
            fontSize: 26, fontWeight: 700, padding: '10px 32px',
            borderRadius: 30, letterSpacing: 2, marginBottom: 30,
          }}>
            {data.badge}
          </div>
        )}
        <div style={{
          fontSize: 28, color: 'rgba(255,255,255,0.6)', fontWeight: 600,
          marginTop: data.badge ? 0 : 10,
        }}>
          DATA INSIGHTS
        </div>
      </div>

      {/* Main content area */}
      <div style={{
        flex: 1, display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        padding: '60px 80px',
      }}>
        {/* Decorative chart element */}
        <div style={{
          display: 'flex', alignItems: 'flex-end', gap: 16,
          marginBottom: 50, opacity: 0.15,
        }}>
          {[120, 180, 90, 220, 160, 260, 200].map((h, i) => (
            <div key={i} style={{
              width: 40, height: h, borderRadius: 8,
              background: c.primary,
            }} />
          ))}
        </div>

        {/* Title */}
        <div style={{ textAlign: 'center', maxWidth: 920, wordBreak: 'break-all' as const }}>
          <div style={{
            fontSize: mainSize, fontWeight: 900, color: c.ink, lineHeight: 1.25,
          }}>
            {data.titleMain}
          </div>
          {data.titleAccent && (
            <div style={{
              fontSize: accentSize, fontWeight: 900, lineHeight: 1.25, marginTop: 12,
              color: c.primary,
            }}>
              {data.titleAccent}
            </div>
          )}
        </div>

        {/* Subtitle */}
        {data.subtitle && (
          <div style={{
            fontSize: data.fontSizes?.bodyFontSize || 36, fontWeight: 500, color: c.muted,
            marginTop: 40, textAlign: 'center', lineHeight: 1.5,
          }}>
            {data.subtitle}
          </div>
        )}
      </div>

      {/* Brand footer */}
      <div style={{
        height: 140, borderTop: `2px solid ${c.line}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexDirection: 'column', gap: 6,
      }}>
        <div style={{ fontSize: 38, fontWeight: 900, color: c.ink }}>
          {brand.name}
        </div>
        <div style={{ fontSize: 20, color: c.muted }}>
          {brand.slogan}
        </div>
      </div>
    </div>
  );
}
