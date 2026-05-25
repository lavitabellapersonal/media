'use client';
import { CoverCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcTitleFontSize } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['checklist-planner'];

export default function CoverCard({ data }: { data: CoverCardData }) {
  const brand = useBrand();
  const mainSize = calcTitleFontSize(data.titleMain || '', 78, 920, data.fontSizes?.titleFontSize);
  const accentSize = calcTitleFontSize(data.titleAccent || '', 88, 920, data.fontSizes?.titleFontSize);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      display: 'flex', flexDirection: 'column', alignItems: 'flex-start',
      justifyContent: 'center',
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 180,
      paddingLeft: 80,
      paddingRight: 80,
    }}>
      {/* Dotted grid pattern background */}
      {Array.from({ length: 18 }).map((_, row) =>
        Array.from({ length: 14 }).map((_, col) => (
          <div key={`${row}-${col}`} style={{
            position: 'absolute',
            top: 60 + row * 80,
            left: 60 + col * 80,
            width: 4, height: 4, borderRadius: '50%',
            background: c.line, opacity: 0.4,
          }} />
        ))
      )}

      {/* Calendar decoration top-right */}
      <div style={{
        position: 'absolute', top: 60, right: 60,
        width: 160, height: 180, background: c.paper,
        borderRadius: 16, border: `2px solid ${c.line}`,
        boxShadow: '0 4px 16px rgba(0,0,0,0.06)',
        display: 'flex', flexDirection: 'column', overflow: 'hidden',
      }}>
        <div style={{
          background: c.primary, padding: '12px 0',
          textAlign: 'center', fontSize: 20, fontWeight: 800,
          color: '#fff', letterSpacing: 2,
        }}>
          PLAN
        </div>
        <div style={{
          flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 60, fontWeight: 900, color: c.ink,
        }}>
          ✓
        </div>
      </div>

      {/* Checkbox decorations scattered */}
      <div style={{
        position: 'absolute', top: 300, right: 100,
        fontSize: 44, opacity: 0.15,
      }}>
        ✅
      </div>
      <div style={{
        position: 'absolute', bottom: 350, left: 60,
        fontSize: 36, opacity: 0.12,
      }}>
        ✅
      </div>
      <div style={{
        position: 'absolute', top: 200, left: 300,
        fontSize: 28, opacity: 0.1,
      }}>
        ✅
      </div>

      {/* Badge */}
      {data.badge && (
        <div style={{
          background: c.primary, color: '#fff',
          fontSize: 28, fontWeight: 800, padding: '14px 36px',
          borderRadius: 40,
          boxShadow: '2px 4px 8px rgba(0,0,0,0.1)',
          marginBottom: 40, display: 'flex', alignItems: 'center', gap: 10,
        }}>
          📋 {data.badge}
        </div>
      )}

      {/* Main title */}
      <div style={{ maxWidth: 920, wordBreak: 'break-all' as const }}>
        <div style={{
          fontSize: mainSize, fontWeight: 900, color: c.ink,
          lineHeight: 1.35, letterSpacing: 2,
        }}>
          {data.titleMain}
        </div>

        {/* Accent title with blue highlight marker */}
        {data.titleAccent && (
          <div style={{
            display: 'inline-block', marginTop: 20, position: 'relative',
          }}>
            <div style={{
              position: 'absolute', bottom: 4, left: -8, right: -8,
              height: '40%', background: c.primaryLight, opacity: 0.7,
              borderRadius: 4,
            }} />
            <span style={{
              fontSize: accentSize, fontWeight: 900, color: c.primary,
              lineHeight: 1.35, position: 'relative',
            }}>
              {data.titleAccent}
            </span>
          </div>
        )}
      </div>

      {/* Subtitle */}
      {data.subtitle && (
        <div style={{
          fontSize: data.fontSizes?.bodyFontSize || 36, color: c.muted, lineHeight: 1.6,
          fontWeight: 500, marginTop: 40,
        }}>
          {data.subtitle}
        </div>
      )}

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        padding: '40px 80px', display: 'flex',
        justifyContent: 'space-between', alignItems: 'center',
        borderTop: `2px solid ${c.line}`,
      }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 16,
        }}>
          <div style={{
            width: 48, height: 48, borderRadius: 12,
            background: c.primary, display: 'flex',
            alignItems: 'center', justifyContent: 'center',
          }}>
            <span style={{ fontSize: 24, color: '#fff', fontWeight: 900 }}>✓</span>
          </div>
          <div>
            <div style={{
              fontSize: 34, fontWeight: 800, color: c.ink,
            }}>
              {brand.name}
            </div>
            <div style={{
              fontSize: 22, color: c.muted, marginTop: 2,
            }}>
              {brand.slogan}
            </div>
          </div>
        </div>
        <div style={{
          fontSize: 24, color: c.muted,
        }}>
          {brand.handle}
        </div>
      </div>
    </div>
  );
}
