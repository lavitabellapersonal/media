'use client';

import { CTACardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['infographic'];

export default function CTACard({ data }: { data: CTACardData }) {
  const brand = useBrand();
  const steps = clampItems(data.steps || [], 6);
  const { titleSize: stepTitleSize, descSize: stepDescSize, gap: stepGap } = calcItemScale(steps.length, 3, 30, 22, 24, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      padding: '0', display: 'flex', flexDirection: 'column' as const,
    }}>
      {/* Header with gradient accent */}
      <div style={{
        background: `linear-gradient(135deg, ${c.accent} 0%, ${c.primary} 100%)`,
        padding: '70px 80px 55px', textAlign: 'center',
      }}>
        <div style={{
          fontSize: data.fontSizes?.titleFontSize || 46, fontWeight: 800, color: '#fff',
        }}>
          {data.title}
        </div>
        {data.subtitle && (
          <div style={{ fontSize: 38, fontWeight: 900, color: 'rgba(255,255,255,0.9)', marginTop: 14 }}>
            {data.subtitle}
          </div>
        )}
      </div>

      {/* Steps as data cards in grid-like layout */}
      <div style={{
        paddingTop: data.fontSizes?.paddingTop ?? 40,
        paddingBottom: data.fontSizes?.paddingBottom ?? 0,
        paddingLeft: 60, paddingRight: 60,
        display: 'flex', flexDirection: 'column', gap: stepGap,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
        flex: 1,
      }}>
        {steps.map((step, i) => (
          <div key={i} style={{
            background: c.paper, borderRadius: 14, padding: '26px 28px',
            display: 'flex', alignItems: 'center', gap: 20,
            boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
            border: `1px solid ${c.line}`,
          }}>
            {/* Big step number */}
            <div style={{
              fontSize: 48, fontWeight: 900, color: c.accent,
              fontFamily: 'Arial, sans-serif',
              width: 60, textAlign: 'center', flexShrink: 0,
              lineHeight: 1,
            }}>
              {String(i + 1).padStart(2, '0')}
            </div>
            <div style={{
              width: 3, height: 40, background: c.line,
              borderRadius: 2, flexShrink: 0,
            }} />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: stepTitleSize, fontWeight: 700, color: c.ink }}>
                {step.title}
              </div>
              {step.desc && (
                <div style={{ fontSize: stepDescSize, color: c.muted, marginTop: 6 }}>
                  {step.desc}
                </div>
              )}
            </div>
            <div style={{
              width: 40, height: 40, borderRadius: '50%',
              background: `${c.green}15`, border: `2px solid ${c.green}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 20, color: c.green, flexShrink: 0,
            }}>
              ✓
            </div>
          </div>
        ))}
      </div>

      {/* Next preview */}
      {data.nextPreview && (
        <div style={{
          textAlign: 'center', fontSize: 24, color: c.muted,
          padding: '0 60px', marginTop: 10,
        }}>
          下期预告：{data.nextPreview}
        </div>
      )}

      {/* Brand footer */}
      <div style={{
        height: 130, borderTop: `2px solid ${c.line}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexDirection: 'column', gap: 6, background: c.paper,
      }}>
        <div style={{ fontSize: 38, fontWeight: 900, color: c.ink }}>
          {brand.name}
        </div>
        <div style={{ fontSize: 20, color: c.muted }}>
          {brand.slogan}
        </div>
      </div>
    </div>
  );
}
