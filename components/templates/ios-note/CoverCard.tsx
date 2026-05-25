'use client';


import { CoverCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcTitleFontSize } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['ios-note'];

export default function CoverCard({ data }: { data: CoverCardData }) {
  const brand = useBrand();
  const mainSize = calcTitleFontSize(data.titleMain || '', 80, 920, data.fontSizes?.titleFontSize);
  const accentSize = calcTitleFontSize(data.titleAccent || '', 80, 920, data.fontSizes?.titleFontSize);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      display: 'flex', flexDirection: 'column',
    }}>
      {/* Nav Bar */}
      <div style={{
        height: 96, background: c.navBar,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        gap: 12,
      }}>
        <span style={{ fontSize: 30, color: '#fff' }}>9:41</span>
        <span style={{ flex: 1 }} />
        <span style={{
          fontSize: 36, fontWeight: 700, color: '#fff',
          letterSpacing: 2,
        }}>
          备忘录
        </span>
        <span style={{ flex: 1 }} />
        <span style={{ fontSize: 28, color: '#fff', marginRight: 30 }}>...</span>
      </div>

      {/* Content area */}
      <div style={{
        flex: 1, display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        paddingTop: data.fontSizes?.paddingTop ?? 0,
        paddingBottom: data.fontSizes?.paddingBottom ?? 0,
        paddingLeft: 90,
        paddingRight: 90,
      }}>
        {/* Badge */}
        {data.badge && (
          <div style={{
            background: c.tag, color: c.tagText,
            fontSize: 28, fontWeight: 700,
            padding: '10px 32px', borderRadius: 20,
            marginBottom: 50, letterSpacing: 1,
          }}>
            {data.badge}
          </div>
        )}

        {/* Main Title */}
        <div style={{
          fontSize: mainSize, fontWeight: 900, color: c.ink,
          lineHeight: 1.3, textAlign: 'center',
          maxWidth: 920, wordBreak: 'break-all' as const,
        }}>
          {data.titleMain}
        </div>

        {/* Accent Title */}
        {data.titleAccent && (
          <div style={{
            fontSize: accentSize, fontWeight: 900, color: c.ink,
            lineHeight: 1.3, textAlign: 'center', marginTop: 10,
          }}>
            {data.titleAccent}
          </div>
        )}

        {/* Subtitle */}
        {data.subtitle && (
          <div style={{
            fontSize: data.fontSizes?.bodyFontSize || 36, color: c.muted, marginTop: 40,
            textAlign: 'center', lineHeight: 1.5, fontWeight: 500,
          }}>
            {data.subtitle}
          </div>
        )}
      </div>

      {/* Divider line */}
      <div style={{
        position: 'absolute', bottom: 100, left: 80, right: 80,
        height: 1, background: c.line,
      }} />

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 30, left: 80, right: 80,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <span style={{ fontSize: 24, color: c.muted, fontWeight: 600 }}>
          {brand.handle}
        </span>
        <span style={{
          fontSize: 28, fontWeight: 700, color: c.accent,
        }}>
          1/6
        </span>
      </div>
    </div>
  );
}
