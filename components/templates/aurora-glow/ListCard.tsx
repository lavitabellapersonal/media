'use client';

import { ListCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['aurora-glow'];
const glowColors = [c.glow1, c.glow2, c.glow3, c.glow4];

export default function ListCard({ data }: { data: ListCardData }) {
  const brand = useBrand();
  const items = clampItems(data.items || [], 10);
  const { titleSize, descSize, gap } = calcItemScale(items.length, 5, undefined, undefined, undefined, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg,
      fontFamily: '"Noto Sans SC", -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif',
      display: 'flex', flexDirection: 'column' as const,
    }}>
      {/* Aurora blobs */}
      <div style={{
        position: 'absolute', top: -100, left: -80, width: 500, height: 500,
        borderRadius: '50%', background: `radial-gradient(circle, ${c.glow1}28 0%, transparent 70%)`,
        filter: 'blur(50px)',
      }} />
      <div style={{
        position: 'absolute', top: 400, right: -120, width: 450, height: 450,
        borderRadius: '50%', background: `radial-gradient(circle, ${c.glow3}22 0%, transparent 70%)`,
        filter: 'blur(60px)',
      }} />
      <div style={{
        position: 'absolute', bottom: -50, left: 200, width: 400, height: 400,
        borderRadius: '50%', background: `radial-gradient(circle, ${c.glow4}22 0%, transparent 70%)`,
        filter: 'blur(50px)',
      }} />

      {/* Top bar */}
      <div style={{
        background: c.paper, height: 120,
        margin: '30px 50px 0', borderRadius: 20,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <h2 style={{
          color: '#fff', fontSize: data.fontSizes?.titleFontSize || 40, fontWeight: 700, margin: 0,
          textShadow: `0 0 20px ${c.glow2}66`,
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
        {items.map((item, i) => {
          const glowColor = glowColors[i % glowColors.length];
          return (
            <div key={i} style={{
              background: c.paper, borderRadius: 18, padding: '24px 32px', marginBottom: gap,
              borderLeft: `4px solid ${glowColor}`,
              boxShadow: `0 0 20px ${glowColor}15`,
            }}>
              <span style={{
                fontSize: titleSize, fontWeight: 700, color: '#fff',
                textShadow: `0 0 10px ${glowColor}44`,
              }}>
                {item.title}
              </span>
              {item.desc && (
                <p style={{
                  fontSize: descSize, color: c.muted, marginTop: 12, lineHeight: 1.6,
                }}>
                  {item.desc}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <div style={{
        position: 'absolute', bottom: 0, width: '100%', height: 80,
        background: 'rgba(0,0,0,0.4)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ color: '#fff', fontSize: 26 }}>{brand.footer}</span>
      </div>
    </div>
  );
}
