'use client';
import { CTACardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['red-black-rank'];

export default function CTACard({ data }: { data: CTACardData }) {
  const brand = useBrand();
  const steps = clampItems(data.steps || [], 6);
  const { titleSize: stepTitleSize, descSize: stepDescSize, gap: stepGap } = calcItemScale(steps.length, 3, 30, 22, 28, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      display: 'flex', flexDirection: 'column' as const,
    }}>
      {/* Red gradient header */}
      <div style={{
        background: `linear-gradient(160deg, ${c.primary} 0%, ${c.primaryLight} 100%)`,
        padding: '60px 70px 50px',
        textAlign: 'center',
      }}>
        <div style={{
          fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 800, color: '#fff',
          textShadow: '0 2px 8px rgba(0,0,0,0.3)',
        }}>
          {data.title}
        </div>
        {data.subtitle && (
          <div style={{
            fontSize: 36, fontWeight: 700, color: c.gold, marginTop: 16,
          }}>
            {data.subtitle}
          </div>
        )}
      </div>

      {/* Steps */}
      <div style={{
        paddingTop: data.fontSizes?.paddingTop ?? 40,
        paddingBottom: data.fontSizes?.paddingBottom ?? 220,
        paddingLeft: 70, paddingRight: 70,
        display: 'flex', flexDirection: 'column' as const,
        gap: stepGap,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
        flex: 1,
      }}>
        {steps.map((step, i) => (
          <div key={i} style={{
            background: c.paper, borderRadius: 20, padding: '28px 32px',
            display: 'flex', alignItems: 'center', gap: 20,
            border: `1px solid ${c.line}`,
          }}>
            <div style={{
              width: 60, height: 60, borderRadius: '50%',
              background: `linear-gradient(135deg, ${c.gold}, ${c.goldDark})`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 30, flexShrink: 0,
            }}>
              {step.emoji || '👉'}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: stepTitleSize, fontWeight: 700, color: c.ink }}>
                {step.title}
              </div>
              {step.desc && (
                <div style={{ fontSize: stepDescSize, color: c.muted, marginTop: 6, lineHeight: 1.5 }}>
                  {step.desc}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 70, left: 70, right: 70,
        background: c.cardBg, borderRadius: 20,
        padding: '30px 40px', textAlign: 'center',
        border: `1px solid ${c.line}`,
      }}>
        <div style={{ fontSize: 44, fontWeight: 900, color: c.ink }}>{brand.name}</div>
        <div style={{ fontSize: 24, color: c.gold, marginTop: 8 }}>{brand.slogan}</div>
      </div>

      {/* Bottom bar */}
      <div style={{
        position: 'absolute', bottom: 0, width: '100%', height: 60,
        background: c.primary,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ color: 'rgba(255,255,255,0.9)', fontSize: 24 }}>{brand.handle}</span>
      </div>
    </div>
  );
}
