'use client';

import { CTACardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['sticker-fun'];

const stepEmojis = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣'];
const bgColors = [c.primaryLight, c.secondaryLight, c.accentLight, '#F3E5F5', '#FFF9C4', '#E0F2F1'];

export default function CTACard({ data }: { data: CTACardData }) {
  const brand = useBrand();
  const steps = clampItems(data.steps || [], 6);
  const { titleSize: stepTitleSize, descSize: stepDescSize, gap: stepGap } = calcItemScale(steps.length, 3, 40, 32, 30, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg,
      fontFamily: '"PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif',
      paddingTop: data.fontSizes?.paddingTop ?? 80,
      paddingBottom: data.fontSizes?.paddingBottom ?? 110,
      paddingLeft: 90, paddingRight: 90,
      display: 'flex', flexDirection: 'column' as const,
    }}>
      {/* Sparkles */}
      <div style={{ position: 'absolute', top: 40, right: 50, fontSize: 40, opacity: 0.3 }}>✦</div>
      <div style={{ position: 'absolute', bottom: 180, left: 50, fontSize: 30, opacity: 0.2 }}>★</div>

      {/* Title pill */}
      <div style={{
        display: 'inline-block',
        background: c.primary, color: c.paper,
        padding: '22px 46px 22px 40px',
        fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 800,
        letterSpacing: 2, borderRadius: 999,
        marginBottom: 30, zIndex: 1,
        boxShadow: '0 4px 16px rgba(255,107,107,0.25)',
      }}>
        🎁 {data.title}
      </div>

      {data.subtitle && (
        <div style={{
          fontSize: 52, fontWeight: 900, textAlign: 'center',
          margin: '20px 0 40px', zIndex: 1,
        }}>
          <span style={{
            display: 'inline-block',
            background: `linear-gradient(135deg, ${c.primary}, ${c.purple})`,
            color: c.paper, padding: '8px 30px',
            borderRadius: 20,
          }}>
            {data.subtitle}
          </span>
        </div>
      )}

      {/* Steps container */}
      <div style={{
        background: c.paper, border: `3px solid ${c.line}`,
        borderRadius: 30, padding: '40px 44px',
        flex: 1, display: 'flex', flexDirection: 'column' as const,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
        boxShadow: '0 4px 20px rgba(0,0,0,0.06)',
        zIndex: 1,
      }}>
        {steps.map((step, i) => (
          <div key={i} style={{
            display: 'flex', alignItems: 'flex-start',
            marginBottom: i === steps.length - 1 ? 0 : stepGap,
            fontSize: stepTitleSize, lineHeight: 1.6,
            background: bgColors[i % bgColors.length],
            padding: '16px 24px', borderRadius: 20,
          }}>
            <div style={{
              fontSize: 36, marginRight: 16, flexShrink: 0,
            }}>
              {stepEmojis[i]}
            </div>
            <div style={{ flex: 1 }}>
              <strong style={{ color: c.ink }}>{step.title}</strong>
              {step.desc && (
                <div style={{ fontSize: stepDescSize, color: c.muted }}>{step.desc}</div>
              )}
            </div>
          </div>
        ))}
      </div>

      {data.nextPreview && (
        <div style={{
          marginTop: 40, textAlign: 'center',
          fontSize: 38, fontWeight: 800, color: c.ink, zIndex: 1,
        }}>
          下期预告：
          <span style={{
            display: 'inline-block',
            background: c.yellow, color: c.ink,
            padding: '4px 24px', borderRadius: 999,
            fontSize: 38,
          }}>
            ✨ {data.nextPreview}
          </span>
        </div>
      )}

      {/* Brand */}
      <div style={{
        position: 'absolute', right: 90, bottom: 55,
        fontSize: 26, color: c.muted, letterSpacing: 1, fontWeight: 600,
        zIndex: 1,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
