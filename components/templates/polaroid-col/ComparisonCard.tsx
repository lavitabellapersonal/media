'use client';

import { ComparisonCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { clampText, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['polaroid-col'];

export default function ComparisonCard({ data }: { data: ComparisonCardData }) {
  const brand = useBrand();
  const beforeText = clampText(data.beforeText || '', 80);
  const afterText = clampText(data.afterText || '', 80);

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
      {/* Washi tape decorations */}
      <div style={{
        position: 'absolute', top: 20, left: -10,
        width: 180, height: 36, background: c.tape,
        transform: 'rotate(-12deg)', borderRadius: 2, zIndex: 2,
      }} />
      <div style={{
        position: 'absolute', top: 60, right: -15,
        width: 160, height: 34, background: 'rgba(200,180,220,0.5)',
        transform: 'rotate(10deg)', borderRadius: 2, zIndex: 2,
      }} />

      {/* Title polaroid */}
      <div style={{
        background: c.paper,
        padding: '10px 10px 46px 10px',
        boxShadow: `0 4px 16px ${c.shadow}`,
        transform: 'rotate(-1deg)',
        marginBottom: 30, zIndex: 1,
      }}>
        <div style={{
          background: c.primary, color: c.paper,
          padding: '22px 40px',
          fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 800,
          letterSpacing: 2, textAlign: 'center',
        }}>
          {data.title}
        </div>
      </div>

      {/* Before polaroid - overlapping left */}
      <div style={{
        position: 'relative',
        background: c.paper,
        padding: '16px 16px 60px 16px',
        boxShadow: `0 6px 20px ${c.shadow}`,
        transform: 'rotate(2deg)',
        marginRight: 40, zIndex: 1,
      }}>
        <div style={{
          background: '#F5F5F5', padding: '28px 32px',
          minHeight: 200,
        }}>
          <div style={{
            background: c.muted, color: c.paper,
            fontSize: 28, fontWeight: 800,
            padding: '6px 20px', borderRadius: 4,
            display: 'inline-block', marginBottom: 16,
          }}>
            {data.beforeLabel || 'BEFORE'}
          </div>
          <div style={{
            fontSize: data.fontSizes?.bodyFontSize || 32, lineHeight: 1.7,
            color: c.ink, whiteSpace: 'pre-line', opacity: 0.7,
          }}>
            {beforeText}
          </div>
        </div>
        <div style={{
          position: 'absolute', bottom: 12, left: 0, right: 0,
          textAlign: 'center',
          fontFamily: 'Georgia, "Noto Serif SC", serif',
          fontSize: 22, color: c.caption, fontStyle: 'italic',
        }}>
          {data.beforeNote ?? ''}
        </div>
      </div>

      {/* Arrow */}
      <div style={{
        textAlign: 'center', margin: '20px 0',
        fontFamily: 'Georgia, "Noto Serif SC", serif',
        fontSize: 36, color: c.primary, fontWeight: 700, zIndex: 1,
      }}>
        ▼
      </div>

      {/* After polaroid - overlapping right */}
      <div style={{
        position: 'relative',
        background: c.paper,
        padding: '16px 16px 60px 16px',
        boxShadow: `0 6px 20px ${c.shadow}`,
        transform: 'rotate(-1.5deg)',
        marginLeft: 40, zIndex: 1,
      }}>
        <div style={{
          background: c.primaryLight, padding: '28px 32px',
          minHeight: 200,
        }}>
          <div style={{
            background: c.primary, color: c.paper,
            fontSize: 28, fontWeight: 800,
            padding: '6px 20px', borderRadius: 4,
            display: 'inline-block', marginBottom: 16,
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
        <div style={{
          position: 'absolute', bottom: 12, left: 0, right: 0,
          textAlign: 'center',
          fontFamily: 'Georgia, "Noto Serif SC", serif',
          fontSize: 22, color: c.caption, fontStyle: 'italic',
        }}>
          {data.afterNote ?? ''}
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
