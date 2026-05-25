'use client';


import { ComparisonCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { clampText, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['dark-tech'];

export default function ComparisonCard({ data }: { data: ComparisonCardData }) {
  const brand = useBrand();
  const beforeText = clampText(data.beforeText || '', 150);
  const afterText = clampText(data.afterText || '', 150);
  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      display: 'flex', flexDirection: 'column' as const,
      background: `linear-gradient(180deg, ${c.cardBg} 0%, #eef1f5 100%)`,
      fontFamily: '"Noto Sans SC", -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif',
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 0,
      paddingLeft: 0,
      paddingRight: 0,
      justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
    }}>
      <div style={{
        height: 120, background: `linear-gradient(135deg, ${c.blue}, ${c.blueLight})`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <h2 style={{ color: '#fff', fontSize: data.fontSizes?.titleFontSize || 38, fontWeight: 700, margin: 0 }}>
          🔥 {data.title}
        </h2>
      </div>

      {data.sceneName && (
        <div style={{ textAlign: 'center', padding: '25px 0 15px' }}>
          <span style={{
            display: 'inline-block', background: 'rgba(30,144,255,0.1)',
            color: c.blue, fontSize: 26, fontWeight: 700,
            padding: '10px 30px', borderRadius: 20,
          }}>
            📂 {data.sceneName}
          </span>
        </div>
      )}

      {/* Option A - Before */}
      <div style={{
        margin: '20px 60px', borderRadius: 20, padding: '35px 40px',
        background: '#fff', border: `3px solid ${c.blue}`,
        boxShadow: '0 4px 16px rgba(30,144,255,0.1)', position: 'relative',
      }}>
        <div style={{
          position: 'absolute', top: -18, left: 30,
          fontSize: 22, fontWeight: 700, color: '#fff',
          padding: '5px 20px', borderRadius: 12, background: c.blue,
        }}>
          {data.beforeLabel || 'A'}
        </div>
        <p style={{ fontSize: data.fontSizes?.bodyFontSize || 26, color: c.gray, lineHeight: 1.7, whiteSpace: 'pre-line' }}>
          {beforeText}
        </p>
      </div>

      {/* Option B - After */}
      <div style={{
        margin: '20px 60px', borderRadius: 20, padding: '35px 40px',
        background: '#fff', border: `3px solid ${c.red}`,
        boxShadow: '0 4px 16px rgba(255,71,87,0.1)', position: 'relative',
      }}>
        <div style={{
          position: 'absolute', top: -18, left: 30,
          fontSize: 22, fontWeight: 700, color: '#fff',
          padding: '5px 20px', borderRadius: 12, background: c.red,
        }}>
          {data.afterLabel || 'B'}
        </div>
        <p style={{ fontSize: data.fontSizes?.bodyFontSize || 26, color: c.gray, lineHeight: 1.7, whiteSpace: 'pre-line' }}>
          {afterText}
        </p>
      </div>

      <div style={{
        position: 'absolute', bottom: 0, width: '100%',
        height: 80, background: c.gray,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ color: '#fff', fontSize: 26 }}>{brand.footer}</span>
      </div>
    </div>
  );
}
