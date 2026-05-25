'use client';


import { CoverCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcTitleFontSize } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['efficient-learn'];

export default function CoverCard({ data }: { data: CoverCardData }) {
  const brand = useBrand();
  const mainSize = calcTitleFontSize(data.titleMain || '', 76, 920, data.fontSizes?.titleFontSize);
  const accentSize = calcTitleFontSize(data.titleAccent || '', 88, 920, data.fontSizes?.titleFontSize);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: `linear-gradient(160deg, ${c.bg} 0%, ${c.primaryLight} 60%, #FED7AA 100%)`,
      fontFamily: '"Noto Sans SC", -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif',
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center',
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 180,
      paddingLeft: 80,
      paddingRight: 80,
    }}>
      {/* Top decorative bar */}
      <div style={{
        position: 'absolute', top: 0, left: 0, width: '100%', height: 8,
        background: `linear-gradient(90deg, ${c.primary}, ${c.accent}, ${c.secondary})`,
      }} />

      {/* Badge */}
      {data.badge && (
        <div style={{ textAlign: 'center' }}>
          <span style={{
            display: 'inline-block',
            background: c.primary, color: '#fff',
            fontSize: 28, fontWeight: 700,
            padding: '12px 40px', borderRadius: 30,
            letterSpacing: 2,
          }}>
            🔥 {data.badge}
          </span>
        </div>
      )}

      {/* Title */}
      <div style={{
        textAlign: 'center', marginTop: 60, padding: '0',
        maxWidth: 920, wordBreak: 'break-all' as const,
      }}>
        <div style={{
          fontSize: mainSize, fontWeight: 900, color: c.ink, lineHeight: 1.3,
        }}>
          {data.titleMain}
        </div>
        {data.titleAccent && (
          <div style={{
            fontSize: accentSize, fontWeight: 900, color: c.primary, lineHeight: 1.3,
            marginTop: 16,
          }}>
            {data.titleAccent}
          </div>
        )}
      </div>

      {/* Progress bar decoration */}
      <div style={{
        marginTop: 50, width: 840, height: 20, borderRadius: 10,
        background: c.progressBg, position: 'relative', overflow: 'hidden',
      }}>
        <div style={{
          position: 'absolute', left: 0, top: 0, height: '100%', width: '75%',
          borderRadius: 10,
          background: `linear-gradient(90deg, ${c.progressFill}, ${c.accent})`,
        }} />
      </div>
      <div style={{
        textAlign: 'center', marginTop: 12,
        fontSize: 22, color: c.muted, fontWeight: 500,
      }}>
        学习进度 75%
      </div>

      {/* Subtitle */}
      {data.subtitle && (
        <div style={{
          textAlign: 'center', marginTop: 40,
          fontSize: data.fontSizes?.bodyFontSize || 36, fontWeight: 500, color: c.muted,
          padding: '0 100px',
        }}>
          {data.subtitle}
        </div>
      )}

      {/* Study icons decoration */}
      <div style={{
        display: 'flex', justifyContent: 'center', gap: 40,
        marginTop: 40,
      }}>
        {['📚', '✏️', '🎯', '💡'].map((icon, i) => (
          <div key={i} style={{
            width: 72, height: 72, borderRadius: 18,
            background: c.paper,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 36,
            boxShadow: '0 2px 10px rgba(0,0,0,0.06)',
          }}>
            {icon}
          </div>
        ))}
      </div>

      {/* Footer */}
      <div style={{
        position: 'absolute', bottom: 0, width: '100%', height: 160,
        background: `linear-gradient(135deg, ${c.primary}, ${c.accent})`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexDirection: 'column', gap: 8,
      }}>
        <div style={{ fontSize: 44, fontWeight: 900, color: '#fff' }}>{brand.name}</div>
        <div style={{ fontSize: 24, color: 'rgba(255,255,255,0.85)' }}>{brand.slogan}</div>
      </div>
    </div>
  );
}
