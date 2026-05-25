'use client';

import { CoverCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcTitleFontSize } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['aurora-glow'];

export default function CoverCard({ data }: { data: CoverCardData }) {
  const brand = useBrand();
  const mainSize = calcTitleFontSize(data.titleMain || '', 72, 920, data.fontSizes?.titleFontSize);
  const accentSize = calcTitleFontSize(data.titleAccent || '', 96, 920, data.fontSizes?.titleFontSize);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg,
      fontFamily: '"Noto Sans SC", -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif',
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center',
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 200,
      paddingLeft: 80,
      paddingRight: 80,
    }}>
      {/* Aurora blobs */}
      <div style={{
        position: 'absolute', top: -150, left: -100, width: 600, height: 600,
        borderRadius: '50%', background: `radial-gradient(circle, ${c.glow1}33 0%, transparent 70%)`,
        filter: 'blur(40px)',
      }} />
      <div style={{
        position: 'absolute', top: 200, right: -150, width: 500, height: 500,
        borderRadius: '50%', background: `radial-gradient(circle, ${c.glow2}33 0%, transparent 70%)`,
        filter: 'blur(50px)',
      }} />
      <div style={{
        position: 'absolute', bottom: 100, left: 100, width: 450, height: 450,
        borderRadius: '50%', background: `radial-gradient(circle, ${c.glow3}28 0%, transparent 70%)`,
        filter: 'blur(60px)',
      }} />
      <div style={{
        position: 'absolute', bottom: -100, right: 200, width: 400, height: 400,
        borderRadius: '50%', background: `radial-gradient(circle, ${c.glow4}28 0%, transparent 70%)`,
        filter: 'blur(50px)',
      }} />

      {/* Badge */}
      {data.badge && (
        <div style={{
          background: c.paper,
          border: `1px solid ${c.line}`,
          color: c.primary, fontSize: 28, fontWeight: 700,
          padding: '12px 40px', borderRadius: 30, letterSpacing: 2,
          marginBottom: 50,
          textShadow: `0 0 20px ${c.glow2}`,
        }}>
          {data.badge}
        </div>
      )}

      {/* Title */}
      <div style={{
        textAlign: 'center', maxWidth: 920, wordBreak: 'break-all' as const,
      }}>
        <div style={{
          fontSize: mainSize, fontWeight: 900, color: '#fff', lineHeight: 1.3,
          textShadow: `0 0 40px ${c.glow2}66`,
        }}>
          {data.titleMain}
        </div>
        {data.titleAccent && (
          <div style={{
            fontSize: accentSize, fontWeight: 900, lineHeight: 1.4,
            background: `linear-gradient(135deg, ${c.glow1}, ${c.primary}, ${c.glow3})`,
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}>
            {data.titleAccent}
          </div>
        )}
      </div>

      {/* Subtitle */}
      {data.subtitle && (
        <div style={{
          textAlign: 'center',
          fontSize: data.fontSizes?.bodyFontSize || 42, fontWeight: 700,
          color: c.accent, marginTop: 40,
          textShadow: `0 0 25px ${c.glow4}`,
        }}>
          {data.subtitle}
        </div>
      )}

      {/* Footer */}
      <div style={{
        position: 'absolute', bottom: 0, width: '100%', height: 200,
        background: 'rgba(0,0,0,0.35)',
        display: 'flex', alignItems: 'center', padding: '0 80px', gap: 30,
      }}>
        <div>
          <div style={{ fontSize: 48, fontWeight: 900, color: '#fff', textShadow: `0 0 25px ${c.glow2}66` }}>{brand.name}</div>
          <div style={{ fontSize: 24, color: c.primary, marginTop: 8 }}>{brand.slogan}</div>
        </div>
      </div>
    </div>
  );
}
