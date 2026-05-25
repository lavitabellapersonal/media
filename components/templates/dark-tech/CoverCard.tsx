'use client';


import { CoverCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcTitleFontSize } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['dark-tech'];

export default function CoverCard({ data }: { data: CoverCardData }) {
  const brand = useBrand();
  const mainSize = calcTitleFontSize(data.titleMain || '', 72, 920, data.fontSizes?.titleFontSize);
  const accentSize = calcTitleFontSize(data.titleAccent || '', 96, 920, data.fontSizes?.titleFontSize);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: `linear-gradient(160deg, ${c.bg} 0%, ${c.bgMid} 40%, ${c.bgDeep} 100%)`,
      fontFamily: '"Noto Sans SC", -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif',
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center',
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 200,
      paddingLeft: 80,
      paddingRight: 80,
    }}>
      {/* Badge */}
      {data.badge && (
        <div style={{
          background: `linear-gradient(135deg, ${c.red}, ${c.redLight})`,
          color: '#fff', fontSize: 28, fontWeight: 700,
          padding: '12px 40px', borderRadius: 30, letterSpacing: 2,
          marginBottom: 50,
        }}>
          🔥 {data.badge}
        </div>
      )}

      {/* Title */}
      <div style={{
        textAlign: 'center',
        maxWidth: 920, wordBreak: 'break-all' as const,
      }}>
        <div style={{
          fontSize: mainSize, fontWeight: 900, color: '#fff', lineHeight: 1.3,
        }}>
          {data.titleMain}
        </div>
        {data.titleAccent && (
          <div style={{
            fontSize: accentSize, fontWeight: 900, lineHeight: 1.4,
            background: `linear-gradient(135deg, ${c.yellow}, ${c.red})`,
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
          fontSize: data.fontSizes?.bodyFontSize || 42, fontWeight: 700, color: c.yellow,
          marginTop: 40,
        }}>
          {data.subtitle}
        </div>
      )}

      {/* Footer */}
      <div style={{
        position: 'absolute', bottom: 0, width: '100%', height: 200,
        background: 'rgba(0,0,0,0.4)',
        display: 'flex', alignItems: 'center', padding: '0 80px', gap: 30,
      }}>
        <div>
          <div style={{ fontSize: 48, fontWeight: 900, color: '#fff' }}>{brand.name}</div>
          <div style={{ fontSize: 24, color: c.yellow, marginTop: 8 }}>{brand.slogan}</div>
        </div>
      </div>
    </div>
  );
}
