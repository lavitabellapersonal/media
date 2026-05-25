'use client';

import { CTACardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['ink-wash'];

export default function CTACard({ data }: { data: CTACardData }) {
  const brand = useBrand();
  const steps = clampItems(data.steps || [], 6);
  const { titleSize: stepTitleSize, descSize: stepDescSize, gap: stepGap } = calcItemScale(steps.length, 3, 30, 22, 28, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: `linear-gradient(180deg, ${c.bg} 0%, ${c.paper} 100%)`,
      fontFamily: '"Noto Serif SC", "Source Han Serif SC", Georgia, serif',
      padding: '0', display: 'flex', flexDirection: 'column' as const,
    }}>
      {/* Ink brush stroke top */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: 8,
        background: 'linear-gradient(90deg, transparent 0%, rgba(44,44,44,0.5) 20%, rgba(44,44,44,0.8) 50%, rgba(44,44,44,0.5) 80%, transparent 100%)',
      }} />

      {/* Top text */}
      <div style={{ textAlign: 'center', paddingTop: 100 }}>
        <div style={{ fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 700, color: c.ink, letterSpacing: 4 }}>
          {data.title}
        </div>
        {data.subtitle && (
          <div style={{ fontSize: 52, fontWeight: 900, color: c.accent, marginTop: 15, letterSpacing: 2 }}>
            {data.subtitle}
          </div>
        )}
      </div>

      {/* Steps list */}
      <div style={{
        paddingTop: data.fontSizes?.paddingTop ?? 50, paddingBottom: data.fontSizes?.paddingBottom ?? 0, paddingLeft: 70, paddingRight: 70, display: 'flex', flexDirection: 'column', gap: stepGap,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
        flex: 1,
      }}>
        {steps.map((step, i) => (
          <div key={i} style={{
            background: c.paper, padding: '30px 35px',
            display: 'flex', alignItems: 'center', gap: 20,
            borderLeft: `3px solid ${c.ink}`,
          }}>
            <div style={{ fontSize: 42, flexShrink: 0 }}>{step.emoji || '🖊️'}</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: stepTitleSize, fontWeight: 700, color: c.ink, letterSpacing: 2 }}>
                {step.title}
              </div>
              {step.desc && (
                <div style={{ fontSize: stepDescSize, color: c.muted, marginTop: 6 }}>
                  {step.desc}
                </div>
              )}
            </div>
            <div style={{ fontSize: 36, fontWeight: 700, color: c.ink, flexShrink: 0 }}>→</div>
          </div>
        ))}
      </div>

      {/* Next preview */}
      {data.nextPreview && (
        <div style={{
          textAlign: 'center', fontSize: 28, color: c.muted,
          padding: '0 70px', marginTop: 10, letterSpacing: 2,
        }}>
          下期预告：{data.nextPreview}
        </div>
      )}

      {/* Brand box */}
      <div style={{
        margin: '30px 70px', background: c.light,
        padding: 40, textAlign: 'center',
        borderTop: `2px solid ${c.ink}`,
        borderBottom: `2px solid ${c.ink}`,
      }}>
        <div style={{ fontSize: 52, fontWeight: 900, color: c.ink, letterSpacing: 4 }}>
          {brand.name}
        </div>
        <div style={{ fontSize: 28, color: c.muted, marginTop: 12, letterSpacing: 2 }}>
          {brand.slogan}
        </div>
      </div>

      {/* Red seal stamp */}
      <div style={{
        position: 'absolute', bottom: 200, right: 90,
        width: 72, height: 72, background: c.accent,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        transform: 'rotate(-5deg)',
      }}>
        <span style={{ color: '#fff', fontSize: 24, fontWeight: 900 }}>印</span>
      </div>

      {/* Footer bar */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        height: 80,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        borderTop: `1px solid ${c.line}`,
      }}>
        <span style={{ color: c.muted, fontSize: 26, letterSpacing: 2 }}>
          关注我，每天一个AI实战技巧
        </span>
      </div>
    </div>
  );
}
