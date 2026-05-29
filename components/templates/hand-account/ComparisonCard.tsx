'use client';


import { ComparisonCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { clampText, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['hand-account'];

export default function ComparisonCard({ data }: { data: ComparisonCardData }) {
  const brand = useBrand();
  const beforeText = clampText(data.beforeText || '', 80);
  const afterText = clampText(data.afterText || '', 80);
  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      display: 'flex', flexDirection: 'column' as const,
      background: c.bg, border: `6px solid ${c.orange}`, borderRadius: 28,
      fontFamily: '-apple-system, "PingFang SC", "Microsoft YaHei", sans-serif',
      paddingTop: data.fontSizes?.paddingTop ?? 80,
      paddingBottom: data.fontSizes?.paddingBottom ?? 110,
      paddingLeft: 90,
      paddingRight: 90,
      justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
    }}>
      <div style={{
        display: 'inline-block', background: c.orange, color: c.ink,
        padding: '22px 46px 22px 40px', fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 800,
        letterSpacing: 2, borderRadius: '14px 14px 14px 0',
        marginBottom: 30,
      }}>
        {data.title}
      </div>

      {/* Before */}
      <div style={{ marginTop: 30 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 22 }}>
          <span style={{
            background: '#9A9A9A', color: '#fff', fontSize: 30, fontWeight: 900,
            padding: '6px 20px', borderRadius: 8,
          }}>
            {data.beforeLabel || 'BEFORE'}
          </span>
          <span style={{ fontSize: 38, fontWeight: 800, color: '#888' }}>{data.beforeNote ?? ''}</span>
        </div>
        <div style={{
          background: '#FAFAFA', borderLeft: `6px solid ${c.orange}`,
          padding: '26px 32px', fontSize: data.fontSizes?.bodyFontSize || 32, lineHeight: 1.7,
          color: c.ink2, borderRadius: 8, opacity: 0.7, whiteSpace: 'pre-line',
        }}>
          {beforeText}
        </div>
      </div>

      <div style={{
        height: 3, background: c.orangeLight, margin: '40px 0 20px', borderRadius: 2,
      }} />

      {/* After */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 22 }}>
          <span style={{
            background: c.orange, color: '#fff', fontSize: 30, fontWeight: 900,
            padding: '6px 20px', borderRadius: 8,
          }}>
            {data.afterLabel || 'AFTER'}
          </span>
          <span style={{ fontSize: 38, fontWeight: 800, color: c.orange }}>{data.afterNote ?? ''}</span>
        </div>
        <div style={{
          background: '#FAFAFA', borderLeft: `6px solid ${c.orange}`,
          padding: '26px 32px', fontSize: data.fontSizes?.bodyFontSize || 32, lineHeight: 1.7,
          color: c.ink2, borderRadius: 8, whiteSpace: 'pre-line',
        }}>
          {afterText}
        </div>
      </div>

      <div style={{
        position: 'absolute', right: 90, bottom: 55,
        fontSize: 26, color: '#999', letterSpacing: 1, fontWeight: 600,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
