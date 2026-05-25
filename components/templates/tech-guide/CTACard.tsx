'use client';


import { CTACardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['tech-guide'];

export default function CTACard({ data }: { data: CTACardData }) {
  const brand = useBrand();
  const steps = clampItems(data.steps || [], 6);
  const { titleSize: stepTitleSize, descSize: stepDescSize, gap: stepGap } = calcItemScale(steps.length, 3, 30, 22, 24, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: `linear-gradient(170deg, ${c.bg} 0%, #0B1120 100%)`,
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
            textShadow: '0 0 30px rgba(56, 189, 248, 0.3)',
          }}>
            {data.subtitle}
          </div>
        )}
      </div>

      {/* Steps */}
      <div style={{
        paddingTop: data.fontSizes?.paddingTop ?? 50, paddingBottom: data.fontSizes?.paddingBottom ?? 0, paddingLeft: 70, paddingRight: 70, display: 'flex', flexDirection: 'column', gap: stepGap,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
        flex: 1,
      }}>
        {steps.map((step, i) => (
          <div key={i} style={{
            background: c.paper, borderRadius: 16,
            border: `1px solid ${c.line}`,
            padding: '28px 32px',
            display: 'flex', alignItems: 'center', gap: 20,
          }}>
            <div style={{
              fontSize: 40, flexShrink: 0,
              width: 56, height: 56,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              {step.emoji || '👉'}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: stepTitleSize, fontWeight: 700, color: c.ink }}>
                {step.title}
              </div>
              {step.desc && (
                <div style={{ fontSize: stepDescSize, color: c.muted, marginTop: 6, fontFamily: 'monospace' }}>
                  {step.desc}
                </div>
              )}
            </div>
            <div style={{
              fontSize: 28, fontWeight: 700, color: c.primary, flexShrink: 0,
              fontFamily: 'monospace',
            }}>
              {'->'}
            </div>
          </div>
        ))}
      </div>

      {/* Next preview */}
      {data.nextPreview && (
        <div style={{
          textAlign: 'center', fontSize: 26, color: c.muted,
          padding: '0 70px', marginTop: 6, fontFamily: 'monospace',
        }}>
          <span style={{ color: c.codeText }}>{'// '}</span>
          下期预告：{data.nextPreview}
        </div>
      )}

      {/* Brand box */}
      <div style={{
        margin: '30px 70px', background: c.codeBg,
        border: `1px solid ${c.line}`,
        borderRadius: 16, padding: 36, textAlign: 'center',
      }}>
        <div style={{ fontSize: 48, fontWeight: 900, color: c.primary }}>
          {brand.name}
        </div>
        <div style={{ fontSize: 26, color: c.muted, marginTop: 10, fontFamily: 'monospace' }}>
          {brand.slogan}
        </div>
      </div>

      {/* Terminal footer */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        height: 70, background: c.codeBg,
        borderTop: `1px solid ${c.line}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ color: c.muted, fontSize: 22, fontFamily: 'monospace' }}>
          <span style={{ color: c.green }}>$</span> follow --channel {brand.handle}
        </span>
      </div>
    </div>
  );
}
