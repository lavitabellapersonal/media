'use client';

import { CTACardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['notion-style'];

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
      {/* Notion-style header */}
      <div style={{
        background: c.paper, padding: '60px 80px 50px',
        borderBottom: `1px solid ${c.line}`,
      }}>
        <div style={{
          fontSize: 22, color: c.muted, marginBottom: 16,
          display: 'flex', alignItems: 'center', gap: 8,
        }}>
          <span>📋</span>
          <span>行动指南</span>
        </div>
        <div style={{ fontSize: data.fontSizes?.titleFontSize || 46, fontWeight: 700, color: c.ink }}>
          {data.title}
        </div>
        {data.subtitle && (
          <div style={{
            fontSize: 36, fontWeight: 600, color: c.primary, marginTop: 12,
            display: 'inline-flex', alignItems: 'center', gap: 8,
          }}>
            <span style={{
              background: '#E8F4F8', padding: '4px 16px', borderRadius: 4,
            }}>
              {data.subtitle}
            </span>
          </div>
        )}
      </div>

      {/* Steps as Notion to-do list */}
      <div style={{
        paddingTop: data.fontSizes?.paddingTop ?? 40,
        paddingBottom: data.fontSizes?.paddingBottom ?? 0,
        paddingLeft: 80, paddingRight: 80,
        display: 'flex', flexDirection: 'column', gap: stepGap,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
        flex: 1,
      }}>
        {steps.map((step, i) => (
          <div key={i} style={{
            background: c.paper, borderRadius: 8, padding: '24px 28px',
            display: 'flex', alignItems: 'center', gap: 18,
            border: `1px solid ${c.line}`,
          }}>
            {/* Checkbox */}
            <div style={{
              width: 36, height: 36, borderRadius: 4,
              border: `2px solid ${c.primary}`,
              background: 'transparent',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0, fontSize: 14, color: c.muted,
              fontFamily: 'Arial, sans-serif',
            }}>
              {i + 1}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: stepTitleSize, fontWeight: 600, color: c.ink }}>
                {step.title}
              </div>
              {step.desc && (
                <div style={{ fontSize: stepDescSize, color: c.muted, marginTop: 6 }}>
                  {step.desc}
                </div>
              )}
            </div>
            <div style={{ fontSize: 24, color: c.muted, flexShrink: 0 }}>→</div>
          </div>
        ))}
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
        height: 120, borderTop: `1px solid ${c.line}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexDirection: 'column', gap: 6,
      }}>
        <div style={{ fontSize: 36, fontWeight: 700, color: c.ink }}>
          {brand.name}
        </div>
        <div style={{ fontSize: 20, color: c.muted }}>
          {brand.slogan}
        </div>
      </div>
    </div>
  );
}
