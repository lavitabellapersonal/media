'use client';

import { CoverCardData } from '@/lib/types';

import { calcTitleFontSize, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

export default function CoverCard({ data }: { data: CoverCardData }) {
  const brand = useBrand();
  const mainSize = calcTitleFontSize(data.titleMain || '', 72, 920, data.fontSizes?.titleFontSize);
  const accentSize = calcTitleFontSize(data.titleAccent || '', 96, 920, data.fontSizes?.titleFontSize);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: '#0a0a1a',
      fontFamily: '"Noto Sans SC", -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif',
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center',
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 200,
      paddingLeft: 80,
      paddingRight: 80,
    }}>
      {/* Subtle grid pattern overlay */}
      <div style={{
        position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
        backgroundImage: 'linear-gradient(rgba(0,240,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(0,240,255,0.03) 1px, transparent 1px)',
        backgroundSize: '60px 60px',
        pointerEvents: 'none',
      }} />

      {/* Badge */}
      {data.badge && (
        <div style={{
          background: 'rgba(0,240,255,0.08)',
          color: '#00f0ff', fontSize: 28, fontWeight: 700,
          padding: '12px 40px', borderRadius: 30, letterSpacing: 2,
          marginBottom: 50,
          border: '2px solid #00f0ff',
          boxShadow: '0 0 15px rgba(0,240,255,0.4), inset 0 0 15px rgba(0,240,255,0.1)',
          textShadow: '0 0 10px rgba(0,240,255,0.6)',
        }}>
          {data.badge}
        </div>
      )}

      {/* Title */}
      <div style={{
        textAlign: 'center',
        maxWidth: 920, wordBreak: 'break-all' as const,
      }}>
        <div style={{
          fontSize: mainSize, fontWeight: 900, color: '#fff', lineHeight: 1.3,
          textShadow: '0 0 20px rgba(0,240,255,0.5), 0 0 40px rgba(0,240,255,0.2)',
        }}>
          {data.titleMain}
        </div>
        {data.titleAccent && (
          <div style={{
            fontSize: accentSize, fontWeight: 900, lineHeight: 1.4,
            color: '#ff00ff',
            textShadow: '0 0 20px rgba(255,0,255,0.6), 0 0 40px rgba(255,0,255,0.3)',
          }}>
            {data.titleAccent}
          </div>
        )}
      </div>

      {/* Subtitle */}
      {data.subtitle && (
        <div style={{
          textAlign: 'center',
          fontSize: data.fontSizes?.bodyFontSize || 42, fontWeight: 700,
          color: '#00f0ff',
          marginTop: 40,
          textShadow: '0 0 15px rgba(0,240,255,0.4)',
        }}>
          {data.subtitle}
        </div>
      )}

      {/* Footer */}
      <div style={{
        position: 'absolute', bottom: 0, width: '100%', height: 200,
        background: 'rgba(0,0,0,0.6)',
        borderTop: '1px solid rgba(0,240,255,0.3)',
        boxShadow: '0 -5px 30px rgba(0,240,255,0.15)',
        display: 'flex', alignItems: 'center', padding: '0 80px', gap: 30,
      }}>
        <div>
          <div style={{ fontSize: 48, fontWeight: 900, color: '#fff', textShadow: '0 0 10px rgba(0,240,255,0.4)' }}>{brand.name}</div>
          <div style={{ fontSize: 24, color: '#00f0ff', marginTop: 8, textShadow: '0 0 8px rgba(0,240,255,0.3)' }}>{brand.slogan}</div>
        </div>
      </div>
    </div>
  );
}
