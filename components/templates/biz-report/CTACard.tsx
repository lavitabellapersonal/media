'use client';

import { CTACardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['biz-report'];

export default function CTACard({ data }: { data: CTACardData }) {
  const brand = useBrand();
  const steps = clampItems(data.steps || [], 6);
  const { titleSize: stepTitleSize, descSize: stepDescSize, gap: stepGap } = calcItemScale(steps.length, 3, 30, 22, 24, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      padding: '0', display: 'flex', flexDirection: 'column' as const,
    }}>
      {/* Blue top bar */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0,
        height: 8, background: c.primary,
      }} />

      {/* Top text */}
      <div style={{ textAlign: 'center', paddingTop: 90 }}>
        <div style={{ fontSize: data.fontSizes?.titleFontSize || 50, fontWeight: 800, color: c.ink }}>
          {data.title}
        </div>
        {data.subtitle && (
          <div style={{
            fontSize: 32, fontWeight: 500, color: c.muted,
            marginTop: 16,
          }}>
            {data.subtitle}
          </div>
        )}
      </div>

      {/* Separator */}
      <div style={{
        width: 80, height: 3, background: c.primary, borderRadius: 2,
        margin: '36px auto 0',
      }} />

      {/* Steps list */}
      <div style={{
        paddingTop: data.fontSizes?.paddingTop ?? 44, paddingBottom: data.fontSizes?.paddingBottom ?? 0, paddingLeft: 70, paddingRight: 70, display: 'flex', flexDirection: 'column', gap: stepGap,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
        flex: 1,
      }}>
        {steps.map((step, i) => (
          <div key={i} style={{
            background: '#F5F7FA',
            borderRadius: 12, padding: '24px 32px',
            display: 'flex', alignItems: 'center', gap: 20,
            borderLeft: `4px solid ${c.primary}`,
          }}>
            <div style={{
              width: 44, height: 44, borderRadius: '50%',
              background: c.primary, color: '#FFFFFF',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 22, fontWeight: 800, flexShrink: 0,
              fontFamily: 'Arial, sans-serif',
            }}>
              {i + 1}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: stepTitleSize, fontWeight: 700, color: c.ink }}>
                {step.title}
              </div>
              {step.desc && (
                <div style={{
                  fontSize: stepDescSize, color: c.muted, marginTop: 4,
                }}>
                  {step.desc}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Next preview in blue-bordered box */}
      {data.nextPreview && (
        <div style={{
          margin: '10px 70px 20px',
          border: `2px solid ${c.primary}`,
          borderRadius: 12, padding: '24px 32px',
          textAlign: 'center',
        }}>
          <span style={{ fontSize: 24, color: c.primary, fontWeight: 600 }}>
            下期预告：
          </span>
          <span style={{ fontSize: 24, color: c.ink, fontWeight: 500 }}>
            {data.nextPreview}
          </span>
        </div>
      )}

      {/* Brand box */}
      <div style={{
        margin: '10px 70px 30px', background: '#F5F7FA',
        borderRadius: 16, padding: 36, textAlign: 'center',
      }}>
        <div style={{ fontSize: 44, fontWeight: 800, color: c.ink }}>
          {brand.name}
        </div>
        <div style={{
          fontSize: 24, color: c.muted, marginTop: 10,
        }}>
          {brand.slogan}
        </div>
      </div>

      {/* Footer bar */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        height: 6, background: c.primary,
      }} />
    </div>
  );
}
