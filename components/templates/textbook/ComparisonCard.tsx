'use client';

import { ComparisonCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { clampText, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['textbook'];

export default function ComparisonCard({ data }: { data: ComparisonCardData }) {
  const brand = useBrand();
  const beforeText = clampText(data.beforeText || '', 80);
  const afterText = clampText(data.afterText || '', 80);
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
      {/* Title with blue underline */}
      <div style={{
        fontSize: data.fontSizes?.titleFontSize || 46, fontWeight: 800,
        color: c.ink, marginBottom: 50,
        borderBottom: `3px solid ${c.primary}`,
        paddingBottom: 18,
      }}>
        {data.title || data.sceneName}
      </div>

      {/* Before - error/wrong example */}
      <div style={{ marginTop: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}>
          <span style={{
            background: c.secondary, color: '#fff', fontSize: 24, fontWeight: 700,
            padding: '8px 24px', borderRadius: 4,
          }}>
            {data.beforeLabel || 'BEFORE'}
          </span>
          <span style={{ fontSize: 30, fontWeight: 700, color: c.secondary }}>
            {data.beforeNote ?? ''}
          </span>
        </div>
        <div style={{
          background: c.secondaryLight, borderLeft: `4px solid ${c.secondary}`,
          padding: '26px 30px', fontSize: data.fontSizes?.bodyFontSize || 30, lineHeight: 1.8,
          color: c.muted, borderRadius: 4,
          whiteSpace: 'pre-line',
        }}>
          {beforeText}
        </div>
      </div>

      {/* Divider */}
      <div style={{
        height: 2, background: c.line, margin: '40px 0 20px',
      }} />

      {/* After - correct example */}
      <div style={{ marginTop: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}>
          <span style={{
            background: c.primary, color: '#fff', fontSize: 24, fontWeight: 700,
            padding: '8px 24px', borderRadius: 4,
          }}>
            {data.afterLabel || 'AFTER'}
          </span>
          <span style={{ fontSize: 30, fontWeight: 700, color: c.primary }}>
            {data.afterNote ?? ''}
          </span>
        </div>
        <div style={{
          background: c.sidebar, borderLeft: `4px solid ${c.primary}`,
          padding: '26px 30px', fontSize: data.fontSizes?.bodyFontSize || 30, lineHeight: 1.8,
          color: c.ink, borderRadius: 4,
          whiteSpace: 'pre-line',
        }}>
          {afterText}
        </div>
      </div>

      {/* Highlight box note */}
      <div style={{
        marginTop: 30, background: c.highlight, padding: '16px 24px',
        borderRadius: 6, fontSize: 26, color: c.ink, lineHeight: 1.6,
        fontWeight: 500,
      }}>
        重点：注意两段文字在语气和表达上的差异
      </div>

      {/* Page number */}
      <div style={{
        position: 'absolute', bottom: 50, left: 80,
        fontSize: 20, color: c.muted, fontFamily: 'Georgia, serif',
      }}>
        {brand.handle}
      </div>
      <div style={{
        position: 'absolute', bottom: 50, right: 80,
        fontSize: 20, color: c.muted, fontFamily: 'Georgia, serif',
      }}>
        4
      </div>
    </div>
  );
}
