'use client';

import { CTACardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['iso-3d'];

export default function CTACard({ data }: { data: CTACardData }) {
  const brand = useBrand();
  const steps = clampItems(data.steps || [], 6);
  const { titleSize: stepTitleSize, descSize: stepDescSize, gap: stepGap } = calcItemScale(steps.length, 3, 30, 22, 28, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: `linear-gradient(160deg, ${c.bg} 0%, ${c.bgEnd} 100%)`,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      padding: '0', display: 'flex', flexDirection: 'column' as const,
    }}>
      {/* Geometric decorations */}
      <div style={{
        position: 'absolute', top: 60, right: 80,
        width: 40, height: 40, borderRadius: '50%',
        background: c.accent, opacity: 0.2,
      }} />
      <div style={{
        position: 'absolute', top: 150, left: 50,
        width: 20, height: 20, background: c.secondary, opacity: 0.3,
        transform: 'rotate(45deg)',
      }} />
      <div style={{
        position: 'absolute', bottom: 300, right: 60,
        width: 16, height: 16, borderRadius: '50%',
        background: c.primary, opacity: 0.25,
      }} />

      {/* Top text */}
      <div style={{ textAlign: 'center', paddingTop: 100 }}>
        <div style={{ fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 700, color: '#fff' }}>
          {data.title}
        </div>
        {data.subtitle && (
          <div style={{ fontSize: 52, fontWeight: 900, color: c.accent, marginTop: 15 }}>
            {data.subtitle}
          </div>
        )}
      </div>

      {/* Steps as floating 3D cards */}
      <div style={{
        paddingTop: data.fontSizes?.paddingTop ?? 50, paddingBottom: data.fontSizes?.paddingBottom ?? 0, paddingLeft: 60, paddingRight: 60, display: 'flex', flexDirection: 'column', gap: stepGap,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
        flex: 1,
      }}>
        {steps.map((step, i) => (
          <div key={i} style={{
            background: c.paper, borderRadius: 20, padding: '30px 35px',
            display: 'flex', alignItems: 'center', gap: 20,
            boxShadow: '0 8px 24px rgba(108,99,255,0.2), 0 3px 10px rgba(0,0,0,0.12)',
            transform: `perspective(800px) rotateY(${i % 2 === 0 ? '-2' : '2'}deg)`,
          }}>
            <div style={{ fontSize: 42, flexShrink: 0 }}>{step.emoji || '🚀'}</div>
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
            <div style={{ fontSize: 36, fontWeight: 700, color: c.primary, flexShrink: 0 }}>→</div>
          </div>
        ))}
      </div>

      {/* Next preview */}
      {data.nextPreview && (
        <div style={{
          textAlign: 'center', fontSize: 28, color: 'rgba(255,255,255,0.6)',
          padding: '0 70px', marginTop: 10,
        }}>
          下期预告：{data.nextPreview}
        </div>
      )}

      {/* Brand box */}
      <div style={{
        margin: '30px 60px', background: c.paper,
        borderRadius: 20, padding: 40, textAlign: 'center',
        boxShadow: '0 10px 30px rgba(108,99,255,0.2), 0 4px 12px rgba(0,0,0,0.15)',
        transform: 'perspective(1000px) rotateY(-1deg)',
      }}>
        <div style={{ fontSize: 52, fontWeight: 900, color: c.primary }}>
          {brand.name}
        </div>
        <div style={{ fontSize: 28, color: c.muted, marginTop: 12 }}>
          {brand.slogan}
        </div>
      </div>

      {/* Footer bar */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        height: 80, background: 'rgba(0,0,0,0.4)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ color: 'rgba(255,255,255,0.7)', fontSize: 26 }}>
          关注我，每天一个AI实战技巧
        </span>
      </div>
    </div>
  );
}
