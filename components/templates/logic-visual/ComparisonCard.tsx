'use client';


import { ComparisonCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { clampText, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['logic-visual'];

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
      paddingTop: data.fontSizes?.paddingTop ?? 80,
      paddingBottom: data.fontSizes?.paddingBottom ?? 160,
      paddingLeft: 80,
      paddingRight: 80,
      justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
    }}>
      {/* Title */}
      <div style={{
        display: 'inline-block', background: c.primaryLight,
        color: c.primary,
        padding: '16px 36px', fontSize: data.fontSizes?.titleFontSize || 40, fontWeight: 800,
        borderRadius: 16, marginBottom: 50,
        letterSpacing: 2, border: `2px solid ${c.primary}`,
      }}>
        {data.title || data.sceneName}
      </div>

      {/* Before node */}
      <div style={{ marginTop: 30 }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18,
        }}>
          <div style={{
            width: 16, height: 16, borderRadius: '50%',
            background: c.muted, flexShrink: 0,
          }} />
          <span style={{
            background: '#F1F5F9', color: c.muted, fontSize: 28, fontWeight: 800,
            padding: '8px 24px', borderRadius: 10,
            border: `2px solid ${c.line}`,
          }}>
            {data.beforeLabel || 'BEFORE'}
          </span>
        </div>
        <div style={{
          background: c.paper, border: `2px solid ${c.line}`,
          borderRadius: 16,
          padding: '28px 32px', fontSize: data.fontSizes?.bodyFontSize || 30, lineHeight: 1.7,
          color: c.muted, whiteSpace: 'pre-line',
        }}>
          {beforeText}
        </div>
      </div>

      {/* Arrow connector */}
      <div style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        margin: '16px 0', gap: 0,
      }}>
        <div style={{ width: 3, height: 30, background: c.primary }} />
        <div style={{
          width: 0, height: 0,
          borderLeft: '14px solid transparent',
          borderRight: '14px solid transparent',
          borderTop: `18px solid ${c.primary}`,
        }} />
      </div>

      {/* After node */}
      <div style={{ marginTop: 0 }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18,
        }}>
          <div style={{
            width: 16, height: 16, borderRadius: '50%',
            background: c.primary, flexShrink: 0,
          }} />
          <span style={{
            background: c.primaryLight, color: c.primary, fontSize: 28, fontWeight: 800,
            padding: '8px 24px', borderRadius: 10,
            border: `2px solid ${c.primary}`,
          }}>
            {data.afterLabel || 'AFTER'}
          </span>
        </div>
        <div style={{
          background: c.paper, border: `2px solid ${c.primary}`,
          borderRadius: 16,
          padding: '28px 32px', fontSize: data.fontSizes?.bodyFontSize || 30, lineHeight: 1.7,
          color: c.ink, whiteSpace: 'pre-line',
        }}>
          {afterText}
        </div>
      </div>

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 50, right: 80,
        fontSize: 24, color: c.muted, fontWeight: 600,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
