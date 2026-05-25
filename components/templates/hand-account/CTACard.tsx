'use client';


import { CTACardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['hand-account'];

export default function CTACard({ data }: { data: CTACardData }) {
  const brand = useBrand();
  const steps = clampItems(data.steps || [], 6);
  const { titleSize: stepTitleSize, descSize: stepDescSize, gap: stepGap } = calcItemScale(steps.length, 3, 40, 32, 30, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg, border: `6px solid ${c.orange}`, borderRadius: 28,
      fontFamily: '-apple-system, "PingFang SC", "Microsoft YaHei", sans-serif',
      paddingTop: data.fontSizes?.paddingTop ?? 80, paddingBottom: data.fontSizes?.paddingBottom ?? 110, paddingLeft: 90, paddingRight: 90, display: 'flex', flexDirection: 'column' as const,
    }}>
      <div style={{
        display: 'inline-block', background: c.orange, color: c.ink,
        padding: '22px 46px 22px 40px', fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 800,
        letterSpacing: 2, borderRadius: '14px 14px 14px 0',
        marginBottom: 30,
      }}>
        🎁 {data.title}
      </div>

      {data.subtitle && (
        <div style={{
          fontSize: 56, fontWeight: 900, lineHeight: 1.4, textAlign: 'center',
          margin: '30px 0 50px',
        }}>
          <span style={{
            display: 'inline-block', background: c.orange, color: '#fff',
            padding: '4px 20px', borderRadius: 4,
          }}>
            {data.subtitle}
          </span>
        </div>
      )}

      {/* Steps */}
      <div style={{
        background: '#FFFAF1', border: `4px dashed ${c.orange}`,
        borderRadius: 20, padding: '50px 56px', marginTop: 20,
        flex: 1, display: 'flex', flexDirection: 'column' as const,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
      }}>
        {steps.map((step, i) => (
          <div key={i} style={{
            display: 'flex', alignItems: 'flex-start', marginBottom: i === steps.length - 1 ? 0 : stepGap,
            fontSize: stepTitleSize, lineHeight: 1.6,
          }}>
            <div style={{
              width: 52, height: 52, borderRadius: '50%',
              background: c.orange, color: '#fff',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 30, fontWeight: 900, marginRight: 20, flexShrink: 0,
              fontFamily: 'Arial, sans-serif',
            }}>
              {i + 1}
            </div>
            <div style={{ flex: 1 }}>
              <strong>{step.title}</strong>
              {step.desc && (
                <div style={{ fontSize: stepDescSize, color: '#666' }}>{step.desc}</div>
              )}
            </div>
          </div>
        ))}
      </div>

      {data.nextPreview && (
        <div style={{
          marginTop: 60, textAlign: 'center', fontSize: 38, fontWeight: 800, color: c.ink,
        }}>
          下期预告：
          <span style={{
            display: 'inline-block', background: c.orange, color: '#fff',
            padding: '4px 20px', borderRadius: 4, fontSize: 38,
          }}>
            {data.nextPreview}
          </span>
        </div>
      )}

      <div style={{
        position: 'absolute', right: 90, bottom: 55,
        fontSize: 26, color: '#999', letterSpacing: 1, fontWeight: 600,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
