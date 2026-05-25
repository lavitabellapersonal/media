'use client';


import { CTACardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['ios-note'];

export default function CTACard({ data }: { data: CTACardData }) {
  const brand = useBrand();
  const steps = clampItems(data.steps || [], 6);
  const { titleSize: stepTitleSize, descSize: stepDescSize, gap: stepGap } = calcItemScale(steps.length, 3, 32, 24, 24, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      display: 'flex', flexDirection: 'column',
    }}>
      {/* Nav Bar */}
      <div style={{
        height: 96, background: c.navBar,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ fontSize: 36, fontWeight: 700, color: '#fff', letterSpacing: 2 }}>
          备忘录
        </span>
      </div>

      {/* Content */}
      <div style={{ paddingTop: data.fontSizes?.paddingTop ?? 60, paddingBottom: data.fontSizes?.paddingBottom ?? 0, paddingLeft: 80, paddingRight: 80 }}>
        {/* Title */}
        <div style={{
          fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 800, color: c.ink,
          textAlign: 'center', marginBottom: 10,
        }}>
          {data.title}
        </div>
        {data.subtitle && (
          <div style={{
            fontSize: 32, color: c.muted, textAlign: 'center',
            marginBottom: 40, fontWeight: 500,
          }}>
            {data.subtitle}
          </div>
        )}

        {/* Steps */}
        <div style={{
          display: 'flex', flexDirection: 'column', gap: stepGap,
          justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
          background: c.sectionBg, borderRadius: 20, padding: '36px 32px',
          flex: 1,
        }}>
          {steps.map((step, i) => (
            <div key={i} style={{
              display: 'flex', alignItems: 'center', gap: 20,
              padding: '20px 0',
              borderBottom: i < steps.length - 1 ? `1px solid ${c.line}` : 'none',
            }}>
              <div style={{
                width: 48, height: 48, borderRadius: '50%',
                background: c.accent, color: '#fff',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 24, fontWeight: 900, flexShrink: 0,
                fontFamily: 'Arial, sans-serif',
              }}>
                {i + 1}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: stepTitleSize, fontWeight: 700, color: c.ink }}>
                  {step.emoji} {step.title}
                </div>
                {step.desc && (
                  <div style={{ fontSize: stepDescSize, color: c.muted, marginTop: 6 }}>
                    {step.desc}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Next preview */}
        {data.nextPreview && (
          <div style={{
            textAlign: 'center', fontSize: 26, color: c.muted,
            marginTop: 30, fontWeight: 500,
          }}>
            下期预告：{data.nextPreview}
          </div>
        )}
      </div>

      {/* CTA Button */}
      <div style={{
        display: 'flex', justifyContent: 'center', marginTop: 40,
      }}>
        <div style={{
          background: c.accent, color: '#fff',
          fontSize: 36, fontWeight: 800, padding: '18px 80px',
          borderRadius: 50, letterSpacing: 4,
        }}>
          关注
        </div>
      </div>

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        height: 120,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexDirection: 'column', gap: 6,
        borderTop: `1px solid ${c.line}`,
      }}>
        <div style={{ fontSize: 36, fontWeight: 900, color: c.ink }}>
          {brand.name}
        </div>
        <div style={{ fontSize: 22, color: c.muted }}>
          {brand.slogan}
        </div>
      </div>
    </div>
  );
}
