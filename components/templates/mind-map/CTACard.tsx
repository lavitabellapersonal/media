'use client';

import { CTACardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['mind-map'];
const branches = [c.branch1, c.branch2, c.branch3, c.branch4, c.branch5, c.branch6];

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
      {/* Header as central node */}
      <div style={{
        padding: '60px 80px 40px', textAlign: 'center',
      }}>
        <div style={{
          display: 'inline-block', background: c.center,
          color: '#fff', fontSize: data.fontSizes?.titleFontSize || 44,
          fontWeight: 800, padding: '20px 50px', borderRadius: 60,
          boxShadow: '0 4px 20px rgba(43,108,176,0.2)',
        }}>
          {data.title}
        </div>
        {data.subtitle && (
          <div style={{
            fontSize: 34, fontWeight: 700, color: c.center, marginTop: 20,
          }}>
            {data.subtitle}
          </div>
        )}
      </div>

      {/* Steps as branching nodes with vertical line */}
      <div style={{
        paddingTop: data.fontSizes?.paddingTop ?? 20,
        paddingBottom: data.fontSizes?.paddingBottom ?? 0,
        paddingLeft: 80, paddingRight: 80,
        display: 'flex', flexDirection: 'column', gap: stepGap,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
        flex: 1, position: 'relative',
      }}>
        {/* Vertical connecting line */}
        <div style={{
          position: 'absolute', left: 106, top: 0, bottom: 0,
          width: 4, background: c.center, opacity: 0.15,
        }} />

        {steps.map((step, i) => {
          const branchColor = branches[i % branches.length];
          return (
            <div key={i} style={{
              display: 'flex', alignItems: 'center', gap: 20,
            }}>
              {/* Node dot */}
              <div style={{
                width: 52, height: 52, borderRadius: '50%',
                background: branchColor, color: '#fff',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 24, fontWeight: 900, flexShrink: 0,
                zIndex: 1, boxShadow: `0 2px 8px ${branchColor}40`,
              }}>
                {i + 1}
              </div>

              {/* Step content node */}
              <div style={{
                flex: 1, background: c.paper, borderRadius: 12,
                padding: '20px 28px',
                borderLeft: `4px solid ${branchColor}`,
                boxShadow: '0 1px 6px rgba(0,0,0,0.05)',
              }}>
                <div style={{ fontSize: stepTitleSize, fontWeight: 700, color: c.ink }}>
                  {step.title}
                </div>
                {step.desc && (
                  <div style={{ fontSize: stepDescSize, color: c.muted, marginTop: 6 }}>
                    {step.desc}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Next preview */}
      {data.nextPreview && (
        <div style={{
          textAlign: 'center', fontSize: 24, color: c.muted,
          padding: '0 80px', marginTop: 10, marginBottom: 10,
        }}>
          下期预告：{data.nextPreview}
        </div>
      )}

      {/* Brand footer */}
      <div style={{
        height: 120, borderTop: `2px solid ${c.line}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexDirection: 'column', gap: 6, background: c.paper,
      }}>
        <div style={{ fontSize: 36, fontWeight: 800, color: c.center }}>
          {brand.name}
        </div>
        <div style={{ fontSize: 20, color: c.muted }}>
          {brand.slogan}
        </div>
      </div>
    </div>
  );
}
