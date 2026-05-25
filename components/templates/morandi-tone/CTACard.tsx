'use client';

import { CTACardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['morandi-tone'];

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
      {/* Top section */}
      <div style={{
        textAlign: 'center', paddingTop: 100,
        borderBottom: `1px solid ${c.line}`,
        paddingBottom: 50, marginLeft: 90, marginRight: 90,
      }}>
        <div style={{
          fontSize: data.fontSizes?.titleFontSize || 46, fontWeight: 700, color: c.ink,
          fontFamily: '"Noto Serif SC", Georgia, serif',
          letterSpacing: 4,
        }}>
          {data.title}
        </div>
        {data.subtitle && (
          <div style={{
            fontSize: 40, fontWeight: 600, color: c.accent, marginTop: 18,
            fontFamily: '"Noto Serif SC", Georgia, serif',
            letterSpacing: 2,
          }}>
            {data.subtitle}
          </div>
        )}
      </div>

      {/* Steps list */}
      <div style={{
        paddingTop: data.fontSizes?.paddingTop ?? 50, paddingBottom: data.fontSizes?.paddingBottom ?? 0, paddingLeft: 90, paddingRight: 90, display: 'flex', flexDirection: 'column', gap: stepGap,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
        flex: 1,
      }}>
        {steps.map((step, i) => (
          <div key={i} style={{
            background: c.paper, borderRadius: 8, padding: '28px 32px',
            display: 'flex', alignItems: 'center', gap: 22,
            border: `1px solid ${c.line}`,
          }}>
            <div style={{ fontSize: 36, flexShrink: 0 }}>{step.emoji || '+'}</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: stepTitleSize, fontWeight: 600, color: c.ink, letterSpacing: 1 }}>
                {step.title}
              </div>
              {step.desc && (
                <div style={{ fontSize: stepDescSize, color: c.muted, marginTop: 6 }}>
                  {step.desc}
                </div>
              )}
            </div>
            <div style={{ fontSize: 28, fontWeight: 500, color: c.primary, flexShrink: 0 }}>→</div>
          </div>
        ))}
      </div>

      {/* Next preview */}
      {data.nextPreview && (
        <div style={{
          textAlign: 'center', fontSize: 26, color: c.muted,
          padding: '0 90px', marginTop: 10,
        }}>
          下期预告：{data.nextPreview}
        </div>
      )}

      {/* Brand box */}
      <div style={{
        margin: '30px 90px', background: c.paper,
        borderRadius: 8, padding: 36, textAlign: 'center',
        border: `1px solid ${c.line}`,
      }}>
        <div style={{
          fontSize: 44, fontWeight: 700, color: c.ink,
          fontFamily: '"Noto Serif SC", Georgia, serif',
          letterSpacing: 4,
        }}>
          {brand.name}
        </div>
        <div style={{ fontSize: 24, color: c.muted, marginTop: 12, letterSpacing: 2 }}>
          {brand.slogan}
        </div>
      </div>

      {/* Footer bar */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        height: 70, background: c.primary,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ color: '#fff', fontSize: 24, letterSpacing: 3 }}>
          关注我，每天一个AI实战技巧
        </span>
      </div>
    </div>
  );
}
