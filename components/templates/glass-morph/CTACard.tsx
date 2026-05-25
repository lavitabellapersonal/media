'use client';

import { CTACardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['glass-morph'];

export default function CTACard({ data }: { data: CTACardData }) {
  const brand = useBrand();
  const steps = clampItems(data.steps || [], 6);
  const { titleSize: stepTitleSize, descSize: stepDescSize, gap: stepGap } = calcItemScale(steps.length, 3, 30, 22, 28, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: `linear-gradient(160deg, ${c.bg} 0%, #1a0d37 50%, ${c.bgEnd} 100%)`,
      fontFamily: '"Noto Sans SC", -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif',
      display: 'flex', flexDirection: 'column' as const,
    }}>
      {/* Glow orbs */}
      <div style={{
        position: 'absolute', top: -100, left: '50%', width: 500, height: 500,
        borderRadius: '50%', background: 'rgba(167,139,250,0.1)', filter: 'blur(100px)',
        transform: 'translateX(-50%)',
      }} />

      <div style={{ textAlign: 'center', paddingTop: 100 }}>
        <div style={{
          fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 700, color: '#fff',
          textShadow: '0 0 30px rgba(167,139,250,0.4)',
        }}>
          {data.title}
        </div>
        {data.subtitle && (
          <div style={{
            fontSize: 52, fontWeight: 900, marginTop: 15,
            background: `linear-gradient(135deg, ${c.primary}, ${c.accent})`,
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}>
            {data.subtitle}
          </div>
        )}
      </div>

      <div style={{
        paddingTop: data.fontSizes?.paddingTop ?? 50,
        paddingBottom: data.fontSizes?.paddingBottom ?? 0,
        paddingLeft: 60, paddingRight: 60,
        display: 'flex', flexDirection: 'column', gap: stepGap,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign), flex: 1,
      }}>
        {steps.map((step, i) => (
          <div key={i} style={{
            background: c.paper, border: `1px solid ${c.paperBorder}`,
            backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)',
            borderRadius: 24, padding: '28px 35px',
            display: 'flex', alignItems: 'center', gap: 20,
            boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
          }}>
            <div style={{ fontSize: 42, flexShrink: 0 }}>{step.emoji || '✦'}</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: stepTitleSize, fontWeight: 700, color: '#fff' }}>{step.title}</div>
              {step.desc && (
                <div style={{ fontSize: stepDescSize, color: c.muted, marginTop: 6 }}>{step.desc}</div>
              )}
            </div>
            <div style={{
              fontSize: 36, fontWeight: 700, color: c.primary, flexShrink: 0,
              textShadow: '0 0 15px rgba(167,139,250,0.4)',
            }}>
              →
            </div>
          </div>
        ))}
      </div>

      <div style={{
        margin: '30px 60px',
        background: c.paper, border: `1px solid ${c.paperBorder}`,
        backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)',
        borderRadius: 24, padding: 40, textAlign: 'center',
        boxShadow: '0 8px 32px rgba(167,139,250,0.15)',
      }}>
        <div style={{ fontSize: 52, fontWeight: 900, color: '#fff', textShadow: '0 0 30px rgba(167,139,250,0.3)' }}>{brand.name}</div>
        <div style={{ fontSize: 28, color: c.primary, marginTop: 12 }}>{brand.slogan}</div>
      </div>

      <div style={{
        position: 'absolute', bottom: 0, width: '100%', height: 80,
        background: 'rgba(0,0,0,0.3)',
        backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ color: 'rgba(255,255,255,0.8)', fontSize: 26 }}>{brand.footer}</span>
      </div>
    </div>
  );
}
