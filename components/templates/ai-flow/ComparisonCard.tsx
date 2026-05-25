'use client';

import { ComparisonCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { clampText, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['ai-flow'];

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
      {/* Title */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 16, marginBottom: 40,
      }}>
        <div style={{
          fontSize: data.fontSizes?.titleFontSize || 44, fontWeight: 800,
          color: c.ink, lineHeight: 1.3,
        }}>
          {data.title || data.sceneName}
        </div>
        <div style={{
          background: c.primary, color: '#fff',
          fontSize: 18, fontWeight: 700, padding: '5px 14px',
          borderRadius: 14, flexShrink: 0,
        }}>
          AI
        </div>
      </div>

      {/* Input box (Before) */}
      <div style={{
        background: c.inputBg, borderRadius: 14, padding: '28px 32px',
        border: `2px solid ${c.secondary}`,
        marginBottom: 8,
      }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16,
        }}>
          <div style={{
            background: c.secondaryLight, color: c.secondary,
            fontSize: 20, fontWeight: 700, padding: '4px 14px',
            borderRadius: 4,
          }}>
            输入
          </div>
          <span style={{
            fontSize: 24, fontWeight: 700, color: c.secondary,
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

      {/* Arrow connector */}
      <div style={{
        display: 'flex', justifyContent: 'center', padding: '8px 0',
      }}>
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center',
        }}>
          <div style={{ width: 3, height: 20, background: c.primary, opacity: 0.3 }} />
          {/* Model badge in the middle */}
          <div style={{
            background: c.primaryLight, color: c.primary,
            fontSize: 18, fontWeight: 700, padding: '6px 18px',
            borderRadius: 16, margin: '6px 0',
            border: `1px solid ${c.primary}30`,
          }}>
            AI Processing
          </div>
          <div style={{ width: 3, height: 12, background: c.primary, opacity: 0.3 }} />
          <div style={{
            width: 0, height: 0,
            borderLeft: '10px solid transparent',
            borderRight: '10px solid transparent',
            borderTop: `14px solid ${c.primary}`,
            opacity: 0.3,
          }} />
        </div>
      </div>

      {/* Output box (After) */}
      <div style={{
        background: c.paper, borderRadius: 14, padding: '28px 32px',
        border: `2px solid ${c.green}`,
        boxShadow: '0 2px 12px rgba(34,197,94,0.08)',
      }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16,
        }}>
          <div style={{
            background: c.greenLight, color: c.green,
            fontSize: 20, fontWeight: 700, padding: '4px 14px',
            borderRadius: 4,
          }}>
            输出
          </div>
          <span style={{
            fontSize: 24, fontWeight: 700, color: c.green,
          }}>
            {data.afterLabel || 'AFTER'}
          </span>
          <div style={{
            marginLeft: 'auto',
            background: c.accentLight, color: c.accent,
            fontSize: 16, fontWeight: 700, padding: '4px 12px',
            borderRadius: 12,
          }}>
            ✓ 完成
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
