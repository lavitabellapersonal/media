'use client';

import { ComparisonCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { clampText, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['pop-bold'];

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
      {/* Halftone dots */}
      <div style={{
        position: 'absolute', inset: 0,
        background: 'radial-gradient(circle, rgba(0,0,0,0.08) 1px, transparent 1px)',
        backgroundSize: '12px 12px',
      }} />

      {/* Title */}
      <div style={{
        display: 'inline-block', background: c.paper,
        border: `4px solid ${c.ink}`, boxShadow: '6px 6px 0 #000000',
        padding: '22px 46px 22px 40px',
        fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 900,
        letterSpacing: 2, color: c.ink,
        marginBottom: 40, zIndex: 1,
      }}>
        {data.title}
      </div>

      {/* Before - red panel */}
      <div style={{
        background: c.primary, border: `4px solid ${c.ink}`,
        boxShadow: '6px 6px 0 #000000',
        padding: '36px 40px', marginTop: 20, zIndex: 1,
      }}>
        <div style={{
          fontSize: 32, fontWeight: 900, color: c.paper, marginBottom: 16,
          background: c.ink, display: 'inline-block',
          padding: '6px 20px',
        }}>
          {data.beforeLabel || 'BEFORE'}
        </div>
        <div style={{
          fontSize: data.fontSizes?.bodyFontSize || 32, lineHeight: 1.7,
          color: c.paper, whiteSpace: 'pre-line', fontWeight: 700,
        }}>
          {beforeText}
        </div>
      </div>

      {/* VS divider */}
      <div style={{
        textAlign: 'center', margin: '24px 0', zIndex: 1,
      }}>
        <span style={{
          fontSize: 52, fontWeight: 900, color: c.ink,
          background: c.bg, padding: '0 20px',
          border: `4px solid ${c.ink}`, boxShadow: '4px 4px 0 #000000',
        }}>
          VS
        </span>
      </div>

      {/* After - blue panel */}
      <div style={{
        background: c.secondary, border: `4px solid ${c.ink}`,
        boxShadow: '6px 6px 0 #000000',
        padding: '36px 40px', zIndex: 1,
      }}>
        <div style={{
          fontSize: 32, fontWeight: 900, color: c.paper, marginBottom: 16,
          background: c.ink, display: 'inline-block',
          padding: '6px 20px',
        }}>
          {data.afterLabel || 'AFTER'}
        </div>
        <div style={{
          fontSize: data.fontSizes?.bodyFontSize || 32, lineHeight: 1.7,
          color: c.paper, whiteSpace: 'pre-line', fontWeight: 700,
        }}>
          {afterText}
        </div>
      </div>

      {/* Brand */}
      <div style={{
        position: 'absolute', right: 90, bottom: 55,
        fontSize: 26, color: c.ink, letterSpacing: 1, fontWeight: 900,
        zIndex: 1,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
