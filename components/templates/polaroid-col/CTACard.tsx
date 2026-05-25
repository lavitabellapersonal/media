'use client';

import { CTACardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['polaroid-col'];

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
      {/* Washi tape */}
      <div style={{
        position: 'absolute', top: 25, left: -10,
        width: 190, height: 38, background: c.tape,
        transform: 'rotate(-12deg)', borderRadius: 2, zIndex: 2,
      }} />
      <div style={{
        position: 'absolute', top: 55, right: -10,
        width: 150, height: 34, background: 'rgba(173,216,230,0.5)',
        transform: 'rotate(10deg)', borderRadius: 2, zIndex: 2,
      }} />

      {/* Title polaroid */}
      <div style={{
        background: c.paper,
        padding: '10px 10px 46px 10px',
        boxShadow: `0 4px 16px ${c.shadow}`,
        transform: 'rotate(-1deg)',
        marginBottom: 20, zIndex: 1,
      }}>
        <div style={{
          background: c.primary, color: c.paper,
          padding: '22px 40px',
          fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 800,
          letterSpacing: 2, textAlign: 'center',
        }}>
          {data.title}
        </div>
      </div>

      {data.subtitle && (
        <div style={{
          textAlign: 'center', margin: '10px 0 30px',
          fontFamily: 'Georgia, "Noto Serif SC", serif',
          fontSize: 48, fontWeight: 700, color: c.primary,
          fontStyle: 'italic', zIndex: 1,
        }}>
          {data.subtitle}
        </div>
      )}

      {/* Steps in polaroid frame */}
      <div style={{
        background: c.paper,
        padding: '16px 16px 50px 16px',
        boxShadow: `0 4px 16px ${c.shadow}`,
        transform: 'rotate(0.5deg)',
        flex: 1, display: 'flex', flexDirection: 'column' as const,
        zIndex: 1,
      }}>
        <div style={{
          background: c.bg, padding: '30px 36px', flex: 1,
          display: 'flex', flexDirection: 'column' as const,
          justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
        }}>
          {steps.map((step, i) => (
            <div key={i} style={{
              display: 'flex', alignItems: 'flex-start',
              marginBottom: i === steps.length - 1 ? 0 : stepGap,
              fontSize: stepTitleSize, lineHeight: 1.6,
              background: c.paper, padding: '14px 20px',
              boxShadow: `0 2px 8px ${c.shadow}`,
              borderLeft: `4px solid ${c.primary}`,
            }}>
              <div style={{
                width: 44, height: 44, borderRadius: '50%',
                background: c.primary, color: c.paper,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 26, fontWeight: 900, marginRight: 16, flexShrink: 0,
                fontFamily: 'Arial, sans-serif',
              }}>
                {i + 1}
              </div>
              <div style={{ flex: 1 }}>
                <strong style={{ color: c.ink }}>{step.title}</strong>
                {step.desc && (
                  <div style={{ fontSize: stepDescSize, color: c.muted }}>{step.desc}</div>
                )}
              </div>
            </div>
          ))}
        </div>
        {/* Caption */}
        <div style={{
          textAlign: 'center', marginTop: 8,
          fontFamily: 'Georgia, "Noto Serif SC", serif',
          fontSize: 22, color: c.caption, fontStyle: 'italic',
        }}>
          {brand.slogan}
        </div>
      </div>

      {data.nextPreview && (
        <div style={{
          marginTop: 30, textAlign: 'center',
          fontFamily: 'Georgia, "Noto Serif SC", serif',
          fontSize: 36, fontWeight: 700, color: c.ink,
          fontStyle: 'italic', zIndex: 1,
        }}>
          下期预告：
          <span style={{
            display: 'inline-block', background: c.primary, color: c.paper,
            padding: '4px 20px', borderRadius: 4, fontSize: 36,
            fontStyle: 'normal',
          }}>
            {data.nextPreview}
          </span>
        </div>
      )}

      {/* Brand */}
      <div style={{
        position: 'absolute', right: 90, bottom: 55,
        fontSize: 26, color: c.muted, letterSpacing: 1, fontWeight: 600,
        zIndex: 1,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
