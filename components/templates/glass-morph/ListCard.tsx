'use client';

import { ListCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['glass-morph'];

export default function ListCard({ data }: { data: ListCardData }) {
  const brand = useBrand();
  const items = clampItems(data.items || [], 10);
  const { titleSize, descSize, gap } = calcItemScale(items.length, 5, undefined, undefined, undefined, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: `linear-gradient(160deg, ${c.bg} 0%, ${c.bgEnd} 100%)`,
      fontFamily: '"Noto Sans SC", -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif',
      display: 'flex', flexDirection: 'column' as const,
    }}>
      {/* Glow orbs */}
      <div style={{
        position: 'absolute', top: -80, left: -80, width: 300, height: 300,
        borderRadius: '50%', background: 'rgba(167,139,250,0.12)', filter: 'blur(60px)',
      }} />
      <div style={{
        position: 'absolute', bottom: 100, right: -60, width: 250, height: 250,
        borderRadius: '50%', background: 'rgba(56,189,248,0.1)', filter: 'blur(60px)',
      }} />

      {/* Top bar */}
      <div style={{
        background: c.paper, border: `1px solid ${c.paperBorder}`,
        backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)',
        height: 120, margin: '30px 30px 0',
        borderRadius: 20,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <h2 style={{
          color: '#fff', fontSize: data.fontSizes?.titleFontSize || 40, fontWeight: 700, margin: 0,
          textShadow: '0 0 20px rgba(167,139,250,0.4)',
        }}>
          {data.title}
        </h2>
      </div>

      {/* Items */}
      <div style={{
        paddingTop: data.fontSizes?.paddingTop ?? 30,
        paddingBottom: data.fontSizes?.paddingBottom ?? 0,
        paddingLeft: 50, paddingRight: 50,
        flex: 1, display: 'flex', flexDirection: 'column' as const,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
      }}>
        {items.map((item, i) => (
          <div key={i} style={{
            background: c.paper, border: `1px solid ${c.paperBorder}`,
            backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)',
            borderRadius: 20, padding: '28px 35px', marginBottom: gap,
            boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
          }}>
            <span style={{
              display: 'inline-block', width: 46, height: 46,
              background: `linear-gradient(135deg, ${c.primary}, ${c.accent})`,
              color: '#fff', borderRadius: '50%',
              textAlign: 'center', lineHeight: '46px',
              fontSize: 22, fontWeight: 700, marginRight: 16, verticalAlign: 'middle',
            }}>
              {i + 1}
            </span>
            <span style={{
              fontSize: titleSize, fontWeight: 700, color: '#fff',
              display: 'inline', verticalAlign: 'middle',
              textShadow: '0 0 10px rgba(255,255,255,0.1)',
            }}>
              {item.title}
            </span>
            {item.desc && (
              <p style={{
                fontSize: descSize, color: c.muted, marginTop: 14, lineHeight: 1.6,
              }}>
                {item.desc}
              </p>
            )}
          </div>
        ))}
      </div>

      {/* Footer */}
      <div style={{
        position: 'absolute', bottom: 0, width: '100%', height: 80,
        background: 'rgba(0,0,0,0.3)',
        backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ color: '#fff', fontSize: 26 }}>{brand.footer}</span>
      </div>
    </div>
  );
}
