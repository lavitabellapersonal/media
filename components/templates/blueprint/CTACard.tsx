'use client';

import { CTACardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['blueprint'];
const mono = '"SF Mono", Menlo, "Courier New", monospace';
const gridBg = `repeating-linear-gradient(0deg, transparent, transparent 39px, ${c.grid} 39px, ${c.grid} 40px), repeating-linear-gradient(90deg, transparent, transparent 39px, ${c.grid} 39px, ${c.grid} 40px)`;

export default function CTACard({ data }: { data: CTACardData }) {
  const brand = useBrand();
  const steps = clampItems(data.steps || [], 6);
  const { titleSize: stepTitleSize, descSize: stepDescSize, gap: stepGap } = calcItemScale(steps.length, 3, 30, 22, 28, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg,
      fontFamily: '"Noto Sans SC", -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif',
      display: 'flex', flexDirection: 'column' as const,
    }}>
      {/* Grid overlay */}
      <div style={{ position: 'absolute', inset: 0, backgroundImage: gridBg }} />

      <div style={{ position: 'relative', textAlign: 'center', paddingTop: 80 }}>
        <div style={{
          fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 700, color: '#fff',
        }}>
          {data.title}
        </div>
        {data.subtitle && (
          <div style={{
            fontSize: 52, fontWeight: 900, color: c.primary, marginTop: 15,
          }}>
            {data.subtitle}
          </div>
        )}
      </div>

      <div style={{
        position: 'relative',
        paddingTop: data.fontSizes?.paddingTop ?? 40,
        paddingBottom: data.fontSizes?.paddingBottom ?? 0,
        paddingLeft: 60, paddingRight: 60,
        display: 'flex', flexDirection: 'column', gap: stepGap,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign), flex: 1,
      }}>
        {steps.map((step, i) => (
          <div key={i} style={{
            border: `1px dashed ${c.line}`,
            borderRadius: 4, padding: '24px 30px',
            display: 'flex', alignItems: 'center', gap: 20,
            position: 'relative', background: c.primaryLight,
          }}>
            {/* Corner ticks */}
            <div style={{ position: 'absolute', top: -1, left: -1, width: 10, height: 10, borderLeft: `2px solid ${c.primary}`, borderTop: `2px solid ${c.primary}` }} />
            <div style={{ position: 'absolute', bottom: -1, right: -1, width: 10, height: 10, borderRight: `2px solid ${c.primary}`, borderBottom: `2px solid ${c.primary}` }} />

            {/* Step number annotation */}
            <div style={{
              fontFamily: mono, fontSize: 28, fontWeight: 700,
              color: c.accent, flexShrink: 0,
              width: 50, textAlign: 'center',
            }}>
              {String(i + 1).padStart(2, '0')}
            </div>
            <div style={{
              width: 2, height: 40, background: c.line, flexShrink: 0,
            }} />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: stepTitleSize, fontWeight: 700, color: '#fff' }}>{step.title}</div>
              {step.desc && (
                <div style={{ fontSize: stepDescSize, color: c.muted, marginTop: 6 }}>{step.desc}</div>
              )}
            </div>
            <div style={{
              fontFamily: mono, fontSize: 28, fontWeight: 700,
              color: c.primary, flexShrink: 0,
            }}>
              {'>'}
            </div>
          </div>
        ))}
      </div>

      <div style={{
        position: 'relative',
        margin: '25px 60px',
        border: `2px dashed ${c.line}`,
        borderRadius: 4, padding: 35, textAlign: 'center',
        background: c.primaryLight,
      }}>
        {/* Corner ticks */}
        <div style={{ position: 'absolute', top: -1, left: -1, width: 16, height: 16, borderLeft: `2px solid ${c.accent}`, borderTop: `2px solid ${c.accent}` }} />
        <div style={{ position: 'absolute', top: -1, right: -1, width: 16, height: 16, borderRight: `2px solid ${c.accent}`, borderTop: `2px solid ${c.accent}` }} />
        <div style={{ position: 'absolute', bottom: -1, left: -1, width: 16, height: 16, borderLeft: `2px solid ${c.accent}`, borderBottom: `2px solid ${c.accent}` }} />
        <div style={{ position: 'absolute', bottom: -1, right: -1, width: 16, height: 16, borderRight: `2px solid ${c.accent}`, borderBottom: `2px solid ${c.accent}` }} />

        <div style={{ fontSize: 52, fontWeight: 900, color: '#fff' }}>{brand.name}</div>
        <div style={{ fontFamily: mono, fontSize: 26, color: c.accent, marginTop: 10 }}>{brand.slogan}</div>
      </div>

      <div style={{
        position: 'absolute', bottom: 0, width: '100%', height: 80,
        background: 'rgba(10,36,99,0.9)', borderTop: `2px solid ${c.line}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ fontFamily: mono, color: c.primary, fontSize: 24 }}>{brand.footer}</span>
      </div>
    </div>
  );
}
