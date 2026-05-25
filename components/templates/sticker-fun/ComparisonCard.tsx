'use client';

import { ComparisonCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { clampText, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['sticker-fun'];

export default function ComparisonCard({ data }: { data: ComparisonCardData }) {
  const brand = useBrand();
  const beforeText = clampText(data.beforeText || '', 150);
  const afterText = clampText(data.afterText || '', 150);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      display: 'flex', flexDirection: 'column' as const,
      background: c.bg,
      fontFamily: '"PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif',
      paddingTop: data.fontSizes?.paddingTop ?? 80,
      paddingBottom: data.fontSizes?.paddingBottom ?? 110,
      paddingLeft: 90, paddingRight: 90,
      justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
    }}>
      {/* Sparkles */}
      <div style={{ position: 'absolute', top: 50, left: 70, fontSize: 36, opacity: 0.3 }}>✧</div>
      <div style={{ position: 'absolute', bottom: 200, right: 60, fontSize: 44, opacity: 0.25 }}>✦</div>

      {/* Title pill */}
      <div style={{
        display: 'inline-block',
        background: c.purple, color: c.paper,
        padding: '22px 46px 22px 40px',
        fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 800,
        letterSpacing: 2, borderRadius: 999,
        marginBottom: 40, zIndex: 1,
        boxShadow: '0 4px 16px rgba(204,93,232,0.25)',
      }}>
        🔄 {data.title}
      </div>

      {/* Before - red bubble */}
      <div style={{
        background: c.primaryLight,
        border: `3px solid ${c.primary}`,
        borderRadius: '30% 70% 70% 30% / 30% 30% 70% 70%',
        padding: '36px 44px', marginTop: 20, zIndex: 1,
      }}>
        <div style={{
          display: 'inline-block',
          background: c.primary, color: c.paper,
          fontSize: 28, fontWeight: 800,
          padding: '6px 24px', borderRadius: 999,
          marginBottom: 16,
        }}>
          😅 {data.beforeLabel || 'BEFORE'}
        </div>
        <div style={{
          fontSize: data.fontSizes?.bodyFontSize || 32, lineHeight: 1.7,
          color: c.ink, whiteSpace: 'pre-line',
        }}>
          {beforeText}
        </div>
      </div>

      {/* Arrow divider */}
      <div style={{
        textAlign: 'center', margin: '24px 0', fontSize: 48, zIndex: 1,
      }}>
        ⬇️
      </div>

      {/* After - green bubble */}
      <div style={{
        background: c.secondaryLight,
        border: `3px solid ${c.secondary}`,
        borderRadius: '70% 30% 30% 70% / 70% 70% 30% 30%',
        padding: '36px 44px', zIndex: 1,
      }}>
        <div style={{
          display: 'inline-block',
          background: c.secondary, color: c.paper,
          fontSize: 28, fontWeight: 800,
          padding: '6px 24px', borderRadius: 999,
          marginBottom: 16,
        }}>
          🎉 {data.afterLabel || 'AFTER'}
        </div>
        <div style={{
          fontSize: data.fontSizes?.bodyFontSize || 32, lineHeight: 1.7,
          color: c.ink, whiteSpace: 'pre-line',
        }}>
          {afterText}
        </div>
      </div>

      {/* Brand */}
      <div style={{
        position: 'absolute', right: 90, bottom: 55,
        fontSize: 26, color: c.muted, letterSpacing: 1, fontWeight: 600,
        zIndex: 1,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
