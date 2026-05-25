'use client';


import { ComparisonCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { clampText, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['course-table'];

export default function ComparisonCard({ data }: { data: ComparisonCardData }) {
  const brand = useBrand();
  const beforeText = clampText(data.beforeText || '', 150);
  const afterText = clampText(data.afterText || '', 150);
  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      display: 'flex', flexDirection: 'column' as const,
      background: c.bg,
      fontFamily: '"Noto Sans SC", -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif',
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 0,
      paddingLeft: 0,
      paddingRight: 0,
      justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
    }}>
      {/* Header */}
      <div style={{
        background: c.headerBg, height: 120,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <h2 style={{ color: c.headerText, fontSize: data.fontSizes?.titleFontSize || 40, fontWeight: 700, margin: 0 }}>
          📊 {data.title}
        </h2>
      </div>

      {/* Accent line */}
      <div style={{ height: 4, background: c.accent }} />

      {/* Scene badge */}
      {data.sceneName && (
        <div style={{ textAlign: 'center', marginTop: 35 }}>
          <span style={{
            display: 'inline-block', background: c.primaryLight,
            color: c.primary, fontSize: 26, fontWeight: 700,
            padding: '10px 32px', borderRadius: 8,
            border: `1px solid ${c.primary}`,
          }}>
            📂 {data.sceneName}
          </span>
        </div>
      )}

      {/* Two-column timetable comparison */}
      <div style={{
        flex: 1,
        display: 'flex', gap: 0, margin: '35px 60px 0',
        border: `2px solid ${c.line}`, borderRadius: 16, overflow: 'hidden',
      }}>
        {/* Before column */}
        <div style={{ flex: 1, borderRight: `2px solid ${c.line}` }}>
          {/* Column header */}
          <div style={{
            background: c.muted, padding: '20px 0',
            textAlign: 'center',
          }}>
            <span style={{
              fontSize: 28, fontWeight: 700, color: '#fff',
            }}>
              {data.beforeLabel || 'BEFORE'}
            </span>
          </div>
          {/* Column content */}
          <div style={{
            padding: '30px 28px',
            background: c.rowOdd,
            minHeight: 400,
          }}>
            <p style={{
              fontSize: data.fontSizes?.bodyFontSize || 26, color: c.ink, lineHeight: 1.8,
              whiteSpace: 'pre-line', margin: 0,
            }}>
              {beforeText}
            </p>
          </div>
        </div>

        {/* After column */}
        <div style={{ flex: 1 }}>
          {/* Column header */}
          <div style={{
            background: c.primary, padding: '20px 0',
            textAlign: 'center',
          }}>
            <span style={{
              fontSize: 28, fontWeight: 700, color: '#fff',
            }}>
              {data.afterLabel || 'AFTER'}
            </span>
          </div>
          {/* Column content */}
          <div style={{
            padding: '30px 28px',
            background: c.rowEven,
            minHeight: 400,
          }}>
            <p style={{
              fontSize: data.fontSizes?.bodyFontSize || 26, color: c.ink, lineHeight: 1.8,
              whiteSpace: 'pre-line', margin: 0,
            }}>
              {afterText}
            </p>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div style={{
        position: 'absolute', bottom: 0, width: '100%', height: 80,
        background: c.headerBg,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ color: c.headerText, fontSize: 26 }}>{brand.footer}</span>
      </div>
    </div>
  );
}
