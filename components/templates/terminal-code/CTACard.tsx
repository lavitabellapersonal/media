'use client';

import { CTACardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['terminal-code'];
const mono = '"Fira Code", "SF Mono", Menlo, "Courier New", monospace';
const syntaxColors = [c.primary, c.secondary, c.accent, c.green, c.purple];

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
      {/* Title bar */}
      <div style={{
        height: 50, background: c.titleBar,
        display: 'flex', alignItems: 'center', padding: '0 20px', gap: 10,
      }}>
        <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#FF5F57' }} />
        <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#FFBD2E' }} />
        <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#28CA41' }} />
        <span style={{ marginLeft: 20, fontFamily: mono, fontSize: 18, color: c.lineNumber }}>action.sh</span>
      </div>

      <div style={{ textAlign: 'center', paddingTop: 60, paddingBottom: 10 }}>
        <div style={{
          fontFamily: mono, fontSize: data.fontSizes?.titleFontSize || 44, fontWeight: 700, color: c.accent,
        }}>
          {data.title}
        </div>
        {data.subtitle && (
          <div style={{
            fontFamily: mono, fontSize: 48, fontWeight: 900, color: c.primary, marginTop: 15,
          }}>
            {data.subtitle}
          </div>
        )}
      </div>

      <div style={{
        paddingTop: data.fontSizes?.paddingTop ?? 30,
        paddingBottom: data.fontSizes?.paddingBottom ?? 0,
        paddingLeft: 40, paddingRight: 50,
        display: 'flex', flexDirection: 'column', gap: stepGap,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign), flex: 1,
      }}>
        {steps.map((step, i) => (
          <div key={i} style={{
            background: c.paper, borderRadius: 8, padding: '24px 30px',
            display: 'flex', alignItems: 'center', gap: 16,
            border: `1px solid ${c.line}`,
          }}>
            {/* Line number */}
            <div style={{
              fontFamily: mono, fontSize: 20, color: c.lineNumber,
              width: 40, textAlign: 'right', flexShrink: 0,
            }}>
              {i + 1}
            </div>
            <div style={{ fontSize: 36, flexShrink: 0 }}>{step.emoji || '$'}</div>
            <div style={{ flex: 1 }}>
              <div style={{
                fontFamily: mono, fontSize: stepTitleSize, fontWeight: 700,
                color: syntaxColors[i % syntaxColors.length],
              }}>
                {step.title}
              </div>
              {step.desc && (
                <div style={{
                  fontFamily: mono, fontSize: stepDescSize,
                  color: c.muted, marginTop: 6, fontStyle: 'italic',
                }}>
                  {'// '}{step.desc}
                </div>
              )}
            </div>
            <div style={{
              fontFamily: mono, fontSize: 30, fontWeight: 700,
              color: c.green, flexShrink: 0,
            }}>
              {'>'}
            </div>
          </div>
        ))}
      </div>

      <div style={{
        margin: '20px 50px', background: c.paper,
        borderRadius: 8, padding: 35, textAlign: 'center',
        border: `1px solid ${c.line}`,
      }}>
        <div style={{ fontFamily: mono, fontSize: 48, fontWeight: 900, color: c.accent }}>{brand.name}</div>
        <div style={{ fontFamily: mono, fontSize: 26, color: c.muted, marginTop: 10 }}>{brand.slogan}</div>
      </div>

      <div style={{
        position: 'absolute', bottom: 0, width: '100%', height: 80,
        background: c.paper, borderTop: `1px solid ${c.line}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ fontFamily: mono, color: c.lineNumber, fontSize: 24 }}>{brand.footer}</span>
      </div>
    </div>
  );
}
