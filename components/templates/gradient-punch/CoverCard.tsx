'use client';
import { CoverCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcTitleFontSize } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['gradient-punch'];

export default function CoverCard({ data }: { data: CoverCardData }) {
  const brand = useBrand();
  const mainSize = calcTitleFontSize(data.titleMain || '', 96, 900, data.fontSizes?.titleFontSize);
  const accentSize = calcTitleFontSize(data.titleAccent || '', 84, 900, data.fontSizes?.titleFontSize);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: `linear-gradient(135deg, ${c.bg}, ${c.bgEnd})`,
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
          background: 'rgba(255,255,255,0.2)',
          backdropFilter: 'blur(10px)',
          color: c.ink,
          fontSize: 26, fontWeight: 700,
          padding: '12px 36px', borderRadius: 30,
          marginBottom: 50, letterSpacing: 2,
          border: `1px solid ${c.line}`,
        }}>
          {data.badge}
        </div>
      )}

      {/* Main Title */}
      <div style={{
        fontSize: mainSize, fontWeight: 900, color: c.ink,
        lineHeight: 1.25, textAlign: 'center',
        maxWidth: 920, wordBreak: 'break-all' as const,
        textShadow: '0 2px 20px rgba(0,0,0,0.15)',
      }}>
        {data.titleMain}
      </div>

      {/* Accent Title with pink highlight */}
      {data.titleAccent && (
        <div style={{
          fontSize: accentSize, fontWeight: 900, color: c.ink,
          lineHeight: 1.3, textAlign: 'center', marginTop: 24,
          position: 'relative',
        }}>
          <span style={{
            background: c.primary,
            padding: '4px 16px',
            borderRadius: 8,
          }}>
            {data.titleAccent}
          </span>
        </div>
      )}

      {/* Subtitle */}
      {data.subtitle && (
        <div style={{
          fontSize: data.fontSizes?.bodyFontSize || 36,
          color: c.muted, marginTop: 50,
          textAlign: 'center', lineHeight: 1.5, fontWeight: 600,
        }}>
          {data.subtitle}
        </div>
      )}

      {/* Brand footer with frosted glass */}
      <div style={{
        position: 'absolute', bottom: 40, left: 80, right: 80,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        gap: 16,
        background: 'rgba(255,255,255,0.1)',
        backdropFilter: 'blur(10px)',
        borderRadius: 20,
        padding: '18px 0',
        border: `1px solid ${c.line}`,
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
