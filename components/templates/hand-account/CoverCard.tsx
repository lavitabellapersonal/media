'use client';


import { CoverCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcTitleFontSize } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['hand-account'];

export default function CoverCard({ data }: { data: CoverCardData }) {
  const brand = useBrand();
  const mainSize = calcTitleFontSize(data.titleMain || '', 48, 920, data.fontSizes?.titleFontSize);
  const accentSize = calcTitleFontSize(data.titleAccent || '', 108, 920, data.fontSizes?.titleFontSize);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg, border: `6px solid ${c.orange}`, borderRadius: 28,
      fontFamily: '-apple-system, "PingFang SC", "Microsoft YaHei", sans-serif',
      display: 'flex', flexDirection: 'column', alignItems: 'flex-start',
      justifyContent: 'center',
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 110,
      paddingLeft: 90,
      paddingRight: 90,
    }}>
      {/* Series tag */}
      {data.badge && (
        <div style={{
          position: 'absolute', top: 50, right: 60,
          fontSize: 26, fontWeight: 700, color: c.orange, letterSpacing: 2,
        }}>
          {data.badge}
        </div>
      )}

      {/* Title bar */}
      <div style={{
        display: 'inline-block', background: c.orange, color: c.ink,
        padding: '22px 46px 22px 40px', fontSize: mainSize, fontWeight: 800,
        letterSpacing: 2, borderRadius: '14px 14px 14px 0',
        marginBottom: 70,
      }}>
        {data.titleMain}
      </div>

      {/* Big title */}
      <div style={{
        fontSize: accentSize, fontWeight: 900, lineHeight: 1.25, color: c.ink, letterSpacing: 2,
        maxWidth: 920, wordBreak: 'break-all' as const,
      }}>
        {data.titleAccent && (
          <>
            {data.titleAccent.split('\n').map((line, i) => (
              <div key={i}>
                {line.startsWith('[hl]') ? (
                  <span style={{
                    display: 'inline-block', background: c.orange, color: '#fff',
                    padding: '6px 22px', borderRadius: 4, fontSize: accentSize,
                  }}>
                    {line.replace('[hl]', '')}
                  </span>
                ) : line}
              </div>
            ))}
          </>
        )}
      </div>

      {/* Subtitle */}
      {data.subtitle && (
        <div style={{
          fontSize: data.fontSizes?.bodyFontSize || 44, color: c.ink2, marginTop: 56, fontWeight: 600,
        }}>
          {data.subtitle}
        </div>
      )}

      {/* Brand */}
      <div style={{
        position: 'absolute', right: 90, bottom: 55,
        fontSize: 26, color: '#999', letterSpacing: 1, fontWeight: 600,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
