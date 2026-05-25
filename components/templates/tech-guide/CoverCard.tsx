'use client';


import { CoverCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcTitleFontSize } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['tech-guide'];

export default function CoverCard({ data }: { data: CoverCardData }) {
  const brand = useBrand();
  const mainSize = calcTitleFontSize(data.titleMain || '', 80, 920, data.fontSizes?.titleFontSize);
  const accentSize = calcTitleFontSize(data.titleAccent || '', 82, 920, data.fontSizes?.titleFontSize);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: `linear-gradient(170deg, ${c.bg} 0%, #0B1120 50%, ${c.paper} 100%)`,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      display: 'flex', flexDirection: 'column',
      justifyContent: 'center',
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 180,
      paddingLeft: 80,
      paddingRight: 80,
    }}>
      {/* Terminal top bar */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 12, marginBottom: 60,
      }}>
        <div style={{ width: 20, height: 20, borderRadius: '50%', background: '#FF5F57' }} />
        <div style={{ width: 20, height: 20, borderRadius: '50%', background: '#FFBD2E' }} />
        <div style={{ width: 20, height: 20, borderRadius: '50%', background: '#28CA42' }} />
        <span style={{ fontSize: 22, color: c.muted, marginLeft: 16, fontFamily: 'monospace' }}>
          ~/tech-guide
        </span>
      </div>

      {/* Badge */}
      {data.badge && (
        <div style={{
          background: c.green, color: c.greenDark,
          fontSize: 26, fontWeight: 800, padding: '10px 32px',
          borderRadius: 8, letterSpacing: 2, marginBottom: 50,
          display: 'inline-block', alignSelf: 'flex-start',
          fontFamily: 'monospace',
        }}>
          {data.badge}
        </div>
      )}

      {/* Main Title with terminal prompt */}
      <div style={{ marginTop: 20, maxWidth: 920, wordBreak: 'break-all' as const }}>
        <div style={{
          fontSize: mainSize, fontWeight: 900, color: c.ink, lineHeight: 1.3,
          display: 'flex', alignItems: 'flex-start', gap: 16,
        }}>
          <span style={{ color: c.green, fontFamily: 'monospace', fontSize: 72 }}>&gt;</span>
          <span>{data.titleMain}</span>
        </div>
        {data.titleAccent && (
          <div style={{
            fontSize: accentSize, fontWeight: 900, lineHeight: 1.3, marginTop: 16,
            color: c.primary,
            textShadow: `0 0 40px rgba(56, 189, 248, 0.3)`,
            paddingLeft: 56,
          }}>
            {data.titleAccent}
          </div>
        )}
      </div>

      {/* Subtitle */}
      {data.subtitle && (
        <div style={{
          fontSize: data.fontSizes?.bodyFontSize || 36, fontWeight: 500, color: c.muted,
          marginTop: 50, lineHeight: 1.6, paddingLeft: 56,
          fontFamily: 'monospace',
          borderLeft: `3px solid ${c.line}`,
          paddingTop: 8, paddingBottom: 8,
          marginLeft: 0, paddingRight: 20,
        }}>
          <span style={{ color: c.codeText }}>// </span>{data.subtitle}
        </div>
      )}

      {/* Decorative code lines */}
      <div style={{
        position: 'absolute', bottom: 220, left: 80, right: 80,
        opacity: 0.15, fontFamily: 'monospace', fontSize: 20, color: c.primary,
        lineHeight: 2,
      }}>
        {`import { AI } from 'future';`}<br />
        {`const result = await AI.generate();`}<br />
        {`console.log(result.output);`}
      </div>

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        height: 160, background: c.codeBg,
        borderTop: `2px solid ${c.line}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexDirection: 'column', gap: 8,
      }}>
        <div style={{ fontSize: 40, fontWeight: 900, color: c.primary }}>
          {brand.name}
        </div>
        <div style={{ fontSize: 22, color: c.muted, fontFamily: 'monospace' }}>
          {brand.slogan}
        </div>
      </div>
    </div>
  );
}
