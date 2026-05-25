'use client';

import { CTACardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['aurora-glow'];
const glowColors = [c.glow1, c.glow2, c.glow3, c.glow4];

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
      {/* Aurora blobs */}
      <div style={{
        position: 'absolute', top: -100, left: '30%', width: 500, height: 500,
        borderRadius: '50%', background: `radial-gradient(circle, ${c.glow2}28 0%, transparent 70%)`,
        filter: 'blur(60px)',
      }} />
      <div style={{
        position: 'absolute', bottom: 100, right: -50, width: 400, height: 400,
        borderRadius: '50%', background: `radial-gradient(circle, ${c.glow4}22 0%, transparent 70%)`,
        filter: 'blur(50px)',
      }} />

      <div style={{ textAlign: 'center', paddingTop: 100 }}>
        <div style={{
          fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 700, color: '#fff',
          textShadow: `0 0 30px ${c.glow2}66`,
        }}>
          {data.title}
        </div>
        {data.subtitle && (
          <div style={{
            fontSize: 52, fontWeight: 900, marginTop: 15,
            background: `linear-gradient(135deg, ${c.glow1}, ${c.primary}, ${c.glow3})`,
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
        {steps.map((step, i) => {
          const glowColor = glowColors[i % glowColors.length];
          return (
            <div key={i} style={{
              background: c.paper, borderRadius: 24, padding: '28px 35px',
              display: 'flex', alignItems: 'center', gap: 20,
              borderLeft: `4px solid ${glowColor}`,
              boxShadow: `0 0 20px ${glowColor}15`,
            }}>
              <div style={{ fontSize: 42, flexShrink: 0 }}>{step.emoji || '✦'}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: stepTitleSize, fontWeight: 700, color: '#fff' }}>{step.title}</div>
                {step.desc && (
                  <div style={{ fontSize: stepDescSize, color: c.muted, marginTop: 6 }}>{step.desc}</div>
                )}
              </div>
              <div style={{
                fontSize: 36, fontWeight: 700, color: glowColor, flexShrink: 0,
                textShadow: `0 0 15px ${glowColor}66`,
              }}>
                →
              </div>
            </div>
          );
        })}
      </div>

      <div style={{
        margin: '30px 60px', background: c.paper,
        borderRadius: 24, padding: 40, textAlign: 'center',
        border: `1px solid ${c.line}`,
      }}>
        <div style={{ fontSize: 52, fontWeight: 900, color: '#fff', textShadow: `0 0 30px ${c.glow2}44` }}>{brand.name}</div>
        <div style={{ fontSize: 28, color: c.accent, marginTop: 12 }}>{brand.slogan}</div>
      </div>

      <div style={{
        position: 'absolute', bottom: 0, width: '100%', height: 80,
        background: 'rgba(0,0,0,0.4)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ color: 'rgba(255,255,255,0.8)', fontSize: 26 }}>{brand.footer}</span>
      </div>
    </div>
  );
}
