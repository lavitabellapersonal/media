'use client';
import { CTACardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['gradient-punch'];

export default function CTACard({ data }: { data: CTACardData }) {
  const brand = useBrand();
  const steps = clampItems(data.steps || [], 6);
  const { titleSize: stepTitleSize, descSize: stepDescSize, gap: stepGap } = calcItemScale(steps.length, 3, 30, 22, 24, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: `linear-gradient(135deg, ${c.bg}, ${c.bgEnd})`,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      padding: '0', display: 'flex', flexDirection: 'column' as const,
    }}>
      {/* Top text */}
      <div style={{ textAlign: 'center', paddingTop: 100 }}>
        <div style={{
          fontSize: data.fontSizes?.titleFontSize || 52, fontWeight: 900, color: c.ink,
          textShadow: '0 2px 10px rgba(0,0,0,0.1)',
        }}>
          {data.title}
        </div>
        {data.subtitle && (
          <div style={{
            fontSize: 34, fontWeight: 600, color: c.muted,
            marginTop: 16,
          }}>
            {data.subtitle}
          </div>
        )}
      </div>

      {/* Steps list */}
      <div style={{
        paddingTop: data.fontSizes?.paddingTop ?? 50,
        paddingBottom: data.fontSizes?.paddingBottom ?? 0,
        paddingLeft: 70, paddingRight: 70,
        display: 'flex', flexDirection: 'column', gap: stepGap,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
        flex: 1,
      }}>
        {steps.map((step, i) => (
          <div key={i} style={{
            background: c.dark,
            borderRadius: 20, padding: '26px 36px',
            display: 'flex', alignItems: 'center', gap: 18,
            border: `1px solid rgba(255,255,255,0.1)`,
          }}>
            <div style={{
              width: 56, height: 56, borderRadius: '50%',
              background: c.yellow,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 30, flexShrink: 0,
            }}>
              {step.emoji || '👉'}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: stepTitleSize, fontWeight: 700, color: c.ink }}>
                {step.title}
              </div>
              {step.desc && (
                <div style={{
                  fontSize: stepDescSize, color: c.muted, marginTop: 4,
                }}>
                  {step.desc}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* CTA highlight */}
      {data.nextPreview && (
        <div style={{
          textAlign: 'center', fontSize: 26, color: c.ink,
          padding: '0 70px', marginTop: 10,
        }}>
          <span style={{
            background: c.primary,
            padding: '6px 20px',
            borderRadius: 20,
            fontWeight: 700,
          }}>
            下期预告：{data.nextPreview}
          </span>
        </div>
      )}

      {/* Brand box */}
      <div style={{
        margin: '30px 70px', background: 'rgba(255,255,255,0.1)',
        backdropFilter: 'blur(10px)',
        borderRadius: 24, padding: 40, textAlign: 'center',
        border: `1px solid ${c.line}`,
      }}>
        <div style={{ fontSize: 48, fontWeight: 900, color: c.ink }}>
          {brand.name}
        </div>
        <div style={{
          fontSize: 26, color: c.muted, marginTop: 10,
        }}>
          {brand.slogan}
        </div>
      </div>

      {/* Footer bar */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        height: 80, background: 'rgba(0,0,0,0.2)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ color: c.muted, fontSize: 26 }}>
          关注我，每天一个AI实战技巧
        </span>
      </div>
    </div>
  );
}
