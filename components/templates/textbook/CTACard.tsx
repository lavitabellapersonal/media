'use client';

import { CTACardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['textbook'];

export default function CTACard({ data }: { data: CTACardData }) {
  const brand = useBrand();
  const steps = clampItems(data.steps || [], 6);
  const { titleSize: stepTitleSize, descSize: stepDescSize, gap: stepGap } = calcItemScale(steps.length, 3, 30, 22, 28, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      padding: '0', display: 'flex', flexDirection: 'column' as const,
    }}>
      {/* Header with chapter style */}
      <div style={{
        textAlign: 'center', paddingTop: 80, paddingBottom: 40,
        marginLeft: 80, marginRight: 80,
        borderBottom: `3px solid ${c.primary}`,
      }}>
        <div style={{
          fontSize: 50, fontWeight: 900, color: c.secondary,
          fontFamily: '"Noto Serif SC", Georgia, serif',
          marginBottom: 10,
        }}>
          Summary
        </div>
        <div style={{
          fontSize: data.fontSizes?.titleFontSize || 46, fontWeight: 800, color: c.ink,
        }}>
          {data.title}
        </div>
        {data.subtitle && (
          <div style={{
            fontSize: 38, fontWeight: 600, color: c.primary, marginTop: 14,
            background: c.highlight, display: 'inline-block', padding: '6px 24px',
            borderRadius: 4,
          }}>
            {data.subtitle}
          </div>
        )}
      </div>

      {/* Steps as textbook exercises */}
      <div style={{
        paddingTop: data.fontSizes?.paddingTop ?? 40, paddingBottom: data.fontSizes?.paddingBottom ?? 0, paddingLeft: 80, paddingRight: 80, display: 'flex', flexDirection: 'column', gap: stepGap,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
        flex: 1,
      }}>
        {steps.map((step, i) => (
          <div key={i} style={{
            background: c.paper, borderRadius: 8, padding: '26px 30px',
            display: 'flex', alignItems: 'center', gap: 20,
            border: `1px solid ${c.line}`,
            borderLeft: `5px solid ${c.primary}`,
          }}>
            <div style={{
              fontSize: 36, fontWeight: 900, color: c.secondary,
              flexShrink: 0, fontFamily: 'Georgia, serif',
              width: 50, textAlign: 'center',
            }}>
              {i + 1}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: stepTitleSize, fontWeight: 700, color: c.ink }}>
                {step.title}
              </div>
              {step.desc && (
                <div style={{ fontSize: stepDescSize, color: c.muted, marginTop: 6, lineHeight: 1.7 }}>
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
          padding: '0 80px', marginTop: 10,
        }}>
          下期预告：{data.nextPreview}
        </div>
      )}

      {/* Brand box */}
      <div style={{
        margin: '30px 80px', background: c.sidebar,
        borderRadius: 8, padding: 36, textAlign: 'center',
        border: `2px solid ${c.primary}`,
      }}>
        <div style={{ fontSize: 46, fontWeight: 800, color: c.primary }}>
          {brand.name}
        </div>
        <div style={{ fontSize: 24, color: c.muted, marginTop: 10 }}>
          {brand.slogan}
        </div>
      </div>

      {/* Footer */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        height: 70, background: c.primary,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ color: '#fff', fontSize: 24, letterSpacing: 2 }}>
          关注我，每天一个AI实战技巧
        </span>
      </div>
    </div>
  );
}
