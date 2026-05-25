'use client';

import { ComparisonCardData } from '@/lib/types';

import { clampText, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

export default function ComparisonCard({ data }: { data: ComparisonCardData }) {
  const brand = useBrand();
  const beforeText = clampText(data.beforeText || '', 150);
  const afterText = clampText(data.afterText || '', 150);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      display: 'flex', flexDirection: 'column' as const,
      background: '#0a0a1a',
      fontFamily: '"Noto Sans SC", -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif',
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 0,
      paddingLeft: 0,
      paddingRight: 0,
      justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
    }}>
      {/* Header */}
      <div style={{
        height: 120,
        background: 'rgba(0,240,255,0.08)',
        borderBottom: '2px solid rgba(0,240,255,0.3)',
        boxShadow: '0 4px 30px rgba(0,240,255,0.1)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <h2 style={{
          color: '#00f0ff', fontSize: data.fontSizes?.titleFontSize || 38, fontWeight: 700, margin: 0,
          textShadow: '0 0 15px rgba(0,240,255,0.5)',
        }}>
          {data.title}
        </h2>
      </div>

      {/* Scene name badge */}
      {data.sceneName && (
        <div style={{ textAlign: 'center', padding: '25px 0 15px' }}>
          <span style={{
            display: 'inline-block', background: 'rgba(0,240,255,0.08)',
            color: '#00f0ff', fontSize: 26, fontWeight: 700,
            padding: '10px 30px', borderRadius: 20,
            border: '1px solid rgba(0,240,255,0.3)',
            boxShadow: '0 0 10px rgba(0,240,255,0.2)',
            textShadow: '0 0 8px rgba(0,240,255,0.4)',
          }}>
            {data.sceneName}
          </span>
        </div>
      )}

      {/* Before section - red/magenta neon */}
      <div style={{
        margin: '20px 60px', borderRadius: 20, padding: '35px 40px',
        background: 'rgba(255,0,255,0.05)',
        border: '2px solid rgba(255,0,255,0.5)',
        boxShadow: '0 0 20px rgba(255,0,255,0.15), inset 0 0 20px rgba(255,0,255,0.05)',
        position: 'relative',
      }}>
        <div style={{
          position: 'absolute', top: -18, left: 30,
          fontSize: 22, fontWeight: 700, color: '#fff',
          padding: '5px 20px', borderRadius: 12,
          background: '#ff00ff',
          boxShadow: '0 0 12px rgba(255,0,255,0.5)',
          textShadow: '0 0 8px rgba(255,255,255,0.5)',
        }}>
          {data.beforeLabel || 'Before'}
        </div>
        <p style={{
          fontSize: data.fontSizes?.bodyFontSize || 26, color: 'rgba(255,255,255,0.85)',
          lineHeight: 1.7, whiteSpace: 'pre-line',
          textShadow: '0 0 4px rgba(255,255,255,0.1)',
        }}>
          {beforeText}
        </p>
      </div>

      {/* VS divider */}
      <div style={{
        textAlign: 'center', padding: '10px 0',
      }}>
        <span style={{
          display: 'inline-block', fontSize: 36, fontWeight: 900,
          color: '#4d7fff',
          textShadow: '0 0 20px rgba(77,127,255,0.6), 0 0 40px rgba(77,127,255,0.3)',
          letterSpacing: 6,
        }}>
          VS
        </span>
      </div>

      {/* After section - cyan/green neon */}
      <div style={{
        margin: '20px 60px', borderRadius: 20, padding: '35px 40px',
        background: 'rgba(0,240,255,0.05)',
        border: '2px solid rgba(0,240,255,0.5)',
        boxShadow: '0 0 20px rgba(0,240,255,0.15), inset 0 0 20px rgba(0,240,255,0.05)',
        position: 'relative',
      }}>
        <div style={{
          position: 'absolute', top: -18, left: 30,
          fontSize: 22, fontWeight: 700, color: '#fff',
          padding: '5px 20px', borderRadius: 12,
          background: '#00f0ff',
          boxShadow: '0 0 12px rgba(0,240,255,0.5)',
          textShadow: '0 0 8px rgba(0,0,0,0.3)',
        }}>
          {data.afterLabel || 'After'}
        </div>
        <p style={{
          fontSize: data.fontSizes?.bodyFontSize || 26, color: 'rgba(255,255,255,0.85)',
          lineHeight: 1.7, whiteSpace: 'pre-line',
          textShadow: '0 0 4px rgba(255,255,255,0.1)',
        }}>
          {afterText}
        </p>
      </div>

      {/* Footer */}
      <div style={{
        position: 'absolute', bottom: 0, width: '100%',
        height: 80, background: 'rgba(0,0,0,0.6)',
        borderTop: '1px solid rgba(0,240,255,0.2)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ color: '#00f0ff', fontSize: 26, textShadow: '0 0 8px rgba(0,240,255,0.3)' }}>{brand.footer}</span>
      </div>
    </div>
  );
}
