'use client';


import { CoverCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcTitleFontSize } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['course-table'];

export default function CoverCard({ data }: { data: CoverCardData }) {
  const brand = useBrand();
  const mainSize = calcTitleFontSize(data.titleMain || '', 76, 920, data.fontSizes?.titleFontSize);
  const accentSize = calcTitleFontSize(data.titleAccent || '', 88, 920, data.fontSizes?.titleFontSize);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg,
      fontFamily: '"Noto Sans SC", -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif',
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center',
      paddingTop: data.fontSizes?.paddingTop ?? 160,
      paddingBottom: data.fontSizes?.paddingBottom ?? 180,
      paddingLeft: 80,
      paddingRight: 80,
    }}>
      {/* Header bar - timetable style */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0,
        background: c.headerBg, height: 160,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <div style={{
          fontSize: 52, fontWeight: 900, color: c.headerText, letterSpacing: 6,
        }}>
          📋 课 程 表
        </div>
        {/* Decorative grid lines */}
        <div style={{
          position: 'absolute', bottom: 0, left: 0, width: '100%', height: 4,
          background: c.accent,
        }} />
      </div>

      {/* Badge */}
      {data.badge && (
        <div style={{
          textAlign: 'center',
        }}>
          <span style={{
            display: 'inline-block',
            background: c.primaryLight, color: c.primary,
            fontSize: 28, fontWeight: 700,
            padding: '12px 40px', borderRadius: 30,
            border: `2px solid ${c.primary}`,
          }}>
            {data.badge}
          </span>
        </div>
      )}

      {/* Title */}
      <div style={{
        textAlign: 'center', marginTop: 50, padding: '0',
        maxWidth: 920, wordBreak: 'break-all' as const,
      }}>
        <div style={{
          fontSize: mainSize, fontWeight: 900, color: c.ink, lineHeight: 1.3,
        }}>
          {data.titleMain}
        </div>
        {data.titleAccent && (
          <div style={{
            fontSize: accentSize, fontWeight: 900, color: c.primary, lineHeight: 1.3,
            marginTop: 16,
          }}>
            {data.titleAccent}
          </div>
        )}
      </div>

      {/* Subtitle */}
      {data.subtitle && (
        <div style={{
          textAlign: 'center', marginTop: 40,
          fontSize: data.fontSizes?.bodyFontSize || 36, fontWeight: 500, color: c.muted,
        }}>
          {data.subtitle}
        </div>
      )}

      {/* Timetable grid decoration */}
      <div style={{
        position: 'absolute', bottom: 220, left: 80, right: 80,
        display: 'flex', gap: 0,
      }}>
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((day, i) => (
          <div key={i} style={{
            flex: 1, height: 80,
            background: i % 2 === 0 ? c.rowEven : c.rowOdd,
            border: `1px solid ${c.line}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 24, fontWeight: 600, color: c.muted,
          }}>
            {day}
          </div>
        ))}
      </div>

      {/* Footer */}
      <div style={{
        position: 'absolute', bottom: 0, width: '100%', height: 160,
        background: c.headerBg,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexDirection: 'column', gap: 8,
      }}>
        <div style={{ fontSize: 44, fontWeight: 900, color: c.headerText }}>{brand.name}</div>
        <div style={{ fontSize: 24, color: c.accent }}>{brand.slogan}</div>
      </div>
    </div>
  );
}
