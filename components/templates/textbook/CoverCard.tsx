'use client';

import { CoverCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcTitleFontSize } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['textbook'];

export default function CoverCard({ data }: { data: CoverCardData }) {
  const brand = useBrand();
  const mainSize = calcTitleFontSize(data.titleMain || '', 78, 880, data.fontSizes?.titleFontSize);
  const accentSize = calcTitleFontSize(data.titleAccent || '', 68, 880, data.fontSizes?.titleFontSize);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center',
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 180,
      paddingLeft: 100,
      paddingRight: 100,
    }}>
      {/* Chapter number */}
      {data.badge && (
        <div style={{
          fontSize: 80, fontWeight: 900, color: c.secondary,
          fontFamily: '"Noto Serif SC", Georgia, serif',
          marginBottom: 20, lineHeight: 1,
        }}>
          {data.badge}
        </div>
      )}

      {/* Main Title with blue underline */}
      <div style={{ textAlign: 'center', maxWidth: 880, wordBreak: 'break-all' as const }}>
        <div style={{
          fontSize: mainSize, fontWeight: 800, color: c.ink, lineHeight: 1.35,
          borderBottom: `4px solid ${c.primary}`,
          paddingBottom: 20, display: 'inline-block',
        }}>
          {data.titleMain}
        </div>
        {data.titleAccent && (
          <div style={{
            fontSize: accentSize, fontWeight: 700, lineHeight: 1.35, marginTop: 24,
            color: c.primary,
          }}>
            {data.titleAccent}
          </div>
        )}
      </div>

      {/* Subtitle in highlight box */}
      {data.subtitle && (
        <div style={{
          fontSize: data.fontSizes?.bodyFontSize || 36, fontWeight: 500, color: c.ink,
          marginTop: 50, textAlign: 'center', lineHeight: 1.6,
          background: c.highlight, padding: '16px 36px', borderRadius: 6,
        }}>
          {data.subtitle}
        </div>
      )}

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        height: 150,
        borderTop: `2px solid ${c.primary}`,
        background: c.paper,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexDirection: 'column', gap: 8,
      }}>
        <div style={{ fontSize: 38, fontWeight: 800, color: c.ink }}>
          {brand.name}
        </div>
        <div style={{ fontSize: 20, color: c.muted }}>
          {brand.slogan}
        </div>
      </div>

      {/* Page number */}
      <div style={{
        position: 'absolute', bottom: 20, right: 60,
        fontSize: 20, color: c.muted, fontFamily: 'Georgia, serif',
      }}>
        1
      </div>
    </div>
  );
}
