'use client';
import { ComparisonCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { clampText, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['red-black-rank'];

export default function ComparisonCard({ data }: { data: ComparisonCardData }) {
  const brand = useBrand();
  const beforeText = clampText(data.beforeText || '', 150);
  const afterText = clampText(data.afterText || '', 150);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      display: 'flex', flexDirection: 'column' as const,
      background: c.bg,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 0,
      justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
    }}>
      {/* Header */}
      <div style={{
        height: 120, background: `linear-gradient(135deg, ${c.primary}, ${c.primaryLight})`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <h2 style={{
          color: '#fff', fontSize: data.fontSizes?.titleFontSize || 40, fontWeight: 800, margin: 0,
          textShadow: '0 2px 6px rgba(0,0,0,0.3)',
        }}>
          {data.title}
        </h2>
      </div>

      {/* Scene name */}
      {data.sceneName && (
        <div style={{ textAlign: 'center', padding: '25px 0 15px' }}>
          <span style={{
            display: 'inline-block', background: c.cardBg,
            color: c.gold, fontSize: 26, fontWeight: 700,
            padding: '10px 30px', borderRadius: 20,
            border: `1px solid ${c.line}`,
          }}>
            {data.sceneName}
          </span>
        </div>
      )}

      {/* Before - red tint */}
      <div style={{
        margin: '20px 60px', borderRadius: 20, padding: '35px 40px',
        background: 'rgba(229,57,53,0.08)',
        border: `2px solid ${c.primary}`,
        position: 'relative',
      }}>
        <div style={{
          position: 'absolute', top: -18, left: 30,
          fontSize: 22, fontWeight: 700, color: '#fff',
          padding: '5px 22px', borderRadius: 12,
          background: c.primary,
        }}>
          {data.beforeLabel || 'BEFORE'}
        </div>
        <p style={{
          fontSize: data.fontSizes?.bodyFontSize || 28, color: 'rgba(255,255,255,0.8)',
          lineHeight: 1.7, whiteSpace: 'pre-line' as const, margin: 0,
        }}>
          {beforeText}
        </p>
      </div>

      {/* After - green tint */}
      <div style={{
        margin: '20px 60px', borderRadius: 20, padding: '35px 40px',
        background: 'rgba(76,175,80,0.08)',
        border: `2px solid ${c.green}`,
        position: 'relative',
      }}>
        <div style={{
          position: 'absolute', top: -18, left: 30,
          fontSize: 22, fontWeight: 700, color: '#fff',
          padding: '5px 22px', borderRadius: 12,
          background: c.green,
        }}>
          {data.afterLabel || 'AFTER'}
        </div>
        <p style={{
          fontSize: data.fontSizes?.bodyFontSize || 28, color: 'rgba(255,255,255,0.85)',
          lineHeight: 1.7, whiteSpace: 'pre-line' as const, margin: 0,
        }}>
          {afterText}
        </p>
      </div>

      {/* Footer */}
      <div style={{
        position: 'absolute', bottom: 0, width: '100%',
        height: 70, background: c.cardBg, borderTop: `2px solid ${c.primary}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ color: c.muted, fontSize: 26 }}>{brand.footer}</span>
      </div>
    </div>
  );
}
