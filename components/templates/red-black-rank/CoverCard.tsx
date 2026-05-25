'use client';
import { CoverCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcTitleFontSize } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['red-black-rank'];

export default function CoverCard({ data }: { data: CoverCardData }) {
  const brand = useBrand();
  const mainSize = calcTitleFontSize(data.titleMain || '', 72, 920, data.fontSizes?.titleFontSize);
  const accentSize = calcTitleFontSize(data.titleAccent || '', 96, 920, data.fontSizes?.titleFontSize);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: `linear-gradient(160deg, ${c.bg} 0%, #111111 50%, ${c.paper} 100%)`,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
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
          background: `linear-gradient(135deg, ${c.primary}, ${c.primaryLight})`,
          color: '#fff', fontSize: 28, fontWeight: 700,
          padding: '14px 44px', borderRadius: 30, letterSpacing: 3,
          marginBottom: 50,
          boxShadow: `0 4px 20px rgba(229,57,53,0.4)`,
        }}>
          {data.badge}
        </div>
      )}

      {/* Title */}
      <div style={{
        textAlign: 'center',
        maxWidth: 920, wordBreak: 'break-all' as const,
      }}>
        <div style={{
          fontSize: mainSize, fontWeight: 900, color: c.ink, lineHeight: 1.3,
          textShadow: '0 2px 8px rgba(0,0,0,0.5)',
        }}>
          {data.titleMain}
        </div>
        {data.titleAccent && (
          <div style={{
            fontSize: accentSize, fontWeight: 900, lineHeight: 1.4,
            color: c.primary,
            textShadow: `0 0 30px rgba(229,57,53,0.5), 0 2px 4px rgba(0,0,0,0.3)`,
            borderBottom: `4px solid ${c.gold}`,
            paddingBottom: 12,
            display: 'inline-block',
          }}>
            {data.titleAccent}
          </div>
        )}
      </div>

      {/* Subtitle */}
      {data.subtitle && (
        <div style={{
          textAlign: 'center',
          fontSize: data.fontSizes?.bodyFontSize || 38, fontWeight: 600, color: c.gold,
          marginTop: 40, letterSpacing: 2,
        }}>
          {data.subtitle}
        </div>
      )}

      {/* Footer */}
      <div style={{
        position: 'absolute', bottom: 0, width: '100%', height: 180,
        background: 'rgba(0,0,0,0.6)',
        borderTop: `3px solid ${c.primary}`,
        display: 'flex', alignItems: 'center', padding: '0 80px', gap: 30,
      }}>
        <div>
          <div style={{ fontSize: 46, fontWeight: 900, color: c.ink }}>{brand.name}</div>
          <div style={{ fontSize: 24, color: c.gold, marginTop: 8 }}>{brand.slogan}</div>
        </div>
      </div>
    </div>
  );
}
