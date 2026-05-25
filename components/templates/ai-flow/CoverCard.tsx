'use client';

import { CoverCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcTitleFontSize } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['ai-flow'];

export default function CoverCard({ data }: { data: CoverCardData }) {
  const brand = useBrand();
  const mainSize = calcTitleFontSize(data.titleMain || '', 72, 860, data.fontSizes?.titleFontSize);
  const accentSize = calcTitleFontSize(data.titleAccent || '', 72, 860, data.fontSizes?.titleFontSize);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center',
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 160,
      paddingLeft: 80,
      paddingRight: 80,
    }}>
      {/* Decorative flow line at top */}
      <div style={{
        position: 'absolute', top: 0, left: '50%', width: 3,
        height: 100, background: c.primary, opacity: 0.2,
      }} />

      {/* AI Badge */}
      <div style={{
        background: c.primary, color: '#fff',
        fontSize: 24, fontWeight: 700, padding: '10px 28px',
        borderRadius: 20, letterSpacing: 2, marginBottom: 20,
      }}>
        AI WORKFLOW
      </div>

      {/* Arrow connector */}
      <div style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        marginBottom: 20,
      }}>
        <div style={{ width: 3, height: 30, background: c.primary, opacity: 0.3 }} />
        {/* CSS triangle arrow */}
        <div style={{
          width: 0, height: 0,
          borderLeft: '10px solid transparent',
          borderRight: '10px solid transparent',
          borderTop: `14px solid ${c.primary}`,
          opacity: 0.3,
        }} />
      </div>

      {/* Badge */}
      {data.badge && (
        <div style={{
          background: c.primaryLight, color: c.primary,
          fontSize: 24, fontWeight: 700, padding: '8px 24px',
          borderRadius: 6, marginBottom: 24,
          border: `1px solid ${c.primary}40`,
        }}>
          {data.badge}
        </div>
      )}

      {/* Title in flow box */}
      <div style={{
        background: c.paper, borderRadius: 20,
        border: `2px solid ${c.line}`,
        padding: '40px 60px', textAlign: 'center',
        boxShadow: '0 4px 24px rgba(139,92,246,0.08)',
        maxWidth: 860, wordBreak: 'break-all' as const,
      }}>
        <div style={{
          fontSize: mainSize, fontWeight: 900, color: c.ink, lineHeight: 1.3,
        }}>
          {data.titleMain}
        </div>
        {data.titleAccent && (
          <div style={{
            fontSize: accentSize, fontWeight: 900, lineHeight: 1.3, marginTop: 12,
            color: c.primary,
          }}>
            {data.titleAccent}
          </div>
        )}
      </div>

      {/* Arrow connector */}
      <div style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        marginTop: 20,
      }}>
        <div style={{ width: 3, height: 24, background: c.secondary, opacity: 0.4 }} />
        <div style={{
          width: 0, height: 0,
          borderLeft: '8px solid transparent',
          borderRight: '8px solid transparent',
          borderTop: `12px solid ${c.secondary}`,
          opacity: 0.4,
        }} />
      </div>

      {/* Subtitle */}
      {data.subtitle && (
        <div style={{
          fontSize: data.fontSizes?.bodyFontSize || 34, fontWeight: 500,
          color: c.muted, marginTop: 16, textAlign: 'center',
          lineHeight: 1.5,
        }}>
          {data.subtitle}
        </div>
      )}

      {/* Model badges */}
      <div style={{
        display: 'flex', gap: 14, marginTop: 40,
      }}>
        {['GPT-4', 'Claude', 'Agent'].map((model, i) => (
          <div key={i} style={{
            background: i < 2 ? c.primaryLight : c.accentLight,
            color: i < 2 ? c.primary : c.accent,
            fontSize: 20, fontWeight: 700, padding: '8px 20px',
            borderRadius: 20, border: `1px solid ${i < 2 ? c.primary : c.accent}30`,
          }}>
            {model}
          </div>
        ))}
      </div>

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        height: 140, borderTop: `2px solid ${c.line}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexDirection: 'column', gap: 6, background: c.paper,
      }}>
        <div style={{ fontSize: 38, fontWeight: 900, color: c.primary }}>
          {brand.name}
        </div>
        <div style={{ fontSize: 20, color: c.muted }}>
          {brand.slogan}
        </div>
      </div>
    </div>
  );
}
