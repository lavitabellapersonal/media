'use client';

import { ComparisonCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { clampText, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['mind-map'];

export default function ComparisonCard({ data }: { data: ComparisonCardData }) {
  const brand = useBrand();
  const beforeText = clampText(data.beforeText || '', 150);
  const afterText = clampText(data.afterText || '', 150);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      display: 'flex', flexDirection: 'column' as const,
      background: c.bg,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      paddingTop: data.fontSizes?.paddingTop ?? 80,
      paddingBottom: data.fontSizes?.paddingBottom ?? 160,
      paddingLeft: 80,
      paddingRight: 80,
      justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
    }}>
      {/* Central topic */}
      <div style={{
        display: 'flex', justifyContent: 'center', marginBottom: 50,
      }}>
        <div style={{
          background: c.center, color: '#fff',
          fontSize: data.fontSizes?.titleFontSize || 42, fontWeight: 800,
          padding: '20px 48px', borderRadius: 60,
          boxShadow: '0 4px 20px rgba(43,108,176,0.2)',
        }}>
          {data.title || data.sceneName}
        </div>
      </div>

      {/* Two branches layout */}
      <div style={{
        display: 'flex', gap: 30, flex: 1,
      }}>
        {/* Before branch */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          {/* Branch line from center */}
          <div style={{
            height: 30, display: 'flex', justifyContent: 'center',
          }}>
            <div style={{ width: 4, height: '100%', background: c.branch1, opacity: 0.4 }} />
          </div>
          {/* Node */}
          <div style={{
            background: c.paper, borderRadius: 16,
            border: `3px solid ${c.branch1}`,
            padding: '24px 28px', flex: 1,
          }}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16,
            }}>
              <div style={{
                width: 14, height: 14, borderRadius: '50%',
                background: c.branch1,
              }} />
              <span style={{
                fontSize: 26, fontWeight: 700, color: c.branch1,
              }}>
                {data.beforeLabel || 'BEFORE'}
              </span>
            </div>
            <div style={{
              fontSize: data.fontSizes?.bodyFontSize || 28, color: c.muted,
              lineHeight: 1.7, whiteSpace: 'pre-line',
            }}>
              {beforeText}
            </div>
          </div>
        </div>

        {/* After branch */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          {/* Branch line from center */}
          <div style={{
            height: 30, display: 'flex', justifyContent: 'center',
          }}>
            <div style={{ width: 4, height: '100%', background: c.branch3, opacity: 0.4 }} />
          </div>
          {/* Node */}
          <div style={{
            background: c.paper, borderRadius: 16,
            border: `3px solid ${c.branch3}`,
            padding: '24px 28px', flex: 1,
          }}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16,
            }}>
              <div style={{
                width: 14, height: 14, borderRadius: '50%',
                background: c.branch3,
              }} />
              <span style={{
                fontSize: 26, fontWeight: 700, color: c.branch3,
              }}>
                {data.afterLabel || 'AFTER'}
              </span>
            </div>
            <div style={{
              fontSize: data.fontSizes?.bodyFontSize || 28, color: c.ink,
              lineHeight: 1.7, whiteSpace: 'pre-line',
            }}>
              {afterText}
            </div>
          </div>
        </div>
      </div>

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 50, right: 80,
        fontSize: 24, color: c.muted, fontWeight: 600,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
