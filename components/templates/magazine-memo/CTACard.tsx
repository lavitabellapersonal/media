'use client';


import { CTACardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['magazine-memo'];

export default function CTACard({ data }: { data: CTACardData }) {
  const brand = useBrand();
  const steps = clampItems(data.steps || [], 6);
  const { titleSize: stepTitleSize, descSize: stepDescSize, gap: stepGap } = calcItemScale(steps.length, 3, 34, 26, 44, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg,
      fontFamily: c.serif,
      display: 'flex', flexDirection: 'column' as const,
    }}>
      {/* Black border frame */}
      <div style={{
        position: 'absolute', top: 40, left: 40, right: 40, bottom: 40,
        border: `2px solid ${c.ink}`, paddingTop: data.fontSizes?.paddingTop ?? 60, paddingBottom: data.fontSizes?.paddingBottom ?? 60, paddingLeft: 60, paddingRight: 60,
      }}>
        {/* Title */}
        <div style={{
          fontSize: data.fontSizes?.titleFontSize || 56, fontWeight: 900, color: c.ink,
          letterSpacing: 3, lineHeight: 1.3, marginBottom: 12,
        }}>
          {data.title}
        </div>
        {data.subtitle && (
          <div style={{
            fontSize: 30, color: c.muted, marginTop: 8, marginBottom: 8,
            letterSpacing: 2, fontFamily: '"Noto Sans SC", sans-serif',
          }}>
            {data.subtitle}
          </div>
        )}

        {/* Red accent line */}
        <div style={{
          width: 60, height: 4, background: c.accent, marginTop: 24, marginBottom: 56,
        }} />

        {/* Steps */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column' as const, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign) }}>
          {steps.map((step, i) => (
            <div key={i} style={{
              display: 'flex', gap: 28, marginBottom: stepGap, alignItems: 'flex-start',
            }}>
              {/* Minimal numbering */}
              <div style={{
                fontSize: 40, fontWeight: 900, color: c.accent,
                lineHeight: 1, minWidth: 48, fontFamily: c.serif,
              }}>
                {String(i + 1).padStart(2, '0')}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{
                  fontSize: stepTitleSize, fontWeight: 700, color: c.ink,
                  lineHeight: 1.4, letterSpacing: 1,
                }}>
                  {step.emoji} {step.title}
                </div>
                {step.desc && (
                  <div style={{
                    fontSize: stepDescSize, color: c.muted, lineHeight: 1.7,
                    marginTop: 8, fontFamily: '"Noto Sans SC", sans-serif',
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
            marginTop: 32, padding: '28px 32px',
            background: c.paper, border: `1px solid ${c.line}`,
          }}>
            <div style={{
              fontSize: 22, color: c.muted, letterSpacing: 4,
              marginBottom: 12, fontFamily: '"Noto Sans SC", sans-serif',
            }}>
              NEXT
            </div>
            <div style={{
              fontSize: 30, color: c.ink, lineHeight: 1.6,
              fontFamily: '"Noto Sans SC", sans-serif',
            }}>
              {data.nextPreview}
            </div>
          </div>
        )}

        {/* Brand footer */}
        <div style={{
          position: 'absolute', bottom: 60, left: 60, right: 60,
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          borderTop: `1px solid ${c.line}`, paddingTop: 24,
        }}>
          <div style={{
            fontSize: 28, fontWeight: 700, color: c.ink, letterSpacing: 2,
          }}>
            {brand.name}
          </div>
          <div style={{
            fontSize: 20, color: c.muted, letterSpacing: 1,
            fontFamily: '"Noto Sans SC", sans-serif',
          }}>
            {brand.handle}
          </div>
        </div>
      </div>
    </div>
  );
}
