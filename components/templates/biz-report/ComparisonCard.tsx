'use client';

import { ComparisonCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { clampText, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['biz-report'];

export default function ComparisonCard({ data }: { data: ComparisonCardData }) {
  const brand = useBrand();
  const beforeText = clampText(data.beforeText || '', 150);
  const afterText = clampText(data.afterText || '', 150);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      display: 'flex', flexDirection: 'column',
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 0,
      paddingLeft: 0,
      paddingRight: 0,
      justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
    }}>
      {/* Top half - Before */}
      <div style={{
        flex: 1, background: '#FFF3E0',
        padding: '70px 80px 40px',
        display: 'flex', flexDirection: 'column',
      }}>
        {/* Title */}
        <div style={{
          fontSize: data.fontSizes?.titleFontSize || 46, fontWeight: 800, color: c.ink,
          marginBottom: 30, lineHeight: 1.3,
        }}>
          {data.title || data.sceneName}
        </div>

        <div style={{
          display: 'inline-block', background: '#E65100', color: '#FFFFFF',
          fontSize: 26, fontWeight: 700, padding: '8px 24px',
          borderRadius: 6, marginBottom: 20,
          alignSelf: 'flex-start',
        }}>
          {data.beforeLabel || 'BEFORE'}
        </div>

        <div style={{
          fontSize: data.fontSizes?.bodyFontSize || 30, color: c.muted, lineHeight: 1.75,
          whiteSpace: 'pre-line', flex: 1,
        }}>
          {beforeText}
        </div>
      </div>

      {/* Divider line */}
      <div style={{
        height: 3, background: c.line, marginLeft: 80, marginRight: 80,
      }} />

      {/* Bottom half - After */}
      <div style={{
        flex: 1, background: c.primaryLight,
        padding: '40px 80px 70px',
        display: 'flex', flexDirection: 'column',
      }}>
        <div style={{
          display: 'inline-block', background: c.primary, color: '#FFFFFF',
          fontSize: 26, fontWeight: 700, padding: '8px 24px',
          borderRadius: 6, marginBottom: 20,
          alignSelf: 'flex-start',
        }}>
          {data.afterLabel || 'AFTER'}
        </div>

        <div style={{
          fontSize: data.fontSizes?.bodyFontSize || 30, color: c.ink, lineHeight: 1.75,
          whiteSpace: 'pre-line', flex: 1, fontWeight: 600,
        }}>
          {afterText}
        </div>
      </div>

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 20, right: 80,
        fontSize: 24, color: c.ink, fontWeight: 600, opacity: 0.4,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
