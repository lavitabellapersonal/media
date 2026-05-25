'use client';

import { CTACardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['sticky-memo'];

const noteColors = [c.yellow, c.blue, c.green, c.pink, c.orange];

export default function CTACard({ data }: { data: CTACardData }) {
  const brand = useBrand();
  const steps = clampItems(data.steps || [], 6);
  const { titleSize: stepTitleSize, descSize: stepDescSize, gap: stepGap } = calcItemScale(steps.length, 3, 40, 32, 30, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg,
      fontFamily: '"PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif',
      paddingTop: data.fontSizes?.paddingTop ?? 80,
      paddingBottom: data.fontSizes?.paddingBottom ?? 110,
      paddingLeft: 90, paddingRight: 90,
      display: 'flex', flexDirection: 'column' as const,
    }}>
      {/* Cork texture */}
      <div style={{
        position: 'absolute', inset: 0,
        background: 'radial-gradient(circle, rgba(0,0,0,0.06) 1px, transparent 1px)',
        backgroundSize: '20px 20px',
      }} />

      {/* Title on orange sticky */}
      <div style={{
        position: 'relative', display: 'inline-block',
        background: c.orange, padding: '22px 46px 22px 40px',
        fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 800,
        letterSpacing: 2, color: c.ink,
        transform: 'rotate(-1deg)',
        boxShadow: '4px 4px 8px rgba(0,0,0,0.15)',
        marginBottom: 30, zIndex: 1,
      }}>
        <div style={{
          width: 12, height: 12, borderRadius: '50%', background: c.pin,
          position: 'absolute', top: -6, left: '50%', marginLeft: -6,
        }} />
        {data.title}
      </div>

      {data.subtitle && (
        <div style={{
          position: 'relative',
          background: c.yellow, padding: '16px 36px',
          transform: 'rotate(1deg)',
          boxShadow: '4px 4px 8px rgba(0,0,0,0.15)',
          fontSize: 52, fontWeight: 900, textAlign: 'center',
          color: c.ink, marginBottom: 30, zIndex: 1,
        }}>
          <div style={{
            width: 12, height: 12, borderRadius: '50%', background: c.pin,
            position: 'absolute', top: -6, left: '50%', marginLeft: -6,
          }} />
          {data.subtitle}
        </div>
      )}

      {/* Steps as sticky notes */}
      <div style={{
        flex: 1, display: 'flex', flexDirection: 'column' as const,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
        zIndex: 1,
      }}>
        {steps.map((step, i) => {
          const noteColor = noteColors[i % noteColors.length];
          const rotation = (i % 2 === 0 ? -1.5 : 2);
          return (
            <div key={i} style={{
              position: 'relative',
              background: noteColor,
              padding: '20px 28px 20px 64px',
              marginBottom: i === steps.length - 1 ? 0 : stepGap,
              transform: `rotate(${rotation}deg)`,
              boxShadow: '4px 4px 8px rgba(0,0,0,0.15)',
              fontSize: stepTitleSize, lineHeight: 1.6,
            }}>
              <div style={{
                width: 12, height: 12, borderRadius: '50%', background: c.pin,
                position: 'absolute', top: -6, left: 24,
              }} />
              <div style={{
                position: 'absolute', left: 18, top: '50%', marginTop: -18,
                width: 36, height: 36, borderRadius: '50%',
                background: 'rgba(0,0,0,0.15)', color: c.ink,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 24, fontWeight: 900, fontFamily: 'Arial, sans-serif',
              }}>
                {i + 1}
              </div>
              <div>
                <strong>{step.title}</strong>
                {step.desc && (
                  <div style={{ fontSize: stepDescSize, color: c.muted }}>{step.desc}</div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {data.nextPreview && (
        <div style={{
          position: 'relative',
          background: c.blue, padding: '20px 36px',
          transform: 'rotate(0.5deg)',
          boxShadow: '4px 4px 8px rgba(0,0,0,0.15)',
          marginTop: 30, textAlign: 'center',
          fontSize: 38, fontWeight: 800, color: c.ink, zIndex: 1,
        }}>
          <div style={{
            width: 12, height: 12, borderRadius: '50%', background: c.pin,
            position: 'absolute', top: -6, left: '50%', marginLeft: -6,
          }} />
          下期预告：{data.nextPreview}
        </div>
      )}

      {/* Brand */}
      <div style={{
        position: 'absolute', right: 90, bottom: 55,
        fontSize: 26, color: 'rgba(255,255,255,0.7)', letterSpacing: 1, fontWeight: 600,
        zIndex: 1,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
