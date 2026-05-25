'use client';

import { CTACardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['ins-clean'];

export default function CTACard({ data }: { data: CTACardData }) {
  const brand = useBrand();
  const steps = clampItems(data.steps || [], 6);
  const { titleSize: stepTitleSize, descSize: stepDescSize, gap: stepGap } = calcItemScale(steps.length, 3, 30, 22, 28, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.paper,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      padding: '0', display: 'flex', flexDirection: 'column' as const,
    }}>
      {/* Top section */}
      <div style={{
        textAlign: 'center', paddingTop: 90,
        paddingBottom: 40,
        borderBottom: `1px solid ${c.line}`,
        marginLeft: 70, marginRight: 70,
      }}>
        <div style={{
          fontSize: data.fontSizes?.titleFontSize || 46, fontWeight: 800, color: c.ink,
        }}>
          {data.title}
        </div>
        {data.subtitle && (
          <div style={{
            fontSize: 42, fontWeight: 700, color: c.primary, marginTop: 14,
          }}>
            {data.subtitle}
          </div>
        )}
      </div>

      {/* Steps list */}
      <div style={{
        paddingTop: data.fontSizes?.paddingTop ?? 40, paddingBottom: data.fontSizes?.paddingBottom ?? 0, paddingLeft: 60, paddingRight: 60, display: 'flex', flexDirection: 'column', gap: stepGap,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
        flex: 1,
      }}>
        {steps.map((step, i) => (
          <div key={i} style={{
            background: c.bg, borderRadius: 12, padding: '26px 30px',
            border: `1px solid ${c.line}`,
            display: 'flex', alignItems: 'center', gap: 18,
          }}>
            <div style={{
              width: 44, height: 44, borderRadius: '50%',
              background: c.primary, color: '#fff',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 22, fontWeight: 700, flexShrink: 0,
              fontFamily: 'Arial, sans-serif',
            }}>
              {i + 1}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: stepTitleSize, fontWeight: 700, color: c.ink }}>
                {step.title}
              </div>
              {step.desc && (
                <div style={{ fontSize: stepDescSize, color: c.muted, marginTop: 5 }}>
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
          padding: '0 70px', marginTop: 10,
        }}>
          下期预告：{data.nextPreview}
        </div>
      )}

      {/* Brand box */}
      <div style={{
        margin: '30px 60px', background: c.bg,
        borderRadius: 12, padding: 36, textAlign: 'center',
        border: `1px solid ${c.line}`,
      }}>
        <div style={{ fontSize: 44, fontWeight: 800, color: c.ink }}>
          {brand.name}
        </div>
        <div style={{ fontSize: 24, color: c.muted, marginTop: 10 }}>
          {brand.slogan}
        </div>
      </div>

      {/* Footer bar */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        height: 70, borderTop: `1px solid ${c.line}`,
        background: c.paper,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ color: c.muted, fontSize: 24 }}>
          关注我，每天一个AI实战技巧
        </span>
      </div>
    </div>
  );
}
