'use client';

import { CTACardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['pop-bold'];

const stepColors = [c.primary, c.secondary, c.accent, c.primary, c.secondary];

export default function CTACard({ data }: { data: CTACardData }) {
  const brand = useBrand();
  const steps = clampItems(data.steps || [], 6);
  const { titleSize: stepTitleSize, descSize: stepDescSize, gap: stepGap } = calcItemScale(steps.length, 3, 40, 32, 30, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg,
      fontFamily: '"PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif',
      paddingTop: data.fontSizes?.paddingTop ?? 80,
      paddingBottom: data.fontSizes?.paddingBottom ?? 110,
      paddingLeft: 90, paddingRight: 90,
      display: 'flex', flexDirection: 'column' as const,
    }}>
      {/* Halftone dots */}
      <div style={{
        position: 'absolute', inset: 0,
        background: 'radial-gradient(circle, rgba(0,0,0,0.08) 1px, transparent 1px)',
        backgroundSize: '12px 12px',
      }} />

      {/* Title */}
      <div style={{
        display: 'inline-block', background: c.primary, color: c.paper,
        border: `4px solid ${c.ink}`, boxShadow: '6px 6px 0 #000000',
        padding: '22px 46px 22px 40px',
        fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 900,
        letterSpacing: 2, marginBottom: 30, zIndex: 1,
      }}>
        {data.title}
      </div>

      {data.subtitle && (
        <div style={{
          fontSize: 56, fontWeight: 900, textAlign: 'center',
          margin: '20px 0 40px', zIndex: 1,
        }}>
          <span style={{
            display: 'inline-block', background: c.paper,
            border: `4px solid ${c.ink}`, boxShadow: '6px 6px 0 #000000',
            padding: '8px 30px', color: c.ink,
          }}>
            {data.subtitle}
          </span>
        </div>
      )}

      {/* Steps container */}
      <div style={{
        background: c.paper, border: `4px solid ${c.ink}`,
        boxShadow: '6px 6px 0 #000000',
        padding: '40px 44px', flex: 1,
        display: 'flex', flexDirection: 'column' as const,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
        zIndex: 1,
      }}>
        {steps.map((step, i) => (
          <div key={i} style={{
            display: 'flex', alignItems: 'flex-start',
            marginBottom: i === steps.length - 1 ? 0 : stepGap,
            fontSize: stepTitleSize, lineHeight: 1.6,
          }}>
            <div style={{
              width: 52, height: 52, borderRadius: '50%',
              background: stepColors[i % stepColors.length],
              border: `3px solid ${c.ink}`,
              color: c.paper,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 30, fontWeight: 900, marginRight: 20, flexShrink: 0,
              fontFamily: 'Arial, sans-serif',
            }}>
              {i + 1}
            </div>
            <div style={{ flex: 1 }}>
              <strong>{step.title}</strong>
              {step.desc && (
                <div style={{ fontSize: stepDescSize, color: '#555' }}>{step.desc}</div>
              )}
            </div>
          </div>
        ))}
      </div>

      {data.nextPreview && (
        <div style={{
          marginTop: 40, textAlign: 'center',
          fontSize: 38, fontWeight: 900, color: c.ink, zIndex: 1,
        }}>
          下期预告：
          <span style={{
            display: 'inline-block', background: c.accent, color: c.ink,
            border: `3px solid ${c.ink}`, boxShadow: '4px 4px 0 #000000',
            padding: '4px 20px', fontSize: 38,
          }}>
            {data.nextPreview}
          </span>
        </div>
      )}

      {/* Brand */}
      <div style={{
        position: 'absolute', right: 90, bottom: 55,
        fontSize: 26, color: c.ink, letterSpacing: 1, fontWeight: 900,
        zIndex: 1,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
