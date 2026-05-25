'use client';

import { CoverCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcTitleFontSize } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['blueprint'];
const mono = '"SF Mono", Menlo, "Courier New", monospace';
const gridBg = `repeating-linear-gradient(0deg, transparent, transparent 39px, ${c.grid} 39px, ${c.grid} 40px), repeating-linear-gradient(90deg, transparent, transparent 39px, ${c.grid} 39px, ${c.grid} 40px)`;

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
      {/* Grid overlay */}
      <div style={{
        position: 'absolute', inset: 0,
        backgroundImage: gridBg,
      }} />

      {/* Badge */}
      {data.badge && (
        <div style={{
          position: 'relative',
          fontFamily: mono, background: 'transparent',
          border: `2px dashed ${c.accent}`,
          color: c.accent, fontSize: 26, fontWeight: 700,
          padding: '10px 36px', borderRadius: 4, letterSpacing: 2,
          marginBottom: 50,
        }}>
          {data.badge}
        </div>
      )}

      {/* Title */}
      <div style={{
        textAlign: 'center', maxWidth: 920, wordBreak: 'break-all' as const,
        position: 'relative',
      }}>
        <div style={{
          fontSize: mainSize, fontWeight: 900, color: '#fff', lineHeight: 1.3,
        }}>
          {data.titleMain}
        </div>
        {data.titleAccent && (
          <div style={{
            fontSize: accentSize, fontWeight: 900, lineHeight: 1.4,
            color: c.primary,
          }}>
            {data.titleAccent}
          </div>
        )}
      </div>

      {/* Subtitle */}
      {data.subtitle && (
        <div style={{
          position: 'relative',
          textAlign: 'center',
          fontSize: data.fontSizes?.bodyFontSize || 42, fontWeight: 700,
          color: c.accent, marginTop: 40,
          fontFamily: mono,
        }}>
          {data.subtitle}
        </div>
      )}

      {/* Footer */}
      <div style={{
        position: 'absolute', bottom: 0, width: '100%', height: 200,
        background: 'rgba(10,36,99,0.85)',
        borderTop: `2px solid ${c.line}`,
        display: 'flex', alignItems: 'center', padding: '0 80px', gap: 30,
      }}>
        <div>
          <div style={{ fontSize: 48, fontWeight: 900, color: '#fff' }}>{brand.name}</div>
          <div style={{ fontFamily: mono, fontSize: 22, color: c.primary, marginTop: 8 }}>{brand.slogan}</div>
        </div>
      </div>
    </div>
  );
}
