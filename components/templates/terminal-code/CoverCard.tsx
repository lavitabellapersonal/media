'use client';

import { CoverCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcTitleFontSize } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['terminal-code'];
const mono = '"Fira Code", "SF Mono", Menlo, "Courier New", monospace';

export default function CoverCard({ data }: { data: CoverCardData }) {
  const brand = useBrand();
  const mainSize = calcTitleFontSize(data.titleMain || '', 68, 920, data.fontSizes?.titleFontSize);
  const accentSize = calcTitleFontSize(data.titleAccent || '', 88, 920, data.fontSizes?.titleFontSize);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg,
      fontFamily: '"Noto Sans SC", -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif',
      display: 'flex', flexDirection: 'column',
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 200,
    }}>
      {/* Title bar */}
      <div style={{
        height: 50, background: c.titleBar,
        display: 'flex', alignItems: 'center', padding: '0 20px', gap: 10,
      }}>
        <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#FF5F57' }} />
        <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#FFBD2E' }} />
        <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#28CA41' }} />
        <span style={{ marginLeft: 20, fontFamily: mono, fontSize: 18, color: c.lineNumber }}>cover.tsx</span>
      </div>

      {/* Content area */}
      <div style={{
        flex: 1, display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        padding: '0 80px',
      }}>
        {/* Badge */}
        {data.badge && (
          <div style={{
            fontFamily: mono, background: c.paper,
            color: c.muted, fontSize: 26, fontWeight: 700,
            padding: '10px 30px', borderRadius: 8, letterSpacing: 1,
            marginBottom: 50, border: `1px solid ${c.line}`,
          }}>
            {'// '}{data.badge}
          </div>
        )}

        {/* Title */}
        <div style={{ textAlign: 'center', maxWidth: 920, wordBreak: 'break-all' as const }}>
          <div style={{
            fontFamily: mono, fontSize: mainSize, fontWeight: 900,
            color: c.accent, lineHeight: 1.3,
          }}>
            {data.titleMain}
          </div>
          {data.titleAccent && (
            <div style={{
              fontFamily: mono, fontSize: accentSize, fontWeight: 900, lineHeight: 1.4,
              color: c.primary,
            }}>
              {data.titleAccent}
            </div>
          )}
        </div>

        {/* Subtitle */}
        {data.subtitle && (
          <div style={{
            fontFamily: mono, textAlign: 'center',
            fontSize: data.fontSizes?.bodyFontSize || 38, fontWeight: 700,
            color: c.green, marginTop: 40,
          }}>
            <span style={{ color: c.purple }}>const</span>{' '}
            <span style={{ color: c.accent }}>subtitle</span>{' '}
            <span style={{ color: c.ink }}>=</span>{' '}
            <span style={{ color: c.secondary }}>&quot;{data.subtitle}&quot;</span>
          </div>
        )}
      </div>

      {/* Footer */}
      <div style={{
        position: 'absolute', bottom: 0, width: '100%', height: 200,
        background: c.paper, borderTop: `1px solid ${c.line}`,
        display: 'flex', alignItems: 'center', padding: '0 80px', gap: 30,
      }}>
        <div>
          <div style={{ fontFamily: mono, fontSize: 44, fontWeight: 900, color: c.accent }}>{brand.name}</div>
          <div style={{ fontFamily: mono, fontSize: 22, color: c.muted, marginTop: 8 }}>{brand.slogan}</div>
        </div>
      </div>
    </div>
  );
}
