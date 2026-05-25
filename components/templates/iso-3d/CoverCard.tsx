'use client';

import { CoverCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcTitleFontSize } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['iso-3d'];

export default function CoverCard({ data }: { data: CoverCardData }) {
  const brand = useBrand();
  const mainSize = calcTitleFontSize(data.titleMain || '', 84, 920, data.fontSizes?.titleFontSize);
  const accentSize = calcTitleFontSize(data.titleAccent || '', 84, 920, data.fontSizes?.titleFontSize);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: `linear-gradient(160deg, ${c.bg} 0%, ${c.bgEnd} 100%)`,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center',
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 200,
      paddingLeft: 80,
      paddingRight: 80,
    }}>
      {/* Geometric decorations */}
      <div style={{
        position: 'absolute', top: 80, left: 60,
        width: 40, height: 40, borderRadius: '50%',
        background: c.accent, opacity: 0.3,
      }} />
      <div style={{
        position: 'absolute', top: 200, right: 100,
        width: 24, height: 24, borderRadius: '50%',
        background: c.secondary, opacity: 0.4,
      }} />
      <div style={{
        position: 'absolute', bottom: 300, left: 120,
        width: 16, height: 16,
        background: c.primary, opacity: 0.3,
        transform: 'rotate(45deg)',
      }} />

      {/* Badge */}
      {data.badge && (
        <div style={{
          background: c.primary, color: '#fff',
          fontSize: 28, fontWeight: 700, padding: '12px 40px',
          borderRadius: 30, letterSpacing: 2, marginBottom: 50,
          boxShadow: '0 6px 20px rgba(108,99,255,0.3)',
        }}>
          {data.badge}
        </div>
      )}

      {/* 3D floating title panel */}
      <div style={{
        textAlign: 'center', maxWidth: 920, wordBreak: 'break-all' as const,
        background: c.paper, borderRadius: 24, padding: '60px 50px',
        boxShadow: '0 10px 30px rgba(108,99,255,0.2), 0 4px 12px rgba(0,0,0,0.15)',
        transform: 'perspective(1000px) rotateY(-2deg)',
      }}>
        <div style={{
          fontSize: mainSize, fontWeight: 900, color: c.primary, lineHeight: 1.3,
        }}>
          {data.titleMain}
        </div>
        {data.titleAccent && (
          <div style={{
            fontSize: accentSize, fontWeight: 900, lineHeight: 1.3, marginTop: 16,
            color: c.secondary,
          }}>
            {data.titleAccent}
          </div>
        )}

        {/* Subtitle inside panel */}
        {data.subtitle && (
          <div style={{
            fontSize: data.fontSizes?.bodyFontSize || 36, fontWeight: 600, color: c.muted,
            marginTop: 30, lineHeight: 1.5,
          }}>
            {data.subtitle}
          </div>
        )}
      </div>

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 0, width: '100%', height: 200,
        background: 'rgba(0,0,0,0.3)',
        display: 'flex', alignItems: 'center', padding: '0 80px', gap: 30,
      }}>
        <div>
          <div style={{ fontSize: 48, fontWeight: 900, color: '#fff' }}>{brand.name}</div>
          <div style={{ fontSize: 24, color: c.accent, marginTop: 8 }}>{brand.slogan}</div>
        </div>
      </div>
    </div>
  );
}
