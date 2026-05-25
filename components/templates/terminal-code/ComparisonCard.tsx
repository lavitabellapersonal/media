'use client';

import { ComparisonCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { clampText, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['terminal-code'];
const mono = '"Fira Code", "SF Mono", Menlo, "Courier New", monospace';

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
      {/* Title bar */}
      <div style={{
        height: 50, background: c.titleBar,
        display: 'flex', alignItems: 'center', padding: '0 20px', gap: 10,
      }}>
        <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#FF5F57' }} />
        <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#FFBD2E' }} />
        <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#28CA41' }} />
        <span style={{ marginLeft: 20, fontFamily: mono, fontSize: 18, color: c.lineNumber }}>diff.tsx</span>
      </div>

      {/* Header */}
      <div style={{
        background: c.paper, padding: '25px 70px',
        borderBottom: `1px solid ${c.line}`,
      }}>
        <h2 style={{
          fontFamily: mono, color: c.accent, fontSize: data.fontSizes?.titleFontSize || 36, fontWeight: 700, margin: 0,
        }}>
          {data.title}
        </h2>
      </div>

      {data.sceneName && (
        <div style={{ textAlign: 'center', padding: '20px 0 10px' }}>
          <span style={{
            fontFamily: mono, display: 'inline-block',
            background: c.paper, border: `1px solid ${c.line}`,
            color: c.green, fontSize: 24, fontWeight: 700,
            padding: '8px 24px', borderRadius: 6,
          }}>
            {'> '}{data.sceneName}
          </span>
        </div>
      )}

      {/* Before - styled as deleted code */}
      <div style={{
        margin: '20px 50px', borderRadius: 8, padding: '30px 35px',
        background: 'rgba(244,71,71,0.06)', border: `1px solid ${c.line}`,
        borderLeft: `4px solid ${c.red}`, position: 'relative',
      }}>
        <div style={{
          position: 'absolute', top: -16, left: 24,
          fontFamily: mono, fontSize: 20, fontWeight: 700, color: '#fff',
          padding: '4px 16px', borderRadius: 6, background: c.red,
        }}>
          {'- '}{data.beforeLabel || 'Before'}
        </div>
        <p style={{ fontFamily: mono, fontSize: data.fontSizes?.bodyFontSize || 24, color: c.ink, lineHeight: 1.7, whiteSpace: 'pre-line' }}>
          {beforeText}
        </p>
      </div>

      {/* After - styled as added code */}
      <div style={{
        margin: '20px 50px', borderRadius: 8, padding: '30px 35px',
        background: 'rgba(78,201,176,0.06)', border: `1px solid ${c.line}`,
        borderLeft: `4px solid ${c.green}`, position: 'relative',
      }}>
        <div style={{
          position: 'absolute', top: -16, left: 24,
          fontFamily: mono, fontSize: 20, fontWeight: 700, color: '#fff',
          padding: '4px 16px', borderRadius: 6, background: c.green,
        }}>
          {'+ '}{data.afterLabel || 'After'}
        </div>
        <p style={{ fontFamily: mono, fontSize: data.fontSizes?.bodyFontSize || 24, color: c.ink, lineHeight: 1.7, whiteSpace: 'pre-line' }}>
          {afterText}
        </p>
      </div>

      <div style={{
        position: 'absolute', bottom: 0, width: '100%',
        height: 80, background: c.paper, borderTop: `1px solid ${c.line}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ fontFamily: mono, color: c.lineNumber, fontSize: 24 }}>{brand.footer}</span>
      </div>
    </div>
  );
}
