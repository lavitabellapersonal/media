'use client';

import { CTACardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['kraft-paper'];

export default function CTACard({ data }: { data: CTACardData }) {
  const brand = useBrand();
  const steps = clampItems(data.steps || [], 6);
  const { titleSize: stepTitleSize, descSize: stepDescSize, gap: stepGap } = calcItemScale(steps.length, 3, 30, 22, 28, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: `linear-gradient(180deg, ${c.bg} 0%, ${c.bgLight} 100%)`,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      padding: '0', display: 'flex', flexDirection: 'column' as const,
    }}>
      {/* Top text */}
      <div style={{ textAlign: 'center', paddingTop: 100 }}>
        <div style={{ fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 700, color: c.ink }}>
          {data.title}
        </div>
        {data.subtitle && (
          <div style={{ fontSize: 52, fontWeight: 900, color: c.accent, marginTop: 15 }}>
            {data.subtitle}
          </div>
        )}
      </div>

      {/* Dashed separator */}
      <div style={{ borderTop: `3px dashed ${c.primary}`, margin: '30px 70px' }} />

      {/* Steps list */}
      <div style={{
        paddingTop: data.fontSizes?.paddingTop ?? 20, paddingBottom: data.fontSizes?.paddingBottom ?? 0, paddingLeft: 70, paddingRight: 70, display: 'flex', flexDirection: 'column', gap: stepGap,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
        flex: 1,
      }}>
        {steps.map((step, i) => (
          <div key={i} style={{
            background: c.paper, borderRadius: 8, padding: '30px 35px',
            display: 'flex', alignItems: 'center', gap: 20,
          }}>
            <div style={{ fontSize: 42, flexShrink: 0 }}>{step.emoji || '📦'}</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: stepTitleSize, fontWeight: 700, color: c.ink }}>
                {step.title}
              </div>
              {step.desc && (
                <div style={{ fontSize: stepDescSize, color: c.muted, marginTop: 6 }}>
                  {step.desc}
                </div>
              )}
            </div>
            <div style={{ fontSize: 36, fontWeight: 700, color: c.accent, flexShrink: 0 }}>→</div>
          </div>
        ))}
      </div>

      {/* Next preview */}
      {data.nextPreview && (
        <div style={{
          textAlign: 'center', fontSize: 28, color: c.muted,
          padding: '0 70px', marginTop: 10,
        }}>
          下期预告：{data.nextPreview}
        </div>
      )}

      {/* Brand box */}
      <div style={{
        margin: '30px 70px', background: c.paper,
        borderRadius: 8, padding: 40, textAlign: 'center',
        border: `3px dashed ${c.primary}`,
      }}>
        <div style={{ fontSize: 52, fontWeight: 900, color: c.ink }}>
          {brand.name}
        </div>
        <div style={{ fontSize: 28, color: c.muted, marginTop: 12 }}>
          {brand.slogan}
        </div>
      </div>

      {/* Footer bar */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        height: 80, background: c.primary,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ color: c.white, fontSize: 26 }}>
          关注我，每天一个AI实战技巧
        </span>
      </div>
    </div>
  );
}
