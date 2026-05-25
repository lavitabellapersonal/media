'use client';


import { CTACardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['logic-visual'];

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
      {/* Top text */}
      <div style={{ textAlign: 'center', paddingTop: 90 }}>
        <div style={{ fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 700, color: c.ink }}>
          {data.title}
        </div>
        {data.subtitle && (
          <div style={{
            fontSize: 50, fontWeight: 900, color: c.primary, marginTop: 16,
          }}>
            {data.subtitle}
          </div>
        )}
      </div>

      {/* Steps as flowchart nodes */}
      <div style={{
        paddingTop: data.fontSizes?.paddingTop ?? 40, paddingBottom: data.fontSizes?.paddingBottom ?? 0, paddingLeft: 70, paddingRight: 70, display: 'flex', flexDirection: 'column',
        alignItems: 'center', gap: 0,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
        flex: 1,
      }}>
        {steps.map((step, i) => (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}>
            {/* Connecting line from previous */}
            {i > 0 && (
              <div style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0,
              }}>
                <div style={{ width: 3, height: 20, background: c.primary, opacity: 0.4 }} />
                <div style={{
                  width: 0, height: 0,
                  borderLeft: '10px solid transparent',
                  borderRight: '10px solid transparent',
                  borderTop: `12px solid ${c.primary}`,
                  opacity: 0.4,
                }} />
              </div>
            )}

            {/* Step node */}
            <div style={{
              background: c.paper, borderRadius: 20,
              border: `2px solid ${c.primary}`,
              padding: '24px 32px', marginTop: i > 0 ? 4 : 0,
              display: 'flex', alignItems: 'center', gap: 20,
              width: '100%',
              boxShadow: '0 4px 16px rgba(124, 58, 237, 0.08)',
            }}>
              <div style={{
                fontSize: 40, flexShrink: 0,
                width: 56, height: 56, borderRadius: '50%',
                background: c.primaryLight,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                {step.emoji || '👉'}
              </div>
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
            </div>
          </div>
        ))}

        {/* Connecting line to brand */}
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0,
        }}>
          <div style={{ width: 3, height: 20, background: c.primary, opacity: 0.4 }} />
          <div style={{
            width: 0, height: 0,
            borderLeft: '10px solid transparent',
            borderRight: '10px solid transparent',
            borderTop: `12px solid ${c.primary}`,
            opacity: 0.4,
          }} />
        </div>
      </div>

      {/* Next preview */}
      {data.nextPreview && (
        <div style={{
          textAlign: 'center', fontSize: 26, color: c.muted,
          padding: '0 70px', marginTop: 0, marginBottom: 16,
        }}>
          下期预告：{data.nextPreview}
        </div>
      )}

      {/* Brand node */}
      <div style={{
        margin: '0 70px', background: c.primaryLight,
        border: `2px solid ${c.primary}`,
        borderRadius: 20, padding: 36, textAlign: 'center',
      }}>
        <div style={{ fontSize: 48, fontWeight: 900, color: c.primary }}>
          {brand.name}
        </div>
        <div style={{ fontSize: 26, color: c.muted, marginTop: 10 }}>
          {brand.slogan}
        </div>
      </div>

      {/* Footer */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        height: 70, background: c.paper,
        borderTop: `2px solid ${c.line}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ color: c.muted, fontSize: 24 }}>
          关注我，每天一个AI实战技巧
        </span>
      </div>
    </div>
  );
}
