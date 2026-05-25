'use client';
import { ComparisonCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { clampText, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['checklist-planner'];

export default function ComparisonCard({ data }: { data: ComparisonCardData }) {
  const brand = useBrand();
  const beforeText = clampText(data.beforeText || '', 150);
  const afterText = clampText(data.afterText || '', 150);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      display: 'flex', flexDirection: 'column' as const,
      background: c.bg,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 0,
      paddingLeft: 0,
      paddingRight: 0,
      justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
    }}>
      {/* Title */}
      <div style={{
        padding: '60px 80px 0', position: 'relative',
      }}>
        <div style={{ display: 'inline-block', position: 'relative' }}>
          <div style={{
            position: 'absolute', bottom: 2, left: -6, right: -6,
            height: 8, background: c.primaryLight, borderRadius: 4,
          }} />
          <span style={{
            fontSize: data.fontSizes?.titleFontSize || 48, fontWeight: 900, color: c.ink,
            position: 'relative', letterSpacing: 2,
          }}>
            {data.title}
          </span>
        </div>
        {data.sceneName && (
          <div style={{
            fontSize: 28, color: c.muted, marginTop: 12,
          }}>
            {data.sceneName}
          </div>
        )}
      </div>

      {/* Before card with red checkbox (✗) */}
      <div style={{
        margin: '40px 80px 0', position: 'relative',
      }}>
        <div style={{
          background: c.paper, padding: '40px 40px',
          borderRadius: 16, border: `2px solid ${c.redLight}`,
          boxShadow: '0 4px 16px rgba(0,0,0,0.04)',
        }}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20,
          }}>
            {/* Red checkbox with ✗ */}
            <div style={{
              width: 40, height: 40, borderRadius: 10,
              background: c.red, display: 'flex',
              alignItems: 'center', justifyContent: 'center', flexShrink: 0,
            }}>
              <span style={{ fontSize: 24, color: '#fff', fontWeight: 900 }}>✗</span>
            </div>
            <div style={{
              fontSize: 26, fontWeight: 800, color: c.red,
              letterSpacing: 2,
            }}>
              {data.beforeLabel}
            </div>
          </div>
          <div style={{
            fontSize: data.fontSizes?.bodyFontSize || 30, color: c.ink, lineHeight: 1.9,
          }}>
            {beforeText}
          </div>
        </div>
      </div>

      {/* Arrow between cards */}
      <div style={{
        textAlign: 'center', fontSize: 48, margin: '24px 0',
        color: c.primary,
      }}>
        ↓
      </div>

      {/* After card with green checkbox (✓) */}
      <div style={{
        margin: '0 80px', position: 'relative',
      }}>
        <div style={{
          background: c.paper, padding: '40px 40px',
          borderRadius: 16, border: `2px solid ${c.greenLight}`,
          boxShadow: '0 4px 16px rgba(0,0,0,0.04)',
        }}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20,
          }}>
            {/* Green checkbox with ✓ */}
            <div style={{
              width: 40, height: 40, borderRadius: 10,
              background: c.green, display: 'flex',
              alignItems: 'center', justifyContent: 'center', flexShrink: 0,
            }}>
              <span style={{ fontSize: 24, color: '#fff', fontWeight: 900 }}>✓</span>
            </div>
            <div style={{
              fontSize: 26, fontWeight: 800, color: c.green,
              letterSpacing: 2,
            }}>
              {data.afterLabel}
            </div>
          </div>
          <div style={{
            fontSize: data.fontSizes?.bodyFontSize || 30, color: c.ink, lineHeight: 1.9,
          }}>
            {afterText}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div style={{
        position: 'absolute', bottom: 50, left: 80, right: 80,
        fontSize: 22, color: c.muted, textAlign: 'center',
      }}>
        {brand.footer}
      </div>
    </div>
  );
}
