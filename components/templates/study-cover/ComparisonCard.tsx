'use client';


import { ComparisonCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { clampText, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['study-cover'];

export default function ComparisonCard({ data }: { data: ComparisonCardData }) {
  const brand = useBrand();
  const beforeText = clampText(data.beforeText || '', 150);
  const afterText = clampText(data.afterText || '', 150);
  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      display: 'flex', flexDirection: 'column' as const,
      background: c.bg,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 160,
      paddingLeft: 0,
      paddingRight: 0,
      justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
    }}>
      {/* Orange header */}
      <div style={{
        background: c.orange, padding: '50px 80px',
      }}>
        <div style={{
          fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 800, color: c.white, lineHeight: 1.3,
        }}>
          {data.title}
        </div>
        {data.sceneName && (
          <div style={{
            fontSize: 28, color: 'rgba(255,255,255,0.85)', marginTop: 12,
          }}>
            {data.sceneName}
          </div>
        )}
      </div>

      {/* Comparison sections */}
      <div style={{
        padding: '40px 60px', display: 'flex', flexDirection: 'column', gap: 36,
      }}>
        {/* Before section - gray border */}
        <div style={{
          background: c.white, borderRadius: 20,
          border: `3px solid #BDBDBD`, padding: '36px 36px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
        }}>
          <div style={{
            display: 'inline-block',
            background: '#E0E0E0', color: c.muted,
            fontSize: 24, fontWeight: 700, padding: '8px 24px',
            borderRadius: 20, marginBottom: 20, letterSpacing: 1,
          }}>
            {data.beforeLabel || 'BEFORE'}
          </div>
          <div style={{
            fontSize: data.fontSizes?.bodyFontSize || 30, color: c.ink, lineHeight: 1.8, marginTop: 12,
          }}>
            {beforeText}
          </div>
        </div>

        {/* Arrow */}
        <div style={{
          textAlign: 'center', fontSize: 48, color: c.orange,
        }}>
          ▼
        </div>

        {/* After section - orange border */}
        <div style={{
          background: c.white, borderRadius: 20,
          border: `3px solid ${c.orange}`, padding: '36px 36px',
          boxShadow: '0 4px 16px rgba(255,143,0,0.12)',
        }}>
          <div style={{
            display: 'inline-block',
            background: c.orangeLight, color: c.accent,
            fontSize: 24, fontWeight: 700, padding: '8px 24px',
            borderRadius: 20, marginBottom: 20, letterSpacing: 1,
          }}>
            {data.afterLabel || 'AFTER'}
          </div>
          <div style={{
            fontSize: data.fontSizes?.bodyFontSize || 30, color: c.ink, lineHeight: 1.8, marginTop: 12,
          }}>
            {afterText}
          </div>
        </div>
      </div>

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 50, right: 80,
        fontSize: 24, color: c.muted, fontWeight: 600,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
