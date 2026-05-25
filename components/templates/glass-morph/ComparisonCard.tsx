'use client';

import { ComparisonCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { clampText, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['glass-morph'];

export default function ComparisonCard({ data }: { data: ComparisonCardData }) {
  const brand = useBrand();
  const beforeText = clampText(data.beforeText || '', 150);
  const afterText = clampText(data.afterText || '', 150);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      display: 'flex', flexDirection: 'column' as const,
      background: `linear-gradient(160deg, ${c.bg} 0%, ${c.bgEnd} 100%)`,
      fontFamily: '"Noto Sans SC", -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif',
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 0,
      justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
    }}>
      {/* Glow orbs */}
      <div style={{
        position: 'absolute', top: -60, right: -60, width: 300, height: 300,
        borderRadius: '50%', background: 'rgba(167,139,250,0.15)', filter: 'blur(80px)',
      }} />
      <div style={{
        position: 'absolute', bottom: 200, left: -80, width: 280, height: 280,
        borderRadius: '50%', background: 'rgba(56,189,248,0.12)', filter: 'blur(60px)',
      }} />

      {/* Title bar */}
      <div style={{
        height: 120,
        background: c.paper, border: `1px solid ${c.paperBorder}`,
        backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)',
        margin: '30px 30px 0', borderRadius: 20,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <h2 style={{
          color: '#fff', fontSize: data.fontSizes?.titleFontSize || 38, fontWeight: 700, margin: 0,
          textShadow: '0 0 20px rgba(167,139,250,0.4)',
        }}>
          {data.title}
        </h2>
      </div>

      {data.sceneName && (
        <div style={{ textAlign: 'center', padding: '25px 0 15px' }}>
          <span style={{
            display: 'inline-block', background: c.primaryLight,
            border: `1px solid ${c.paperBorder}`,
            color: c.primary, fontSize: 26, fontWeight: 700,
            padding: '10px 30px', borderRadius: 20,
          }}>
            {data.sceneName}
          </span>
        </div>
      )}

      {/* Before - pink tinted glass */}
      <div style={{
        margin: '20px 60px', borderRadius: 20, padding: '35px 40px',
        background: 'rgba(255,107,181,0.08)', border: '1px solid rgba(255,107,181,0.25)',
        backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)',
        boxShadow: '0 8px 32px rgba(255,107,181,0.1)', position: 'relative',
      }}>
        <div style={{
          position: 'absolute', top: -18, left: 30,
          fontSize: 22, fontWeight: 700, color: '#fff',
          padding: '5px 20px', borderRadius: 12,
          background: 'linear-gradient(135deg, #ff6bb5, #c084fc)',
        }}>
          {data.beforeLabel || 'A'}
        </div>
        <p style={{ fontSize: data.fontSizes?.bodyFontSize || 26, color: 'rgba(255,255,255,0.85)', lineHeight: 1.7, whiteSpace: 'pre-line' }}>
          {beforeText}
        </p>
      </div>

      {/* After - blue tinted glass */}
      <div style={{
        margin: '20px 60px', borderRadius: 20, padding: '35px 40px',
        background: 'rgba(56,189,248,0.08)', border: '1px solid rgba(56,189,248,0.25)',
        backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)',
        boxShadow: '0 8px 32px rgba(56,189,248,0.1)', position: 'relative',
      }}>
        <div style={{
          position: 'absolute', top: -18, left: 30,
          fontSize: 22, fontWeight: 700, color: '#fff',
          padding: '5px 20px', borderRadius: 12,
          background: `linear-gradient(135deg, ${c.accent}, ${c.primary})`,
        }}>
          {data.afterLabel || 'B'}
        </div>
        <p style={{ fontSize: data.fontSizes?.bodyFontSize || 26, color: 'rgba(255,255,255,0.85)', lineHeight: 1.7, whiteSpace: 'pre-line' }}>
          {afterText}
        </p>
      </div>

      <div style={{
        position: 'absolute', bottom: 0, width: '100%',
        height: 80, background: 'rgba(0,0,0,0.3)',
        backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ color: '#fff', fontSize: 26 }}>{brand.footer}</span>
      </div>
    </div>
  );
}
