'use client';

import { CTACardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['newspaper-ed'];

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
      {/* Masthead */}
      <div style={{
        textAlign: 'center', paddingTop: 80, paddingBottom: 40,
        marginLeft: 80, marginRight: 80,
      }}>
        <div style={{ height: 4, background: c.ink, marginBottom: 6 }} />
        <div style={{ height: 1, background: c.ink, marginBottom: 24 }} />
        <div style={{
          fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 900, color: c.ink,
          fontFamily: '"Noto Serif SC", Georgia, "Times New Roman", serif',
        }}>
          {data.title}
        </div>
        {data.subtitle && (
          <div style={{
            fontSize: 44, fontWeight: 900, color: c.accent, marginTop: 14,
            fontFamily: '"Noto Serif SC", Georgia, serif',
          }}>
            {data.subtitle}
          </div>
        )}
        <div style={{ height: 1, background: c.ink, marginTop: 24 }} />
        <div style={{ height: 4, background: c.ink, marginTop: 6 }} />
      </div>

      {/* Steps list */}
      <div style={{
        paddingTop: data.fontSizes?.paddingTop ?? 30, paddingBottom: data.fontSizes?.paddingBottom ?? 0, paddingLeft: 80, paddingRight: 80, display: 'flex', flexDirection: 'column', gap: stepGap,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
        flex: 1,
      }}>
        {steps.map((step, i) => (
          <div key={i} style={{
            background: c.paper, padding: '26px 32px',
            display: 'flex', alignItems: 'center', gap: 20,
            borderBottom: `1px solid ${c.lineLight}`,
          }}>
            <div style={{
              fontSize: 40, fontWeight: 900, color: c.accent, flexShrink: 0,
              fontFamily: 'Georgia, serif',
              width: 50, textAlign: 'center',
            }}>
              {i + 1}
            </div>
            <div style={{
              width: 1, height: 40, background: c.lineLight, flexShrink: 0,
            }} />
            <div style={{ flex: 1 }}>
              <div style={{
                fontSize: stepTitleSize, fontWeight: 800, color: c.ink,
                fontFamily: '"Noto Serif SC", Georgia, serif',
              }}>
                {step.title}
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
          padding: '0 80px', marginTop: 10,
          fontFamily: '"Noto Serif SC", Georgia, serif',
          fontStyle: 'italic',
        }}>
          下期预告：{data.nextPreview}
        </div>
      )}

      {/* Brand box */}
      <div style={{
        margin: '30px 80px', padding: 36, textAlign: 'center',
        borderTop: `3px solid ${c.ink}`,
        borderBottom: `3px solid ${c.ink}`,
      }}>
        <div style={{
          fontSize: 46, fontWeight: 900, color: c.ink,
          fontFamily: '"Noto Serif SC", Georgia, serif',
        }}>
          {brand.name}
        </div>
        <div style={{ fontSize: 24, color: c.muted, marginTop: 10, letterSpacing: 3 }}>
          {brand.slogan}
        </div>
      </div>

      {/* Footer */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        height: 70, background: c.ink,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ color: c.paper, fontSize: 24, letterSpacing: 3 }}>
          关注我，每天一个AI实战技巧
        </span>
      </div>
    </div>
  );
}
