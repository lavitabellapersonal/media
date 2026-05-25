'use client';


import { ComparisonCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { clampText, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['study-handbook'];

export default function ComparisonCard({ data }: { data: ComparisonCardData }) {
  const brand = useBrand();
  const beforeText = clampText(data.beforeText || '', 150);
  const afterText = clampText(data.afterText || '', 150);
  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      display: 'flex', flexDirection: 'column' as const,
      background: c.bg,
      fontFamily: '"Noto Sans SC", -apple-system, "PingFang SC", sans-serif',
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 0,
      paddingLeft: 0,
      paddingRight: 0,
      justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
    }}>
      {/* Title */}
      <div style={{
        padding: '60px 80px 0', position: 'relative',
      }}>
        <div style={{ display: 'inline-block', position: 'relative' }}>
          <div style={{
            position: 'absolute', bottom: 4, left: -6, right: -6,
            height: '40%', background: c.marker, opacity: 0.6, borderRadius: 4,
          }} />
          <span style={{
            fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 900, color: c.ink,
            position: 'relative', letterSpacing: 2,
          }}>
            {data.title}
          </span>
        </div>
        {data.sceneName && (
          <div style={{
            fontSize: 28, color: c.muted, marginTop: 12,
          }}>
            {data.sceneName}
          </div>
        )}
      </div>

      {/* Before sticky note (yellow) */}
      <div style={{
        margin: '40px 80px 0', position: 'relative',
      }}>
        {/* Tape decoration */}
        <div style={{
          position: 'absolute', top: -14, left: '50%', transform: 'translateX(-50%)',
          width: 120, height: 28, background: c.marker, opacity: 0.7,
          borderRadius: 2,
        }} />
        <div style={{
          background: c.yellowLight, padding: '48px 40px 40px',
          borderRadius: 4, transform: 'rotate(-0.5deg)',
          boxShadow: '2px 4px 12px rgba(0,0,0,0.06)',
        }}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20,
          }}>
            <div style={{
              fontSize: 22, fontWeight: 800, color: '#fff',
              background: c.yellow, padding: '8px 22px',
              borderRadius: 20,
            }}>
              {data.beforeLabel}
            </div>
          </div>
          <div style={{
            fontSize: data.fontSizes?.bodyFontSize || 30, color: c.ink, lineHeight: 1.9,
          }}>
            {beforeText}
          </div>
        </div>
      </div>

      {/* Arrow between notes */}
      <div style={{
        textAlign: 'center', fontSize: 48, margin: '20px 0',
        color: c.primary,
      }}>
        ↓
      </div>

      {/* After sticky note (green) */}
      <div style={{
        margin: '0 80px', position: 'relative',
      }}>
        {/* Tape decoration */}
        <div style={{
          position: 'absolute', top: -14, left: '50%', transform: 'translateX(-50%)',
          width: 120, height: 28, background: c.greenLight, opacity: 0.9,
          borderRadius: 2, border: `1px solid ${c.green}`,
        }} />
        <div style={{
          background: c.greenLight, padding: '48px 40px 40px',
          borderRadius: 4, transform: 'rotate(0.5deg)',
          boxShadow: '2px 4px 12px rgba(0,0,0,0.06)',
        }}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20,
          }}>
            <div style={{
              fontSize: 22, fontWeight: 800, color: '#fff',
              background: c.green, padding: '8px 22px',
              borderRadius: 20,
            }}>
              {data.afterLabel}
            </div>
          </div>
          <div style={{
            fontSize: data.fontSizes?.bodyFontSize || 30, color: c.ink, lineHeight: 1.9,
          }}>
            {afterText}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div style={{
        position: 'absolute', bottom: 50, left: 80, right: 80,
        fontSize: 22, color: c.muted, textAlign: 'center',
      }}>
        {brand.footer}
      </div>
    </div>
  );
}
