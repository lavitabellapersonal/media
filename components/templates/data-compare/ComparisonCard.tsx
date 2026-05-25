'use client';


import { ComparisonCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { clampText, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['data-compare'];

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
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 160,
      paddingLeft: 0,
      paddingRight: 0,
      justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
    }}>
      {/* Header */}
      <div style={{
        background: c.header, padding: '50px 80px',
      }}>
        <div style={{
          fontSize: data.fontSizes?.titleFontSize || 46, fontWeight: 800, color: c.paper, lineHeight: 1.3,
        }}>
          {data.title}
        </div>
        {data.sceneName && (
          <div style={{
            fontSize: 26, color: 'rgba(255,255,255,0.7)', marginTop: 12,
          }}>
            {data.sceneName}
          </div>
        )}
      </div>

      {/* Comparison sections */}
      <div style={{
        padding: '40px 60px', display: 'flex', flexDirection: 'column', gap: 32,
      }}>
        {/* Before section - red indicator */}
        <div style={{
          background: c.paper, borderRadius: 16,
          border: `2px solid ${c.line}`, overflow: 'hidden',
          boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
        }}>
          <div style={{
            background: c.redLight, padding: '16px 32px',
            display: 'flex', alignItems: 'center', gap: 12,
            borderBottom: `2px solid ${c.line}`,
          }}>
            <div style={{
              width: 14, height: 14, borderRadius: '50%',
              background: c.red, flexShrink: 0,
            }} />
            <div style={{
              fontSize: 26, fontWeight: 700, color: c.red,
              letterSpacing: 1,
            }}>
              {data.beforeLabel || 'BEFORE'}
            </div>
          </div>
          <div style={{
            fontSize: data.fontSizes?.bodyFontSize || 30, color: c.ink, lineHeight: 1.8,
            padding: '28px 32px',
          }}>
            {beforeText}
          </div>
        </div>

        {/* VS divider */}
        <div style={{
          textAlign: 'center', fontSize: 32, fontWeight: 900,
          color: c.muted, letterSpacing: 4,
        }}>
          VS
        </div>

        {/* After section - green indicator */}
        <div style={{
          background: c.paper, borderRadius: 16,
          border: `2px solid ${c.green}`, overflow: 'hidden',
          boxShadow: '0 2px 12px rgba(16,185,129,0.1)',
        }}>
          <div style={{
            background: c.greenLight, padding: '16px 32px',
            display: 'flex', alignItems: 'center', gap: 12,
            borderBottom: `2px solid ${c.green}`,
          }}>
            <div style={{
              width: 14, height: 14, borderRadius: '50%',
              background: c.green, flexShrink: 0,
            }} />
            <div style={{
              fontSize: 26, fontWeight: 700, color: c.green,
              letterSpacing: 1,
            }}>
              {data.afterLabel || 'AFTER'}
            </div>
          </div>
          <div style={{
            fontSize: data.fontSizes?.bodyFontSize || 30, color: c.ink, lineHeight: 1.8,
            padding: '28px 32px',
          }}>
            {afterText}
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
