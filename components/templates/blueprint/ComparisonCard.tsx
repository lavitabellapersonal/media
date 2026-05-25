'use client';

import { ComparisonCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { clampText, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['blueprint'];
const mono = '"SF Mono", Menlo, "Courier New", monospace';
const gridBg = `repeating-linear-gradient(0deg, transparent, transparent 39px, ${c.grid} 39px, ${c.grid} 40px), repeating-linear-gradient(90deg, transparent, transparent 39px, ${c.grid} 39px, ${c.grid} 40px)`;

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
      justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
    }}>
      {/* Grid overlay */}
      <div style={{ position: 'absolute', inset: 0, backgroundImage: gridBg }} />

      {/* Header */}
      <div style={{
        position: 'relative',
        borderBottom: `2px solid ${c.line}`,
        padding: '35px 70px',
      }}>
        {/* Corner ticks */}
        <div style={{
          position: 'absolute', top: 10, left: 10,
          width: 20, height: 20,
          borderLeft: `2px solid ${c.primary}`, borderTop: `2px solid ${c.primary}`,
        }} />
        <div style={{
          position: 'absolute', top: 10, right: 10,
          width: 20, height: 20,
          borderRight: `2px solid ${c.primary}`, borderTop: `2px solid ${c.primary}`,
        }} />
        <h2 style={{
          color: '#fff', fontSize: data.fontSizes?.titleFontSize || 38, fontWeight: 700, margin: 0,
        }}>
          {data.title}
        </h2>
      </div>

      {data.sceneName && (
        <div style={{ position: 'relative', textAlign: 'center', padding: '25px 0 15px' }}>
          <span style={{
            fontFamily: mono, display: 'inline-block',
            border: `2px dashed ${c.accent}`,
            color: c.accent, fontSize: 24, fontWeight: 700,
            padding: '8px 24px', borderRadius: 4,
          }}>
            {data.sceneName}
          </span>
        </div>
      )}

      {/* Before panel */}
      <div style={{
        position: 'relative',
        margin: '20px 60px', borderRadius: 4, padding: '35px 40px',
        border: `1px dashed ${c.line}`,
        background: c.primaryLight,
      }}>
        {/* Corner ticks */}
        <div style={{ position: 'absolute', top: -1, left: -1, width: 14, height: 14, borderLeft: `2px solid ${c.red}`, borderTop: `2px solid ${c.red}` }} />
        <div style={{ position: 'absolute', top: -1, right: -1, width: 14, height: 14, borderRight: `2px solid ${c.red}`, borderTop: `2px solid ${c.red}` }} />
        <div style={{ position: 'absolute', bottom: -1, left: -1, width: 14, height: 14, borderLeft: `2px solid ${c.red}`, borderBottom: `2px solid ${c.red}` }} />
        <div style={{ position: 'absolute', bottom: -1, right: -1, width: 14, height: 14, borderRight: `2px solid ${c.red}`, borderBottom: `2px solid ${c.red}` }} />

        <div style={{
          position: 'absolute', top: -16, left: 24,
          fontFamily: mono, fontSize: 20, fontWeight: 700, color: '#fff',
          padding: '4px 16px', borderRadius: 4, background: c.red,
        }}>
          {data.beforeLabel || 'PLAN A'}
        </div>
        <p style={{ fontSize: data.fontSizes?.bodyFontSize || 26, color: 'rgba(255,255,255,0.9)', lineHeight: 1.7, whiteSpace: 'pre-line' }}>
          {beforeText}
        </p>
      </div>

      {/* After panel */}
      <div style={{
        position: 'relative',
        margin: '20px 60px', borderRadius: 4, padding: '35px 40px',
        border: `1px dashed ${c.line}`,
        background: c.primaryLight,
      }}>
        {/* Corner ticks */}
        <div style={{ position: 'absolute', top: -1, left: -1, width: 14, height: 14, borderLeft: `2px solid ${c.primary}`, borderTop: `2px solid ${c.primary}` }} />
        <div style={{ position: 'absolute', top: -1, right: -1, width: 14, height: 14, borderRight: `2px solid ${c.primary}`, borderTop: `2px solid ${c.primary}` }} />
        <div style={{ position: 'absolute', bottom: -1, left: -1, width: 14, height: 14, borderLeft: `2px solid ${c.primary}`, borderBottom: `2px solid ${c.primary}` }} />
        <div style={{ position: 'absolute', bottom: -1, right: -1, width: 14, height: 14, borderRight: `2px solid ${c.primary}`, borderBottom: `2px solid ${c.primary}` }} />

        <div style={{
          position: 'absolute', top: -16, left: 24,
          fontFamily: mono, fontSize: 20, fontWeight: 700, color: '#fff',
          padding: '4px 16px', borderRadius: 4, background: c.primary,
        }}>
          {data.afterLabel || 'PLAN B'}
        </div>
        <p style={{ fontSize: data.fontSizes?.bodyFontSize || 26, color: 'rgba(255,255,255,0.9)', lineHeight: 1.7, whiteSpace: 'pre-line' }}>
          {afterText}
        </p>
      </div>

      <div style={{
        position: 'absolute', bottom: 0, width: '100%',
        height: 80, background: 'rgba(10,36,99,0.9)',
        borderTop: `2px solid ${c.line}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ fontFamily: mono, color: c.primary, fontSize: 24 }}>{brand.footer}</span>
      </div>
    </div>
  );
}
