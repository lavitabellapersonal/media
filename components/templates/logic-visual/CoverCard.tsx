'use client';


import { CoverCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcTitleFontSize } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['logic-visual'];

export default function CoverCard({ data }: { data: CoverCardData }) {
  const brand = useBrand();
  const mainSize = calcTitleFontSize(data.titleMain || '', 80, 920, data.fontSizes?.titleFontSize);
  const accentSize = calcTitleFontSize(data.titleAccent || '', 80, 920, data.fontSizes?.titleFontSize);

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
    }}>
      {/* Decorative connecting lines */}
      <div style={{
        position: 'absolute', top: 0, left: '50%', width: 3,
        height: 80, background: c.primary, opacity: 0.3,
      }} />

      {/* Badge node */}
      {data.badge && (
        <div style={{
          background: c.primaryLight, color: c.primary,
          fontSize: 26, fontWeight: 800, padding: '12px 36px',
          borderRadius: 30, letterSpacing: 2, marginBottom: 20,
          border: `2px solid ${c.primary}`,
        }}>
          {data.badge}
        </div>
      )}

      {/* Connecting line */}
      <div style={{
        width: 3, height: 40, background: c.primary, opacity: 0.4,
        marginBottom: 20,
      }} />

      {/* Main title node */}
      <div style={{
        background: c.paper, borderRadius: 24,
        border: `3px solid ${c.nodeStroke}`,
        padding: '40px 60px', textAlign: 'center',
        boxShadow: '0 8px 32px rgba(124, 58, 237, 0.1)',
        maxWidth: 920, wordBreak: 'break-all' as const,
      }}>
        <div style={{
          fontSize: mainSize, fontWeight: 900, color: c.ink, lineHeight: 1.3,
        }}>
          {data.titleMain}
        </div>
        {data.titleAccent && (
          <div style={{
            fontSize: accentSize, fontWeight: 900, lineHeight: 1.3, marginTop: 12,
            color: c.primary,
          }}>
            {data.titleAccent}
          </div>
        )}
      </div>

      {/* Connecting line */}
      <div style={{
        width: 3, height: 40, background: c.secondary, opacity: 0.5,
        marginTop: 20,
      }} />

      {/* Subtitle as secondary node */}
      {data.subtitle && (
        <div style={{
          background: c.secondaryLight, color: c.ink,
          fontSize: data.fontSizes?.bodyFontSize || 36, fontWeight: 600, padding: '20px 48px',
          borderRadius: 16, marginTop: 0, textAlign: 'center',
          lineHeight: 1.5, border: `2px solid ${c.secondary}`,
        }}>
          {data.subtitle}
        </div>
      )}

      {/* Decorative side nodes */}
      <div style={{
        position: 'absolute', top: 350, left: 50,
        width: 24, height: 24, borderRadius: '50%',
        border: `3px solid ${c.primary}`, opacity: 0.2,
      }} />
      <div style={{
        position: 'absolute', top: 346, left: 74,
        width: 80, height: 3, background: c.primary, opacity: 0.15,
      }} />
      <div style={{
        position: 'absolute', top: 500, right: 50,
        width: 24, height: 24, borderRadius: '50%',
        border: `3px solid ${c.secondary}`, opacity: 0.2,
      }} />
      <div style={{
        position: 'absolute', top: 496, right: 74,
        width: 80, height: 3, background: c.secondary, opacity: 0.15,
      }} />

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        height: 160,
        background: c.paper,
        borderTop: `2px solid ${c.line}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexDirection: 'column', gap: 8,
      }}>
        <div style={{ fontSize: 40, fontWeight: 900, color: c.primary }}>
          {brand.name}
        </div>
        <div style={{ fontSize: 22, color: c.muted }}>
          {brand.slogan}
        </div>
      </div>
    </div>
  );
}
