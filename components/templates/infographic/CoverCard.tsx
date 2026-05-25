'use client';

import { CoverCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcTitleFontSize } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['infographic'];

export default function CoverCard({ data }: { data: CoverCardData }) {
  const brand = useBrand();
  const mainSize = calcTitleFontSize(data.titleMain || '', 72, 860, data.fontSizes?.titleFontSize);
  const accentSize = calcTitleFontSize(data.titleAccent || '', 72, 860, data.fontSizes?.titleFontSize);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      display: 'flex', flexDirection: 'column',
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 0,
    }}>
      {/* Top accent bar */}
      <div style={{
        height: 8, background: `linear-gradient(90deg, ${c.primary}, ${c.accent})`,
      }} />

      {/* Main content */}
      <div style={{
        flex: 1, display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        padding: '60px 80px',
      }}>
        {/* Badge */}
        {data.badge && (
          <div style={{
            display: 'inline-block',
            background: c.primary, color: '#fff',
            fontSize: 24, fontWeight: 700, padding: '10px 28px',
            borderRadius: 6, letterSpacing: 2, marginBottom: 40,
          }}>
            {data.badge}
          </div>
        )}

        {/* Big stat number decoration */}
        <div style={{
          fontSize: 140, fontWeight: 900, color: c.primary,
          opacity: 0.1, lineHeight: 1, marginBottom: -30,
          fontFamily: 'Arial, sans-serif',
        }}>
          DATA
        </div>

        {/* Title */}
        <div style={{ textAlign: 'center', maxWidth: 860, wordBreak: 'break-all' as const, zIndex: 1 }}>
          <div style={{
            fontSize: mainSize, fontWeight: 900, color: c.ink, lineHeight: 1.25,
          }}>
            {data.titleMain}
          </div>
          {data.titleAccent && (
            <div style={{
              fontSize: accentSize, fontWeight: 900, lineHeight: 1.25, marginTop: 16,
              color: c.primary,
            }}>
              {data.titleAccent}
            </div>
          )}
        </div>

        {/* Subtitle */}
        {data.subtitle && (
          <div style={{
            fontSize: data.fontSizes?.bodyFontSize || 34, fontWeight: 500,
            color: c.muted, marginTop: 36, textAlign: 'center', lineHeight: 1.5,
          }}>
            {data.subtitle}
          </div>
        )}

        {/* Decorative stat icons */}
        <div style={{
          display: 'flex', gap: 40, marginTop: 60,
        }}>
          {[
            { icon: '📊', value: '10x', color: c.primary },
            { icon: '📈', value: '99%', color: c.green },
            { icon: '⚡', value: 'Fast', color: c.orange },
          ].map((stat, i) => (
            <div key={i} style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
            }}>
              <div style={{
                width: 64, height: 64, borderRadius: '50%',
                background: `${stat.color}15`, border: `2px solid ${stat.color}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 30,
              }}>
                {stat.icon}
              </div>
              <div style={{
                fontSize: 24, fontWeight: 800, color: stat.color,
                fontFamily: 'Arial, sans-serif',
              }}>
                {stat.value}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Brand footer */}
      <div style={{
        height: 140, borderTop: `2px solid ${c.line}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexDirection: 'column', gap: 6, background: c.paper,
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
