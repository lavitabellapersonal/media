'use client';


import { CTACardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['dark-tech'];

export default function CTACard({ data }: { data: CTACardData }) {
  const brand = useBrand();
  const steps = clampItems(data.steps || [], 6);
  const { titleSize: stepTitleSize, descSize: stepDescSize, gap: stepGap } = calcItemScale(steps.length, 3, 30, 22, 28, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: `linear-gradient(160deg, ${c.red} 0%, #C44569 40%, #574B90 70%, #303952 100%)`,
      fontFamily: '"Noto Sans SC", -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif',
      display: 'flex', flexDirection: 'column' as const,
    }}>
      <div style={{ textAlign: 'center', paddingTop: 100 }}>
        <div style={{ fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 700, color: '#fff' }}>{data.title}</div>
        {data.subtitle && (
          <div style={{ fontSize: 52, fontWeight: 900, color: c.yellow, marginTop: 15 }}>
            {data.subtitle}
          </div>
        )}
      </div>

      <div style={{ paddingTop: data.fontSizes?.paddingTop ?? 50, paddingBottom: data.fontSizes?.paddingBottom ?? 0, paddingLeft: 70, paddingRight: 70, display: 'flex', flexDirection: 'column', gap: stepGap, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign), flex: 1 }}>
        {steps.map((step, i) => {
          const colors = [c.blue, c.red, c.green, c.purple];
          return (
            <div key={i} style={{
              background: '#fff', borderRadius: 24, padding: '30px 35px',
              display: 'flex', alignItems: 'center', gap: 20,
            }}>
              <div style={{ fontSize: 42, flexShrink: 0 }}>{step.emoji || '👉'}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: stepTitleSize, fontWeight: 700, color: c.gray }}>{step.title}</div>
                {step.desc && (
                  <div style={{ fontSize: stepDescSize, color: c.grayLight, marginTop: 6 }}>{step.desc}</div>
                )}
              </div>
              <div style={{ fontSize: 36, fontWeight: 700, color: colors[i % 4], flexShrink: 0 }}>→</div>
            </div>
          );
        })}
      </div>

      <div style={{
        margin: '30px 70px', background: 'rgba(0,0,0,0.25)',
        borderRadius: 24, padding: 40, textAlign: 'center',
      }}>
        <div style={{ fontSize: 52, fontWeight: 900, color: '#fff' }}>{brand.name}</div>
        <div style={{ fontSize: 28, color: c.yellow, marginTop: 12 }}>{brand.slogan} ✨</div>
      </div>

      <div style={{
        position: 'absolute', bottom: 0, width: '100%', height: 80,
        background: 'rgba(0,0,0,0.3)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ color: 'rgba(255,255,255,0.8)', fontSize: 26 }}>关注我，每天一个AI实战技巧</span>
      </div>
    </div>
  );
}
