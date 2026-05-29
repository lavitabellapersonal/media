'use client';

import { ComparisonCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { clampText, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['iso-3d'];

export default function ComparisonCard({ data }: { data: ComparisonCardData }) {
  const brand = useBrand();
  const beforeText = clampText(data.beforeText || '', 80);
  const afterText = clampText(data.afterText || '', 80);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      display: 'flex', flexDirection: 'column' as const,
      background: `linear-gradient(160deg, ${c.bg} 0%, ${c.bgEnd} 100%)`,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      paddingTop: data.fontSizes?.paddingTop ?? 80,
      paddingBottom: data.fontSizes?.paddingBottom ?? 160,
      paddingLeft: 60,
      paddingRight: 60,
      justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
    }}>
      {/* Geometric decorations */}
      <div style={{
        position: 'absolute', top: 50, left: 50,
        width: 28, height: 28, borderRadius: '50%',
        background: c.primary, opacity: 0.2,
      }} />
      <div style={{
        position: 'absolute', bottom: 250, right: 70,
        width: 18, height: 18, background: c.accent, opacity: 0.25,
        transform: 'rotate(45deg)',
      }} />

      {/* Title */}
      <div style={{
        display: 'inline-block', background: c.primary, color: '#fff',
        padding: '16px 36px', fontSize: data.fontSizes?.titleFontSize || 42, fontWeight: 800,
        borderRadius: 16, marginBottom: 50,
        letterSpacing: 2,
        boxShadow: '0 6px 20px rgba(108,99,255,0.3)',
      }}>
        {data.title || data.sceneName}
      </div>

      {/* Before - 3D panel */}
      <div style={{ marginTop: 30 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}>
          <span style={{
            background: c.secondary, color: '#fff', fontSize: 28, fontWeight: 900,
            padding: '6px 20px', borderRadius: 10,
            boxShadow: '0 4px 12px rgba(255,101,132,0.3)',
          }}>
            {data.beforeLabel || 'BEFORE'}
          </span>
          <span style={{ fontSize: 34, fontWeight: 800, color: '#fff' }}>
            {data.beforeNote ?? ''}
          </span>
        </div>
        <div style={{
          background: c.paper, borderRadius: 16,
          borderLeft: `6px solid ${c.secondary}`,
          padding: '26px 32px', fontSize: data.fontSizes?.bodyFontSize || 30, lineHeight: 1.7,
          color: c.muted,
          boxShadow: '0 6px 20px rgba(0,0,0,0.15)',
          transform: 'perspective(800px) rotateY(-1deg)',
          whiteSpace: 'pre-line',
        }}>
          {beforeText}
        </div>
      </div>

      {/* Divider */}
      <div style={{
        height: 3, background: `linear-gradient(90deg, ${c.primary}, ${c.accent})`,
        margin: '40px 0 20px', borderRadius: 2, opacity: 0.5,
      }} />

      {/* After - 3D panel */}
      <div style={{ marginTop: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}>
          <span style={{
            background: c.accent, color: c.bg, fontSize: 28, fontWeight: 900,
            padding: '6px 20px', borderRadius: 10,
            boxShadow: '0 4px 12px rgba(67,233,123,0.3)',
          }}>
            {data.afterLabel || 'AFTER'}
          </span>
          <span style={{ fontSize: 34, fontWeight: 800, color: '#fff' }}>
            {data.afterNote ?? ''}
          </span>
        </div>
        <div style={{
          background: c.paper, borderRadius: 16,
          borderLeft: `6px solid ${c.accent}`,
          padding: '26px 32px', fontSize: data.fontSizes?.bodyFontSize || 30, lineHeight: 1.7,
          color: c.ink,
          boxShadow: '0 6px 20px rgba(0,0,0,0.15)',
          transform: 'perspective(800px) rotateY(1deg)',
          whiteSpace: 'pre-line',
        }}>
          {afterText}
        </div>
      </div>

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 50, right: 60,
        fontSize: 24, color: 'rgba(255,255,255,0.5)', fontWeight: 600,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
