'use client';


import { CoverCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcTitleFontSize } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['magazine-memo'];

export default function CoverCard({ data }: { data: CoverCardData }) {
  const brand = useBrand();
  const mainSize = calcTitleFontSize(data.titleMain || '', 82, 920, data.fontSizes?.titleFontSize);
  const accentSize = calcTitleFontSize(data.titleAccent || '', 96, 920, data.fontSizes?.titleFontSize);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg,
      fontFamily: c.serif,
    }}>
      {/* Thin black border frame */}
      <div style={{
        position: 'absolute', top: 40, left: 40, right: 40, bottom: 40,
        border: `2px solid ${c.ink}`,
        display: 'flex', flexDirection: 'column', alignItems: 'flex-start',
        justifyContent: 'center',
        paddingTop: data.fontSizes?.paddingTop ?? 0,
        paddingBottom: data.fontSizes?.paddingBottom ?? 260,
        paddingLeft: 60,
        paddingRight: 60,
      }}>
        {/* Badge */}
        {data.badge && (
          <div style={{
            fontSize: 24, fontWeight: 400, color: c.muted,
            letterSpacing: 6, textTransform: 'uppercase',
            fontFamily: '"Noto Sans SC", sans-serif',
            marginBottom: 40,
          }}>
            {data.badge}
          </div>
        )}

        {/* Red accent line */}
        <div style={{
          width: 80, height: 4, background: c.accent,
          marginBottom: 30,
        }} />

        {/* Main title */}
        <div style={{
          maxWidth: 920, wordBreak: 'break-all' as const,
        }}>
          <div style={{
            fontSize: mainSize, fontWeight: 900, color: c.ink,
            lineHeight: 1.3, letterSpacing: 4,
          }}>
            {data.titleMain}
          </div>

          {/* Accent title */}
          {data.titleAccent && (
            <div style={{
              fontSize: accentSize, fontWeight: 900, color: c.accent,
              lineHeight: 1.3, marginTop: 16, letterSpacing: 2,
            }}>
              {data.titleAccent}
            </div>
          )}
        </div>

        {/* Subtitle */}
        {data.subtitle && (
          <div style={{
            fontSize: data.fontSizes?.bodyFontSize || 34, fontWeight: 400, color: c.muted,
            lineHeight: 1.6, letterSpacing: 2, marginTop: 40,
          }}>
            {data.subtitle}
          </div>
        )}

        {/* Bottom horizontal rule */}
        <div style={{
          position: 'absolute', bottom: 200, left: 60, right: 60,
          height: 1, background: c.line,
        }} />

        {/* Brand footer */}
        <div style={{
          position: 'absolute', bottom: 60, left: 60, right: 60,
          display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end',
        }}>
          <div>
            <div style={{
              fontSize: 36, fontWeight: 700, color: c.ink, letterSpacing: 2,
            }}>
              {brand.name}
            </div>
            <div style={{
              fontSize: 22, color: c.muted, marginTop: 8, letterSpacing: 1,
              fontFamily: '"Noto Sans SC", sans-serif',
            }}>
              {brand.slogan}
            </div>
          </div>
          <div style={{
            fontSize: 20, color: c.muted, letterSpacing: 1,
            fontFamily: '"Noto Sans SC", sans-serif',
          }}>
            {brand.handle}
          </div>
        </div>
      </div>
    </div>
  );
}
