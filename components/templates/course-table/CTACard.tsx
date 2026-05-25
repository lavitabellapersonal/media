'use client';


import { CTACardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['course-table'];

export default function CTACard({ data }: { data: CTACardData }) {
  const brand = useBrand();
  const steps = clampItems(data.steps || [], 6);
  const { titleSize: stepTitleSize, descSize: stepDescSize, gap: stepGap } = calcItemScale(steps.length, 3, 30, 24, 20, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg,
      fontFamily: '"Noto Sans SC", -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif',
      display: 'flex', flexDirection: 'column' as const,
    }}>
      {/* Green gradient header */}
      <div style={{
        background: `linear-gradient(135deg, ${c.headerBg} 0%, ${c.primary} 100%)`,
        padding: '60px 70px 50px',
        textAlign: 'center',
      }}>
        <div style={{ fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 800, color: c.headerText }}>
          {data.title}
        </div>
        {data.subtitle && (
          <div style={{ fontSize: 32, fontWeight: 500, color: c.accent, marginTop: 16 }}>
            {data.subtitle}
          </div>
        )}
      </div>

      {/* Accent divider */}
      <div style={{ height: 4, background: c.accent }} />

      {/* Steps as schedule entries */}
      <div style={{ paddingTop: data.fontSizes?.paddingTop ?? 40, paddingBottom: data.fontSizes?.paddingBottom ?? 0, paddingLeft: 70, paddingRight: 70, flex: 1, display: 'flex', flexDirection: 'column' as const, justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign) }}>
        {steps.map((step, i) => (
          <div key={i} style={{
            display: 'flex', alignItems: 'flex-start', gap: 20,
            background: c.paper,
            border: `1px solid ${c.line}`,
            borderRadius: 16, padding: '28px 30px',
            marginBottom: stepGap,
            boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
          }}>
            {/* Green numbered indicator */}
            <div style={{
              width: 52, height: 52, flexShrink: 0,
              background: c.primary, color: '#fff',
              borderRadius: 10, display: 'flex',
              alignItems: 'center', justifyContent: 'center',
              fontSize: 26, fontWeight: 800,
            }}>
              {i + 1}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 32 }}>{step.emoji || '📗'}</span>
                <span style={{ fontSize: stepTitleSize, fontWeight: 700, color: c.ink }}>
                  {step.title}
                </span>
              </div>
              {step.desc && (
                <div style={{
                  fontSize: stepDescSize, color: c.muted, marginTop: 8, lineHeight: 1.6,
                }}>
                  {step.desc}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Next preview */}
      {data.nextPreview && (
        <div style={{
          margin: '0 70px', padding: '24px 30px',
          background: c.primaryLight, borderRadius: 12,
          border: `1px dashed ${c.primary}`,
          textAlign: 'center',
        }}>
          <span style={{ fontSize: 24, color: c.primary, fontWeight: 600 }}>
            📅 下期预告：{data.nextPreview}
          </span>
        </div>
      )}

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 80, width: '100%',
        textAlign: 'center',
      }}>
        <div style={{ fontSize: 42, fontWeight: 900, color: c.headerBg }}>{brand.name}</div>
        <div style={{ fontSize: 24, color: c.muted, marginTop: 8 }}>{brand.slogan}</div>
      </div>

      {/* Footer bar */}
      <div style={{
        position: 'absolute', bottom: 0, width: '100%', height: 60,
        background: c.headerBg,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ color: c.headerText, fontSize: 22 }}>{brand.handle}</span>
      </div>
    </div>
  );
}
