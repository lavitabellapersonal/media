'use client';


import { CTACardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['efficient-learn'];

export default function CTACard({ data }: { data: CTACardData }) {
  const brand = useBrand();
  const steps = clampItems(data.steps || [], 6);
  const { titleSize: stepTitleSize, descSize: stepDescSize, gap: stepGap } = calcItemScale(steps.length, 3, 30, 24, 24, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg,
      fontFamily: '"Noto Sans SC", -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif',
      display: 'flex', flexDirection: 'column' as const,
    }}>
      {/* Orange to teal gradient header */}
      <div style={{
        background: `linear-gradient(135deg, ${c.primary} 0%, ${c.accent} 50%, ${c.secondary} 100%)`,
        padding: '60px 70px 50px',
        textAlign: 'center',
      }}>
        <div style={{ fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 800, color: '#fff' }}>
          {data.title}
        </div>
        {data.subtitle && (
          <div style={{
            fontSize: 32, fontWeight: 500, color: 'rgba(255,255,255,0.9)',
            marginTop: 16,
          }}>
            {data.subtitle}
          </div>
        )}
      </div>

      {/* Steps with progress indicators */}
      <div style={{ paddingTop: data.fontSizes?.paddingTop ?? 40, paddingBottom: data.fontSizes?.paddingBottom ?? 0, paddingLeft: 70, paddingRight: 70, flex: 1, display: 'flex', flexDirection: 'column' as const, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign) }}>
        {steps.map((step, i) => (
          <div key={i} style={{
            display: 'flex', alignItems: 'flex-start', gap: 20,
            marginBottom: stepGap,
          }}>
            {/* Progress indicator column */}
            <div style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center',
              flexShrink: 0,
            }}>
              {/* Step number circle */}
              <div style={{
                width: 48, height: 48,
                background: `linear-gradient(135deg, ${c.primary}, ${c.accent})`,
                color: '#fff', borderRadius: '50%',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 24, fontWeight: 800,
              }}>
                {i + 1}
              </div>
              {/* Connecting line */}
              {i < steps.length - 1 && (
                <div style={{
                  width: 3, height: 40,
                  background: c.progressBg,
                  marginTop: 4,
                }} />
              )}
            </div>

            {/* Step card */}
            <div style={{
              flex: 1, background: c.paper, borderRadius: 16,
              padding: '24px 28px',
              boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
              border: `1px solid ${c.line}`,
            }}>
              <div style={{
                display: 'flex', alignItems: 'center', gap: 12,
              }}>
                <span style={{ fontSize: 32 }}>{step.emoji || '📝'}</span>
                <span style={{ fontSize: stepTitleSize, fontWeight: 700, color: c.ink }}>
                  {step.title}
                </span>
              </div>
              {step.desc && (
                <div style={{
                  fontSize: stepDescSize, color: c.muted, marginTop: 8, lineHeight: 1.6,
                }}>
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
          margin: '0 70px', padding: '22px 30px',
          background: c.secondaryLight, borderRadius: 12,
          border: `1px dashed ${c.secondary}`,
          textAlign: 'center',
        }}>
          <span style={{ fontSize: 24, color: c.secondary, fontWeight: 600 }}>
            📖 下期预告：{data.nextPreview}
          </span>
        </div>
      )}

      {/* Brand + motivational footer */}
      <div style={{
        position: 'absolute', bottom: 80, width: '100%',
        textAlign: 'center',
      }}>
        <div style={{ fontSize: 42, fontWeight: 900, color: c.primary }}>{brand.name}</div>
        <div style={{ fontSize: 24, color: c.muted, marginTop: 8 }}>
          坚持学习，每天进步一点点 ✨
        </div>
      </div>

      {/* Footer bar */}
      <div style={{
        position: 'absolute', bottom: 0, width: '100%', height: 60,
        background: `linear-gradient(90deg, ${c.primary}, ${c.secondary})`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ color: '#fff', fontSize: 22 }}>{brand.handle}</span>
      </div>
    </div>
  );
}
