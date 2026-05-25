'use client';

import { ComparisonCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { clampText, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['sticky-memo'];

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
      {/* Cork texture */}
      <div style={{
        position: 'absolute', inset: 0,
        background: 'radial-gradient(circle, rgba(0,0,0,0.06) 1px, transparent 1px)',
        backgroundSize: '20px 20px',
      }} />

      {/* Title sticky */}
      <div style={{
        position: 'relative', display: 'inline-block',
        background: c.orange, padding: '22px 46px 22px 40px',
        fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 800,
        letterSpacing: 2, color: c.ink,
        transform: 'rotate(-1deg)',
        boxShadow: '4px 4px 8px rgba(0,0,0,0.15)',
        marginBottom: 40, zIndex: 1,
      }}>
        <div style={{
          width: 12, height: 12, borderRadius: '50%', background: c.pin,
          position: 'absolute', top: -6, left: '50%', marginLeft: -6,
        }} />
        {data.title}
      </div>

      {/* Before - pink note */}
      <div style={{
        position: 'relative',
        background: c.pink, padding: '40px 44px',
        transform: 'rotate(1.5deg)',
        boxShadow: '4px 4px 8px rgba(0,0,0,0.15)',
        marginTop: 20, zIndex: 1,
      }}>
        <div style={{
          width: 12, height: 12, borderRadius: '50%', background: c.pin,
          position: 'absolute', top: -6, left: 40,
        }} />
        <div style={{
          fontSize: 30, fontWeight: 900, color: c.ink, marginBottom: 16,
          background: 'rgba(0,0,0,0.1)', display: 'inline-block',
          padding: '4px 16px', borderRadius: 4,
        }}>
          {data.beforeLabel || 'BEFORE'}
        </div>
        <div style={{
          fontSize: data.fontSizes?.bodyFontSize || 32, lineHeight: 1.7,
          color: c.ink, whiteSpace: 'pre-line',
        }}>
          {beforeText}
        </div>
      </div>

      {/* Divider - decorative tape */}
      <div style={{
        height: 8, background: `repeating-linear-gradient(90deg, ${c.yellow} 0, ${c.yellow} 20px, transparent 20px, transparent 30px)`,
        margin: '30px 0', borderRadius: 4, zIndex: 1,
      }} />

      {/* After - green note */}
      <div style={{
        position: 'relative',
        background: c.green, padding: '40px 44px',
        transform: 'rotate(-1deg)',
        boxShadow: '4px 4px 8px rgba(0,0,0,0.15)',
        zIndex: 1,
      }}>
        <div style={{
          width: 12, height: 12, borderRadius: '50%', background: c.pin,
          position: 'absolute', top: -6, left: 40,
        }} />
        <div style={{
          fontSize: 30, fontWeight: 900, color: c.ink, marginBottom: 16,
          background: 'rgba(0,0,0,0.1)', display: 'inline-block',
          padding: '4px 16px', borderRadius: 4,
        }}>
          {data.afterLabel || 'AFTER'}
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
        fontSize: 26, color: 'rgba(255,255,255,0.7)', letterSpacing: 1, fontWeight: 600,
        zIndex: 1,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
