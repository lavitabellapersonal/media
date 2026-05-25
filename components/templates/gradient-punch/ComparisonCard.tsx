'use client';
import { ComparisonCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { clampText, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['gradient-punch'];

export default function ComparisonCard({ data }: { data: ComparisonCardData }) {
  const brand = useBrand();
  const beforeText = clampText(data.beforeText || '', 150);
  const afterText = clampText(data.afterText || '', 150);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      display: 'flex', flexDirection: 'column',
      background: `linear-gradient(135deg, ${c.bg}, ${c.bgEnd})`,
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 0,
      paddingLeft: 0,
      paddingRight: 0,
      justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
    }}>
      {/* Title */}
      <div style={{
        fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 900, color: c.ink,
        padding: '70px 80px 40px',
        lineHeight: 1.3,
        textShadow: '0 2px 10px rgba(0,0,0,0.1)',
      }}>
        {data.title || data.sceneName}
      </div>

      {/* Before section - darker overlay */}
      <div style={{
        background: 'rgba(0,0,0,0.2)',
        padding: '40px 80px 40px',
        display: 'flex', flexDirection: 'column',
      }}>
        <div style={{
          display: 'inline-block', background: c.darkMuted, color: c.ink,
          fontSize: 26, fontWeight: 800, padding: '8px 24px',
          borderRadius: 8, marginBottom: 20,
          alignSelf: 'flex-start',
        }}>
          {data.beforeLabel || 'BEFORE'}
        </div>

        <div style={{
          fontSize: data.fontSizes?.bodyFontSize || 30, color: c.muted, lineHeight: 1.75,
          whiteSpace: 'pre-line',
        }}>
          {beforeText}
        </div>
      </div>

      {/* After section - pink tint */}
      <div style={{
        background: `linear-gradient(135deg, rgba(255,107,157,0.25), rgba(255,179,204,0.2))`,
        padding: '40px 80px 40px',
        display: 'flex', flexDirection: 'column',
      }}>
        <div style={{
          display: 'inline-block', background: c.primary, color: c.ink,
          fontSize: 26, fontWeight: 800, padding: '8px 24px',
          borderRadius: 8, marginBottom: 20,
          alignSelf: 'flex-start',
        }}>
          {data.afterLabel || 'AFTER'}
        </div>

        <div style={{
          fontSize: data.fontSizes?.bodyFontSize || 30, color: c.ink, lineHeight: 1.75,
          whiteSpace: 'pre-line', fontWeight: 600,
        }}>
          {afterText}
        </div>
      </div>

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 20, right: 80,
        fontSize: 24, color: c.muted, fontWeight: 600,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
