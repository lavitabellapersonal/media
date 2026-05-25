'use client';

import { CTACardData } from '@/lib/types';

import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const STEP_COLORS = ['#FF69B4', '#B388FF', '#A5D6A7', '#FFB6C1', '#CE93D8', '#80CBC4'];

export default function CTACard({ data }: { data: CTACardData }) {
  const brand = useBrand();
  const steps = clampItems(data.steps || [], 6);
  const { titleSize: stepTitleSize, descSize: stepDescSize, gap: stepGap } = calcItemScale(steps.length, 3, 30, 22, 28, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: 'linear-gradient(160deg, #FFF0F5 0%, #F8E8FF 50%, #F0E6FF 100%)',
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      padding: '0', display: 'flex', flexDirection: 'column' as const,
    }}>
      {/* Decorative circles */}
      <div style={{
        position: 'absolute', top: -40, left: -40,
        width: 200, height: 200, borderRadius: '50%',
        background: 'rgba(255, 105, 180, 0.1)',
      }} />
      <div style={{
        position: 'absolute', top: 100, right: -30,
        width: 140, height: 140, borderRadius: '50%',
        background: 'rgba(179, 136, 255, 0.12)',
      }} />

      {/* Top text */}
      <div style={{ textAlign: 'center', paddingTop: 100 }}>
        <div style={{ fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 700, color: '#4A1942' }}>
          {data.title}
        </div>
        {data.subtitle && (
          <div style={{
            fontSize: 52, fontWeight: 900, marginTop: 15,
            background: 'linear-gradient(135deg, #FF69B4, #B388FF)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
          }}>
            {data.subtitle}
          </div>
        )}
      </div>

      {/* Steps list */}
      <div style={{
        paddingTop: data.fontSizes?.paddingTop ?? 50,
        paddingBottom: data.fontSizes?.paddingBottom ?? 0,
        paddingLeft: 70, paddingRight: 70,
        display: 'flex', flexDirection: 'column', gap: stepGap,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
        flex: 1,
      }}>
        {steps.map((step, i) => (
          <div key={i} style={{
            background: 'rgba(255, 255, 255, 0.85)',
            borderRadius: 24, padding: '30px 35px',
            display: 'flex', alignItems: 'center', gap: 20,
            boxShadow: '0 3px 16px rgba(179, 136, 255, 0.1)',
          }}>
            <div style={{
              width: 52, height: 52, borderRadius: '50%',
              background: STEP_COLORS[i % STEP_COLORS.length],
              color: '#fff',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 26, fontWeight: 900, flexShrink: 0,
              fontFamily: 'Arial, sans-serif',
              boxShadow: `0 3px 10px ${STEP_COLORS[i % STEP_COLORS.length]}44`,
            }}>
              {step.emoji || (i + 1)}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: stepTitleSize, fontWeight: 700, color: '#4A1942' }}>
                {step.title}
              </div>
              {step.desc && (
                <div style={{ fontSize: stepDescSize, color: '#7B5EA7', marginTop: 6 }}>
                  {step.desc}
                </div>
              )}
            </div>
            <div style={{ fontSize: 36, fontWeight: 700, color: '#FF69B4', flexShrink: 0 }}>{'→'}</div>
          </div>
        ))}
      </div>

      {/* Next preview */}
      {data.nextPreview && (
        <div style={{
          margin: '10px 70px',
          padding: '18px 28px',
          borderRadius: 20,
          border: '2px dashed #FF69B4',
          background: 'rgba(255, 255, 255, 0.6)',
          textAlign: 'center',
          fontSize: 28, color: '#7B5EA7',
        }}>
          {'🌟 下期预告：'}{data.nextPreview}
        </div>
      )}

      {/* Brand box */}
      <div style={{
        margin: '30px 70px',
        background: 'rgba(255, 255, 255, 0.7)',
        borderRadius: 24, padding: 40, textAlign: 'center',
        boxShadow: '0 4px 20px rgba(179, 136, 255, 0.1)',
        border: '1px solid rgba(255, 105, 180, 0.15)',
      }}>
        <div style={{ fontSize: 52, fontWeight: 900, color: '#4A1942' }}>
          {brand.name}
        </div>
        <div style={{ fontSize: 28, color: '#7B5EA7', marginTop: 12 }}>
          {brand.slogan}
        </div>
      </div>

      {/* Footer bar */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        height: 80,
        background: 'rgba(255, 255, 255, 0.5)',
        borderTop: '1px solid rgba(255, 105, 180, 0.15)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ color: '#7B5EA7', fontSize: 26 }}>
          {brand.handle}
        </span>
      </div>
    </div>
  );
}
