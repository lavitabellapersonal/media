'use client';


import { ComparisonCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { clampText, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['ios-note'];

export default function ComparisonCard({ data }: { data: ComparisonCardData }) {
  const brand = useBrand();
  const beforeText = clampText(data.beforeText || '', 150);
  const afterText = clampText(data.afterText || '', 150);
  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      display: 'flex', flexDirection: 'column',
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 0,
      paddingLeft: 0,
      paddingRight: 0,
      justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
    }}>
      {/* Nav Bar */}
      <div style={{
        height: 96, background: c.navBar,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ fontSize: 36, fontWeight: 700, color: '#fff', letterSpacing: 2 }}>
          备忘录
        </span>
      </div>

      {/* Content */}
      <div style={{ padding: '60px 80px 120px' }}>
        {/* Title */}
        <div style={{
          fontSize: data.fontSizes?.titleFontSize || 46, fontWeight: 800, color: c.ink,
          marginBottom: 50, lineHeight: 1.3,
        }}>
          {data.title || data.sceneName}
        </div>

        {/* Before section */}
        <div style={{ marginBottom: 40 }}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16,
          }}>
            <span style={{
              background: c.line, color: c.muted, fontSize: 26, fontWeight: 800,
              padding: '8px 22px', borderRadius: 8,
            }}>
              {data.beforeLabel || 'BEFORE'}
            </span>
          </div>
          <div style={{
            borderLeft: `6px solid ${c.line}`,
            padding: '24px 30px', fontSize: data.fontSizes?.bodyFontSize || 30, lineHeight: 1.75,
            color: c.muted, background: '#FAFAFA', borderRadius: '0 12px 12px 0',
            whiteSpace: 'pre-line',
          }}>
            {beforeText}
          </div>
        </div>

        {/* Divider */}
        <div style={{
          height: 2, background: c.navBarLight, margin: '10px 0 40px', borderRadius: 1,
        }} />

        {/* After section */}
        <div>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16,
          }}>
            <span style={{
              background: c.accent, color: '#fff', fontSize: 26, fontWeight: 800,
              padding: '8px 22px', borderRadius: 8,
            }}>
              {data.afterLabel || 'AFTER'}
            </span>
          </div>
          <div style={{
            borderLeft: `6px solid ${c.accent}`,
            padding: '24px 30px', fontSize: data.fontSizes?.bodyFontSize || 30, lineHeight: 1.75,
            color: c.ink, background: c.sectionBg, borderRadius: '0 12px 12px 0',
            whiteSpace: 'pre-line',
          }}>
            {afterText}
          </div>
        </div>
      </div>

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 30, right: 80,
        fontSize: 24, color: c.muted, fontWeight: 600,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
