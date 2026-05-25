'use client';

import { CTACardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['ai-flow'];
const stepColors = [c.primary, c.secondary, c.accent, c.green, c.primary, c.secondary];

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
      {/* Header with violet gradient */}
      <div style={{
        background: `linear-gradient(135deg, ${c.primary} 0%, ${c.secondary} 100%)`,
        padding: '70px 80px 55px', textAlign: 'center',
      }}>
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14,
        }}>
          <div style={{
            fontSize: data.fontSizes?.titleFontSize || 46, fontWeight: 800, color: '#fff',
          }}>
            {data.title}
          </div>
          <div style={{
            background: 'rgba(255,255,255,0.2)', color: '#fff',
            fontSize: 18, fontWeight: 700, padding: '5px 14px',
            borderRadius: 14,
          }}>
            AI
          </div>
        </div>
        {data.subtitle && (
          <div style={{
            fontSize: 36, fontWeight: 700, color: 'rgba(255,255,255,0.9)', marginTop: 14,
          }}>
            {data.subtitle}
          </div>
        )}
      </div>

      {/* Flow steps with arrows */}
      <div style={{
        paddingTop: data.fontSizes?.paddingTop ?? 40,
        paddingBottom: data.fontSizes?.paddingBottom ?? 0,
        paddingLeft: 80, paddingRight: 80,
        display: 'flex', flexDirection: 'column', gap: 0,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
        flex: 1,
      }}>
        {steps.map((step, i) => {
          const color = stepColors[i % stepColors.length];
          return (
            <div key={i}>
              <div style={{
                background: c.paper, borderRadius: 14, padding: '24px 28px',
                display: 'flex', alignItems: 'center', gap: 18,
                border: `1px solid ${c.line}`,
                borderLeft: `5px solid ${color}`,
                boxShadow: '0 1px 6px rgba(0,0,0,0.04)',
              }}>
                {/* Step number */}
                <div style={{
                  width: 48, height: 48, borderRadius: '50%',
                  background: color, color: '#fff',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 22, fontWeight: 900, flexShrink: 0,
                  fontFamily: 'Arial, sans-serif',
                }}>
                  {i + 1}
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
                {/* Color-coded type badge */}
                <div style={{
                  background: `${color}15`, color: color,
                  fontSize: 16, fontWeight: 700, padding: '4px 12px',
                  borderRadius: 12, flexShrink: 0,
                }}>
                  {i === 0 ? '输入' : i === steps.length - 1 ? '输出' : '处理'}
                </div>
              </div>

              {/* Arrow between steps */}
              {i < steps.length - 1 && (
                <div style={{
                  display: 'flex', justifyContent: 'center',
                  height: stepGap, alignItems: 'center',
                }}>
                  <div style={{
                    display: 'flex', flexDirection: 'column', alignItems: 'center',
                  }}>
                    <div style={{ width: 2, height: Math.max(6, stepGap - 16), background: c.primary, opacity: 0.2 }} />
                    <div style={{
                      width: 0, height: 0,
                      borderLeft: '7px solid transparent',
                      borderRight: '7px solid transparent',
                      borderTop: `10px solid ${c.primary}`,
                      opacity: 0.25,
                    }} />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Next preview */}
      {data.nextPreview && (
        <div style={{
          textAlign: 'center', fontSize: 24, color: c.muted,
          padding: '0 80px', marginTop: 10, marginBottom: 10,
        }}>
          下期预告：{data.nextPreview}
        </div>
      )}

      {/* Brand footer */}
      <div style={{
        height: 120, borderTop: `2px solid ${c.line}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexDirection: 'column', gap: 6, background: c.paper,
      }}>
        <div style={{ fontSize: 36, fontWeight: 900, color: c.primary }}>
          {brand.name}
        </div>
        <div style={{ fontSize: 20, color: c.muted }}>
          {brand.slogan}
        </div>
      </div>
    </div>
  );
}
