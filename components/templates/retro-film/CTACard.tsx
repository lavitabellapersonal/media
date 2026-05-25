'use client';

import { CTACardData } from '@/lib/types';

import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = {
  bg: '#FFF8E7',
  cream: '#F5E6D0',
  amber: '#8B4513',
  olive: '#6B705C',
  orange: '#CC7832',
  red: '#C0392B',
  ink: '#3E2723',
  ink2: '#5D4037',
};

export default function CTACard({ data }: { data: CTACardData }) {
  const brand = useBrand();
  const steps = clampItems(data.steps || [], 6);
  const { titleSize: stepTitleSize, descSize: stepDescSize, gap: stepGap } = calcItemScale(steps.length, 3, 40, 32, 30, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  // Film strip sprocket holes for decoration
  const sprockets = Array.from({ length: 12 }, (_, i) => i);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg, borderRadius: 28,
      fontFamily: 'Georgia, "Noto Serif SC", "Source Han Serif SC", "PingFang SC", serif',
      paddingTop: data.fontSizes?.paddingTop ?? 80,
      paddingBottom: data.fontSizes?.paddingBottom ?? 110,
      paddingLeft: 90,
      paddingRight: 90,
      display: 'flex', flexDirection: 'column' as const,
    }}>
      {/* Film strip decoration - right edge */}
      <div style={{
        position: 'absolute', right: 18, top: 40, bottom: 40,
        display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
        alignItems: 'center', width: 30,
      }}>
        {sprockets.map((i) => (
          <div key={i} style={{
            width: 18, height: 18, borderRadius: '50%',
            background: 'rgba(62,39,35,0.15)',
            border: '2px solid rgba(62,39,35,0.2)',
          }} />
        ))}
      </div>

      {/* Film strip border right */}
      <div style={{
        position: 'absolute', right: 52, top: 0, bottom: 0, width: 3,
        background: 'rgba(139,69,19,0.2)',
      }} />

      {/* Title */}
      <div style={{
        display: 'inline-block', background: c.amber, color: c.bg,
        padding: '20px 44px 20px 38px', fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 800,
        letterSpacing: 2, borderRadius: '12px 12px 12px 0',
        marginBottom: 30,
      }}>
        {data.title}
      </div>

      {data.subtitle && (
        <div style={{
          fontSize: 52, fontWeight: 900, lineHeight: 1.4, textAlign: 'center' as const,
          margin: '20px 0 40px',
        }}>
          <span style={{
            display: 'inline-block', background: c.orange, color: '#fff',
            padding: '6px 24px', borderRadius: 6,
          }}>
            {data.subtitle}
          </span>
        </div>
      )}

      {/* Steps with vintage numbered badges */}
      <div style={{
        background: c.cream, border: `3px solid ${c.amber}`,
        borderRadius: 20, padding: '44px 48px', marginTop: 16,
        flex: 1, display: 'flex', flexDirection: 'column' as const,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
      }}>
        {steps.map((step, i) => (
          <div key={i} style={{
            display: 'flex', alignItems: 'flex-start',
            marginBottom: i === steps.length - 1 ? 0 : stepGap,
            fontSize: stepTitleSize, lineHeight: 1.6,
          }}>
            {/* Vintage numbered badge */}
            <div style={{
              width: 52, height: 52, borderRadius: '50%',
              background: c.amber, color: c.bg,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 28, fontWeight: 900, marginRight: 20, flexShrink: 0,
              fontFamily: '"Courier New", Courier, monospace',
              boxShadow: '0 2px 6px rgba(139,69,19,0.25)',
            }}>
              {i + 1}
            </div>
            <div style={{ flex: 1 }}>
              <strong style={{ color: c.ink }}>{step.title}</strong>
              {step.desc && (
                <div style={{ fontSize: stepDescSize, color: c.ink2 }}>{step.desc}</div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Next preview in polaroid-style frame */}
      {data.nextPreview && (
        <div style={{
          marginTop: 50, textAlign: 'center' as const,
        }}>
          <div style={{
            display: 'inline-block', background: '#FFFFFF',
            padding: '20px 40px 36px 40px',
            boxShadow: '0 4px 16px rgba(62,39,35,0.15)',
            borderRadius: 6,
          }}>
            <div style={{ fontSize: 26, color: c.olive, marginBottom: 8, fontStyle: 'italic' }}>
              Next episode
            </div>
            <div style={{ fontSize: 38, fontWeight: 800, color: c.ink }}>
              {data.nextPreview}
            </div>
          </div>
        </div>
      )}

      {/* Brand */}
      <div style={{
        position: 'absolute', left: 90, bottom: 50,
        fontSize: 24, color: c.olive, letterSpacing: 1, fontWeight: 600,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
