'use client';
import { CTACardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['checklist-planner'];

export default function CTACard({ data }: { data: CTACardData }) {
  const brand = useBrand();
  const steps = clampItems(data.steps || [], 6);
  const { titleSize: stepTitleSize, descSize: stepDescSize, gap: stepGap } = calcItemScale(steps.length, 3, 34, 26, 40, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      display: 'flex', flexDirection: 'column' as const,
    }}>
      {/* Planner grid decoration background */}
      {Array.from({ length: 6 }).map((_, row) =>
        Array.from({ length: 5 }).map((_, col) => (
          <div key={`${row}-${col}`} style={{
            position: 'absolute',
            top: 80 + row * 240,
            left: 60 + col * 220,
            width: 200, height: 220,
            border: `1px solid ${c.line}`,
            borderRadius: 8, opacity: 0.15,
          }} />
        ))
      )}

      {/* Title */}
      <div style={{
        padding: '60px 80px 0', position: 'relative',
      }}>
        <div style={{ display: 'inline-block', position: 'relative' }}>
          <div style={{
            position: 'absolute', bottom: 2, left: -6, right: -6,
            height: 8, background: c.primaryLight, borderRadius: 4,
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

      {/* Steps as checklist items with numbered circles */}
      <div style={{
        paddingTop: data.fontSizes?.paddingTop ?? 44,
        paddingBottom: data.fontSizes?.paddingBottom ?? 0,
        paddingLeft: 80, paddingRight: 80,
        flex: 1, display: 'flex', flexDirection: 'column' as const,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
      }}>
        {steps.map((step, i) => (
          <div key={i} style={{
            display: 'flex', gap: 24, marginBottom: stepGap, alignItems: 'flex-start',
          }}>
            {/* Numbered circle */}
            <div style={{
              width: 48, height: 48, borderRadius: '50%',
              background: c.primary, flexShrink: 0, marginTop: 2,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 2px 8px rgba(33,150,243,0.3)',
            }}>
              <span style={{
                fontSize: 24, color: '#fff', fontWeight: 900,
              }}>
                {i + 1}
              </span>
            </div>
            {/* Connecting line to next step */}
            {i < steps.length - 1 && (
              <div style={{
                position: 'absolute', left: 103, marginTop: 52,
                width: 2, height: stepGap, background: c.primaryLight,
              }} />
            )}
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
        ))}
      </div>

      {/* Next preview */}
      {data.nextPreview && (
        <div style={{
          margin: '20px 80px 0', position: 'relative',
        }}>
          <div style={{
            background: c.checkBg, padding: '32px 32px 28px',
            borderRadius: 16, border: `2px solid ${c.greenLight}`,
          }}>
            <div style={{
              fontSize: 22, fontWeight: 800, color: c.green,
              marginBottom: 10, letterSpacing: 2,
              display: 'flex', alignItems: 'center', gap: 8,
            }}>
              <span style={{
                width: 28, height: 28, borderRadius: 6,
                background: c.green, display: 'inline-flex',
                alignItems: 'center', justifyContent: 'center',
                fontSize: 16, color: '#fff', fontWeight: 900,
              }}>✓</span>
              下期预告
            </div>
            <div style={{
              fontSize: 28, color: c.ink, lineHeight: 1.6,
            }}>
              {data.nextPreview}
            </div>
          </div>
        </div>
      )}

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 40, left: 80, right: 80,
        display: 'flex', justifyContent: 'center',
      }}>
        <div style={{
          background: c.paper, padding: '16px 40px',
          borderRadius: 16, border: `2px solid ${c.line}`,
          boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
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
