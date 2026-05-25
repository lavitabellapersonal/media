'use client';

import { ComparisonCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { clampText, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['aurora-glow'];

export default function ComparisonCard({ data }: { data: ComparisonCardData }) {
  const brand = useBrand();
  const beforeText = clampText(data.beforeText || '', 150);
  const afterText = clampText(data.afterText || '', 150);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      display: 'flex', flexDirection: 'column' as const,
      background: c.bg,
      fontFamily: '"Noto Sans SC", -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif',
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 0,
      justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
    }}>
      {/* Aurora blobs */}
      <div style={{
        position: 'absolute', top: -80, right: -60, width: 400, height: 400,
        borderRadius: '50%', background: `radial-gradient(circle, ${c.glow1}30 0%, transparent 70%)`,
        filter: 'blur(50px)',
      }} />
      <div style={{
        position: 'absolute', bottom: 200, left: -80, width: 350, height: 350,
        borderRadius: '50%', background: `radial-gradient(circle, ${c.glow3}25 0%, transparent 70%)`,
        filter: 'blur(60px)',
      }} />

      {/* Title */}
      <div style={{
        height: 120, background: c.paper,
        margin: '30px 50px 0', borderRadius: 20,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <h2 style={{
          color: '#fff', fontSize: data.fontSizes?.titleFontSize || 38, fontWeight: 700, margin: 0,
          textShadow: `0 0 20px ${c.glow2}66`,
        }}>
          {data.title}
        </h2>
      </div>

      {data.sceneName && (
        <div style={{ textAlign: 'center', padding: '25px 0 15px' }}>
          <span style={{
            display: 'inline-block', background: c.paper,
            color: c.primary, fontSize: 26, fontWeight: 700,
            padding: '10px 30px', borderRadius: 20,
            border: `1px solid ${c.line}`,
          }}>
            {data.sceneName}
          </span>
        </div>
      )}

      {/* Before - pink aurora tint */}
      <div style={{
        margin: '20px 60px', borderRadius: 20, padding: '35px 40px',
        background: c.paper, position: 'relative',
        borderLeft: `4px solid ${c.glow1}`,
        boxShadow: `0 0 30px ${c.glow1}15`,
      }}>
        <div style={{
          position: 'absolute', top: -18, left: 30,
          fontSize: 22, fontWeight: 700, color: '#fff',
          padding: '5px 20px', borderRadius: 12,
          background: `linear-gradient(135deg, ${c.glow1}, ${c.glow2})`,
        }}>
          {data.beforeLabel || 'A'}
        </div>
        <p style={{ fontSize: data.fontSizes?.bodyFontSize || 26, color: 'rgba(255,255,255,0.85)', lineHeight: 1.7, whiteSpace: 'pre-line' }}>
          {beforeText}
        </p>
      </div>

      {/* After - green/cyan aurora tint */}
      <div style={{
        margin: '20px 60px', borderRadius: 20, padding: '35px 40px',
        background: c.paper, position: 'relative',
        borderLeft: `4px solid ${c.glow4}`,
        boxShadow: `0 0 30px ${c.glow4}15`,
      }}>
        <div style={{
          position: 'absolute', top: -18, left: 30,
          fontSize: 22, fontWeight: 700, color: '#fff',
          padding: '5px 20px', borderRadius: 12,
          background: `linear-gradient(135deg, ${c.glow3}, ${c.glow4})`,
        }}>
          {data.afterLabel || 'B'}
        </div>
        <p style={{ fontSize: data.fontSizes?.bodyFontSize || 26, color: 'rgba(255,255,255,0.85)', lineHeight: 1.7, whiteSpace: 'pre-line' }}>
          {afterText}
        </p>
      </div>

      <div style={{
        position: 'absolute', bottom: 0, width: '100%',
        height: 80, background: 'rgba(0,0,0,0.4)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ color: '#fff', fontSize: 26 }}>{brand.footer}</span>
      </div>
    </div>
  );
}
