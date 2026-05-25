'use client';


import { CTACardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['study-handbook'];

const checkColors = [c.primary, c.green, c.blue, c.yellow];

export default function CTACard({ data }: { data: CTACardData }) {
  const brand = useBrand();
  const steps = clampItems(data.steps || [], 6);
  const { titleSize: stepTitleSize, descSize: stepDescSize, gap: stepGap } = calcItemScale(steps.length, 3, 34, 26, 40, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg,
      fontFamily: '"Noto Sans SC", -apple-system, "PingFang SC", sans-serif',
      display: 'flex', flexDirection: 'column' as const,
    }}>
      {/* Washi tape strips at top */}
      <div style={{ display: 'flex', width: '100%' }}>
        <div style={{ flex: 1, height: 14, background: c.primary, opacity: 0.8 }} />
        <div style={{ flex: 1, height: 14, background: c.green, opacity: 0.8 }} />
        <div style={{ flex: 1, height: 14, background: c.blue, opacity: 0.8 }} />
        <div style={{ flex: 1, height: 14, background: c.yellow, opacity: 0.8 }} />
      </div>

      {/* Title */}
      <div style={{
        padding: '50px 80px 0', position: 'relative',
      }}>
        <div style={{ display: 'inline-block', position: 'relative' }}>
          <div style={{
            position: 'absolute', bottom: 4, left: -6, right: -6,
            height: '40%', background: c.marker, opacity: 0.6, borderRadius: 4,
          }} />
          <span style={{
            fontSize: data.fontSizes?.titleFontSize || 52, fontWeight: 900, color: c.ink,
            position: 'relative', letterSpacing: 2,
          }}>
            {data.title}
          </span>
        </div>
        {data.subtitle && (
          <div style={{
            fontSize: 30, color: c.muted, marginTop: 12,
          }}>
            {data.subtitle}
          </div>
        )}
      </div>

      {/* Steps as checklist */}
      <div style={{ paddingTop: data.fontSizes?.paddingTop ?? 44, paddingBottom: data.fontSizes?.paddingBottom ?? 0, paddingLeft: 80, paddingRight: 80, flex: 1, display: 'flex', flexDirection: 'column' as const, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign) }}>
        {steps.map((step, i) => {
          const color = checkColors[i % checkColors.length];
          return (
            <div key={i} style={{
              display: 'flex', gap: 24, marginBottom: stepGap, alignItems: 'flex-start',
            }}>
              {/* Colorful checkbox */}
              <div style={{
                width: 42, height: 42, borderRadius: 10,
                background: color, flexShrink: 0, marginTop: 4,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '1px 2px 4px rgba(0,0,0,0.1)',
              }}>
                <span style={{
                  fontSize: 24, color: '#fff', fontWeight: 900,
                }}>
                  ✓
                </span>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{
                  fontSize: stepTitleSize, fontWeight: 700, color: c.ink,
                  lineHeight: 1.4,
                }}>
                  {step.emoji} {step.title}
                </div>
                {step.desc && (
                  <div style={{
                    fontSize: stepDescSize, color: c.muted, lineHeight: 1.7,
                    marginTop: 6,
                  }}>
                    {step.desc}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Next preview as sticky note */}
      {data.nextPreview && (
        <div style={{
          margin: '20px 80px 0', position: 'relative',
        }}>
          <div style={{
            position: 'absolute', top: -12, left: '50%', transform: 'translateX(-50%)',
            width: 100, height: 24, background: c.blueLight, opacity: 0.8,
            borderRadius: 2,
          }} />
          <div style={{
            background: c.blueLight, padding: '36px 32px 28px',
            borderRadius: 4, transform: 'rotate(0.5deg)',
          }}>
            <div style={{
              fontSize: 22, fontWeight: 800, color: c.blue,
              marginBottom: 10, letterSpacing: 2,
            }}>
              📌 下期预告
            </div>
            <div style={{
              fontSize: 28, color: c.ink, lineHeight: 1.6,
            }}>
              {data.nextPreview}
            </div>
          </div>
        </div>
      )}

      {/* Brand footer - sticker style */}
      <div style={{
        position: 'absolute', bottom: 40, left: 80, right: 80,
        display: 'flex', justifyContent: 'center',
      }}>
        <div style={{
          background: c.primaryLight, padding: '16px 40px',
          borderRadius: 20, transform: 'rotate(-1deg)',
          boxShadow: '2px 3px 8px rgba(0,0,0,0.08)',
          display: 'flex', alignItems: 'center', gap: 16,
        }}>
          <div style={{
            fontSize: 30, fontWeight: 800, color: c.primary,
          }}>
            {brand.name}
          </div>
          <div style={{
            fontSize: 20, color: c.muted,
          }}>
            {brand.slogan}
          </div>
        </div>
      </div>
    </div>
  );
}
