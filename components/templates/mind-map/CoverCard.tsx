'use client';

import { CoverCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcTitleFontSize } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['mind-map'];
const branches = [c.branch1, c.branch2, c.branch3, c.branch4, c.branch5, c.branch6];

export default function CoverCard({ data }: { data: CoverCardData }) {
  const brand = useBrand();
  const mainSize = calcTitleFontSize(data.titleMain || '', 64, 500, data.fontSizes?.titleFontSize);
  const accentSize = calcTitleFontSize(data.titleAccent || '', 56, 500, data.fontSizes?.titleFontSize);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center',
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 160,
    }}>
      {/* Radiating lines from center */}
      {branches.map((color, i) => {
        const angle = -30 + i * 60;
        const rad = (angle * Math.PI) / 180;
        const len = 260;
        const cx = 540, cy = 580;
        const ex = cx + Math.cos(rad) * len;
        const ey = cy + Math.sin(rad) * len;
        return (
          <div key={i} style={{
            position: 'absolute',
            left: Math.min(cx, ex), top: Math.min(cy, ey),
            width: Math.abs(ex - cx) || 4,
            height: Math.abs(ey - cy) || 4,
            borderTop: ex > cx ? `4px solid ${color}` : 'none',
            borderLeft: ex <= cx ? `4px solid ${color}` : 'none',
            opacity: 0.3,
            transformOrigin: 'top left',
          }} />
        );
      })}

      {/* Decorative branch end nodes */}
      {branches.map((color, i) => {
        const angle = -30 + i * 60;
        const rad = (angle * Math.PI) / 180;
        const len = 280;
        const x = 540 + Math.cos(rad) * len - 16;
        const y = 580 + Math.sin(rad) * len - 16;
        return (
          <div key={`node-${i}`} style={{
            position: 'absolute', left: x, top: y,
            width: 32, height: 32, borderRadius: '50%',
            background: color, opacity: 0.25,
          }} />
        );
      })}

      {/* Central topic circle */}
      <div style={{
        width: 340, height: 340, borderRadius: '50%',
        background: c.center, display: 'flex',
        flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        padding: 30, boxShadow: '0 8px 40px rgba(43,108,176,0.25)',
        zIndex: 1,
      }}>
        {data.badge && (
          <div style={{
            fontSize: 22, color: 'rgba(255,255,255,0.8)', fontWeight: 600,
            marginBottom: 8,
          }}>
            {data.badge}
          </div>
        )}
        <div style={{
          fontSize: mainSize, fontWeight: 800, color: '#fff', lineHeight: 1.2,
          textAlign: 'center', wordBreak: 'break-all' as const,
        }}>
          {data.titleMain}
        </div>
      </div>

      {/* Accent title below circle */}
      {data.titleAccent && (
        <div style={{
          fontSize: accentSize, fontWeight: 800, color: c.center,
          marginTop: 30, textAlign: 'center', lineHeight: 1.3,
          maxWidth: 800, wordBreak: 'break-all' as const, zIndex: 1,
        }}>
          {data.titleAccent}
        </div>
      )}

      {/* Subtitle */}
      {data.subtitle && (
        <div style={{
          fontSize: data.fontSizes?.bodyFontSize || 32, fontWeight: 500,
          color: c.muted, marginTop: 24, textAlign: 'center',
          lineHeight: 1.5, maxWidth: 700, zIndex: 1,
        }}>
          {data.subtitle}
        </div>
      )}

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        height: 140, borderTop: `2px solid ${c.line}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexDirection: 'column', gap: 6, background: c.paper,
      }}>
        <div style={{ fontSize: 36, fontWeight: 800, color: c.center }}>
          {brand.name}
        </div>
        <div style={{ fontSize: 20, color: c.muted }}>
          {brand.slogan}
        </div>
      </div>
    </div>
  );
}
