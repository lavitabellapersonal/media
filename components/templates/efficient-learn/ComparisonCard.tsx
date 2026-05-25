'use client';


import { ComparisonCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { clampText, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['efficient-learn'];

export default function ComparisonCard({ data }: { data: ComparisonCardData }) {
  const brand = useBrand();
  const beforeText = clampText(data.beforeText || '', 150);
  const afterText = clampText(data.afterText || '', 150);
  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      display: 'flex', flexDirection: 'column' as const,
      background: c.bg,
      fontFamily: '"Noto Sans SC", -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif',
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 0,
      paddingLeft: 0,
      paddingRight: 0,
      justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
    }}>
      {/* Header */}
      <div style={{
        background: `linear-gradient(135deg, ${c.primary}, ${c.accent})`,
        height: 120, display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <h2 style={{ color: '#fff', fontSize: data.fontSizes?.titleFontSize || 40, fontWeight: 700, margin: 0 }}>
          🔍 {data.title}
        </h2>
      </div>

      {/* Scene badge */}
      {data.sceneName && (
        <div style={{ textAlign: 'center', marginTop: 35 }}>
          <span style={{
            display: 'inline-block', background: c.primaryLight,
            color: c.primary, fontSize: 26, fontWeight: 700,
            padding: '10px 32px', borderRadius: 20,
          }}>
            📋 {data.sceneName}
          </span>
        </div>
      )}

      {/* Before section - gray/muted tones */}
      <div style={{
        margin: '30px 60px 0', borderRadius: 20, overflow: 'hidden',
        border: `2px solid ${c.line}`,
        background: '#F5F5F4',
      }}>
        <div style={{
          background: c.muted, padding: '16px 30px',
          display: 'flex', alignItems: 'center', gap: 10,
        }}>
          <span style={{
            fontSize: 26, fontWeight: 700, color: '#fff',
          }}>
            {data.beforeLabel || 'BEFORE'}
          </span>
        </div>
        <div style={{ padding: '28px 30px' }}>
          <p style={{
            fontSize: data.fontSizes?.bodyFontSize || 26, color: '#57534E', lineHeight: 1.8,
            whiteSpace: 'pre-line', margin: 0,
          }}>
            {beforeText}
          </p>
        </div>
      </div>

      {/* Progress arrow between sections */}
      <div style={{
        textAlign: 'center', margin: '20px 0',
        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12,
      }}>
        <div style={{
          height: 3, width: 80, background: c.progressBg, borderRadius: 2,
        }} />
        <div style={{
          width: 56, height: 56, borderRadius: '50%',
          background: `linear-gradient(135deg, ${c.primary}, ${c.accent})`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 28, color: '#fff', fontWeight: 900,
        }}>
          ↓
        </div>
        <div style={{
          height: 3, width: 80, background: c.progressBg, borderRadius: 2,
        }} />
      </div>

      {/* After section - orange/energetic tones */}
      <div style={{
        margin: '0 60px', borderRadius: 20, overflow: 'hidden',
        border: `2px solid ${c.primary}`,
        background: c.paper,
      }}>
        <div style={{
          background: `linear-gradient(90deg, ${c.primary}, ${c.accent})`,
          padding: '16px 30px',
          display: 'flex', alignItems: 'center', gap: 10,
        }}>
          <span style={{
            fontSize: 26, fontWeight: 700, color: '#fff',
          }}>
            {data.afterLabel || 'AFTER'}
          </span>
        </div>
        <div style={{ padding: '28px 30px' }}>
          <p style={{
            fontSize: data.fontSizes?.bodyFontSize || 26, color: c.ink, lineHeight: 1.8,
            whiteSpace: 'pre-line', margin: 0,
          }}>
            {afterText}
          </p>
        </div>
      </div>

      {/* Footer */}
      <div style={{
        position: 'absolute', bottom: 0, width: '100%', height: 80,
        background: `linear-gradient(90deg, ${c.primary}, ${c.accent})`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ color: '#fff', fontSize: 26 }}>{brand.footer}</span>
      </div>
    </div>
  );
}
