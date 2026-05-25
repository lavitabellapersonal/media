'use client';

import { ListCardData } from '@/lib/types';

import { calcItemScale, clampItems, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

export default function ListCard({ data }: { data: ListCardData }) {
  const brand = useBrand();
  const items = clampItems(data.items || [], 10);
  const { titleSize, descSize, gap } = calcItemScale(items.length, 5, undefined, undefined, undefined, { titleSize: data.fontSizes?.bodyFontSize, gapOverride: data.fontSizes?.itemGap });

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: '#0a0a1a',
      fontFamily: '"Noto Sans SC", -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif',
      display: 'flex', flexDirection: 'column' as const,
    }}>
      {/* Top bar */}
      <div style={{
        background: 'rgba(0,240,255,0.08)', height: 120,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        borderBottom: '2px solid rgba(0,240,255,0.4)',
        boxShadow: '0 4px 30px rgba(0,240,255,0.15)',
      }}>
        <h2 style={{
          color: '#00f0ff', fontSize: data.fontSizes?.titleFontSize || 40, fontWeight: 700, margin: 0,
          textShadow: '0 0 15px rgba(0,240,255,0.5)',
        }}>
          {data.title}
        </h2>
      </div>

      {/* Items */}
      <div style={{
        paddingTop: data.fontSizes?.paddingTop ?? 50,
        paddingBottom: data.fontSizes?.paddingBottom ?? 0,
        paddingLeft: 70, paddingRight: 70,
        flex: 1, display: 'flex', flexDirection: 'column' as const,
        justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
      }}>
        {items.map((item, i) => (
          <div key={i} style={{
            background: 'rgba(255,255,255,0.04)', borderRadius: 20, padding: '30px 40px',
            marginBottom: gap,
            border: '1px solid rgba(0,240,255,0.15)',
            boxShadow: '0 0 15px rgba(0,240,255,0.05)',
            display: 'flex', alignItems: 'flex-start', gap: 20,
          }}>
            <span style={{
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              width: 50, height: 50, flexShrink: 0,
              border: '2px solid #00f0ff',
              color: '#00f0ff', borderRadius: '50%',
              fontSize: 24, fontWeight: 700,
              boxShadow: '0 0 12px rgba(0,240,255,0.4)',
              textShadow: '0 0 8px rgba(0,240,255,0.5)',
            }}>
              {i + 1}
            </span>
            <div style={{ flex: 1 }}>
              <span style={{
                fontSize: titleSize, fontWeight: 700, color: '#fff',
                textShadow: '0 0 8px rgba(255,255,255,0.2)',
              }}>
                {item.title}
              </span>
              {item.desc && (
                <p style={{
                  fontSize: descSize, color: 'rgba(255,255,255,0.6)', marginTop: 12, lineHeight: 1.6,
                }}>
                  {item.desc}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Neon separator line */}
      <div style={{
        height: 2, margin: '0 70px',
        background: 'linear-gradient(90deg, transparent, #00f0ff, #ff00ff, transparent)',
        boxShadow: '0 0 10px rgba(0,240,255,0.4)',
      }} />

      {/* Footer */}
      <div style={{
        position: 'absolute', bottom: 0, width: '100%', height: 80,
        background: 'rgba(0,0,0,0.6)',
        borderTop: '1px solid rgba(0,240,255,0.2)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ color: '#00f0ff', fontSize: 26, textShadow: '0 0 8px rgba(0,240,255,0.3)' }}>{brand.footer}</span>
      </div>
    </div>
  );
}
