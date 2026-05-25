'use client';

import { CTACardData } from '@/lib/types';

import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

export default function CTACard({ data }: { data: CTACardData }) {
  const brand = useBrand();
  const steps = clampItems(data.steps || [], 6);
  const { titleSize: stepTitleSize, descSize: stepDescSize, gap: stepGap } = calcItemScale(steps.length, 3, 30, 22, 28, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: 'linear-gradient(160deg, #0a0a1a 0%, #0d0d2b 40%, #0a0a1a 100%)',
      fontFamily: '"Noto Sans SC", -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif',
      display: 'flex', flexDirection: 'column' as const,
    }}>
      {/* Header */}
      <div style={{ textAlign: 'center', paddingTop: 100 }}>
        <div style={{
          fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 700, color: '#fff',
          textShadow: '0 0 20px rgba(0,240,255,0.5)',
        }}>
          {data.title}
        </div>
        {data.subtitle && (
          <div style={{
            fontSize: 52, fontWeight: 900,
            color: '#00f0ff', marginTop: 15,
            textShadow: '0 0 25px rgba(0,240,255,0.6), 0 0 50px rgba(0,240,255,0.3)',
          }}>
            {data.subtitle}
          </div>
        )}
      </div>

      {/* Steps */}
      <div style={{
        paddingTop: data.fontSizes?.paddingTop ?? 50,
        paddingBottom: data.fontSizes?.paddingBottom ?? 0,
        paddingLeft: 70, paddingRight: 70,
        display: 'flex', flexDirection: 'column',
        gap: stepGap,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
        flex: 1,
      }}>
        {steps.map((step, i) => {
          const neonColors = ['#00f0ff', '#ff00ff', '#4d7fff', '#00ff88'];
          const neonColor = neonColors[i % neonColors.length];
          return (
            <div key={i} style={{
              background: 'rgba(255,255,255,0.04)', borderRadius: 24, padding: '30px 35px',
              display: 'flex', alignItems: 'center', gap: 20,
              border: `1px solid ${neonColor}33`,
              boxShadow: `0 0 15px ${neonColor}15`,
            }}>
              <div style={{ fontSize: 42, flexShrink: 0 }}>{step.emoji || '👉'}</div>
              <div style={{ flex: 1 }}>
                <div style={{
                  fontSize: stepTitleSize, fontWeight: 700, color: '#fff',
                  textShadow: '0 0 6px rgba(255,255,255,0.15)',
                }}>
                  {step.title}
                </div>
                {step.desc && (
                  <div style={{ fontSize: stepDescSize, color: 'rgba(255,255,255,0.55)', marginTop: 6 }}>
                    {step.desc}
                  </div>
                )}
              </div>
              <div style={{
                fontSize: 28, fontWeight: 700, flexShrink: 0,
                width: 44, height: 44,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                border: `2px solid ${neonColor}`,
                borderRadius: '50%',
                color: neonColor,
                boxShadow: `0 0 10px ${neonColor}60`,
                textShadow: `0 0 8px ${neonColor}`,
              }}>
                {i + 1}
              </div>
            </div>
          );
        })}
      </div>

      {/* Next preview / Brand area */}
      <div style={{
        margin: '30px 70px', background: 'rgba(0,240,255,0.05)',
        borderRadius: 24, padding: 40, textAlign: 'center',
        border: '1px solid rgba(0,240,255,0.3)',
        boxShadow: '0 0 25px rgba(0,240,255,0.1), inset 0 0 25px rgba(0,240,255,0.05)',
      }}>
        {data.nextPreview && (
          <div style={{
            fontSize: 28, color: 'rgba(255,255,255,0.6)', marginBottom: 16,
          }}>
            {data.nextPreview}
          </div>
        )}
        <div style={{
          fontSize: 52, fontWeight: 900, color: '#fff',
          textShadow: '0 0 15px rgba(0,240,255,0.4)',
        }}>
          {brand.name}
        </div>
        <div style={{
          fontSize: 28, color: '#00f0ff', marginTop: 12,
          textShadow: '0 0 10px rgba(0,240,255,0.4)',
        }}>
          {brand.slogan}
        </div>
      </div>

      {/* Footer */}
      <div style={{
        position: 'absolute', bottom: 0, width: '100%', height: 80,
        background: 'rgba(0,0,0,0.6)',
        borderTop: '1px solid rgba(0,240,255,0.2)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ color: 'rgba(0,240,255,0.7)', fontSize: 26, textShadow: '0 0 8px rgba(0,240,255,0.2)' }}>{brand.handle}</span>
      </div>
    </div>
  );
}
