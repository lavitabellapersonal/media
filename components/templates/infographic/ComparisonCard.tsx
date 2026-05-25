'use client';

import { ComparisonCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { clampText, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['infographic'];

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
      paddingLeft: 60,
      paddingRight: 60,
      justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
    }}>
      {/* Title */}
      <div style={{
        fontSize: data.fontSizes?.titleFontSize || 44, fontWeight: 800,
        color: c.ink, marginBottom: 40, textAlign: 'center',
      }}>
        {data.title || data.sceneName}
      </div>

      {/* Stat comparison row */}
      <div style={{
        display: 'flex', justifyContent: 'center', gap: 60, marginBottom: 40,
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            fontSize: 72, fontWeight: 900, color: c.red,
            fontFamily: 'Arial, sans-serif', lineHeight: 1,
          }}>
            30%
          </div>
          <div style={{ fontSize: 22, color: c.muted, marginTop: 8 }}>
            {data.beforeLabel || 'BEFORE'}
          </div>
        </div>
        <div style={{
          display: 'flex', alignItems: 'center',
          fontSize: 40, color: c.muted, fontWeight: 300,
        }}>
          →
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            fontSize: 72, fontWeight: 900, color: c.green,
            fontFamily: 'Arial, sans-serif', lineHeight: 1,
          }}>
            95%
          </div>
          <div style={{ fontSize: 22, color: c.muted, marginTop: 8 }}>
            {data.afterLabel || 'AFTER'}
          </div>
        </div>
      </div>

      {/* Before section */}
      <div style={{
        background: c.paper, borderRadius: 14, padding: '28px 32px',
        border: `1px solid ${c.line}`, marginBottom: 24,
        boxShadow: '0 1px 6px rgba(0,0,0,0.04)',
      }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16,
        }}>
          <div style={{
            background: `${c.red}15`, color: c.red,
            fontSize: 22, fontWeight: 700, padding: '6px 16px',
            borderRadius: 6,
          }}>
            {data.beforeLabel || 'BEFORE'}
          </div>
          {/* Mini progress bar */}
          <div style={{
            flex: 1, height: 6, background: `${c.red}20`, borderRadius: 3,
          }}>
            <div style={{
              height: '100%', width: '30%', background: c.red, borderRadius: 3,
            }} />
          </div>
        </div>
        <div style={{
          fontSize: data.fontSizes?.bodyFontSize || 28, color: c.muted,
          lineHeight: 1.7, whiteSpace: 'pre-line',
        }}>
          {beforeText}
        </div>
      </div>

      {/* After section */}
      <div style={{
        background: c.paper, borderRadius: 14, padding: '28px 32px',
        border: `2px solid ${c.green}`,
        boxShadow: '0 2px 12px rgba(72,187,120,0.1)',
      }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16,
        }}>
          <div style={{
            background: c.greenLight, color: c.green,
            fontSize: 22, fontWeight: 700, padding: '6px 16px',
            borderRadius: 6,
          }}>
            {data.afterLabel || 'AFTER'}
          </div>
          {/* Mini progress bar */}
          <div style={{
            flex: 1, height: 6, background: `${c.green}20`, borderRadius: 3,
          }}>
            <div style={{
              height: '100%', width: '95%', background: c.green, borderRadius: 3,
            }} />
          </div>
        </div>
        <div style={{
          fontSize: data.fontSizes?.bodyFontSize || 28, color: c.ink,
          lineHeight: 1.7, whiteSpace: 'pre-line',
        }}>
          {afterText}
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
