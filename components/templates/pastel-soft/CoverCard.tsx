'use client';

import { CoverCardData } from '@/lib/types';

import { calcTitleFontSize } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

export default function CoverCard({ data }: { data: CoverCardData }) {
  const brand = useBrand();
  const mainSize = calcTitleFontSize(data.titleMain || '', 84, 920, data.fontSizes?.titleFontSize);
  const accentSize = calcTitleFontSize(data.titleAccent || '', 84, 920, data.fontSizes?.titleFontSize);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: 'linear-gradient(160deg, #FFF0F5 0%, #F8E8FF 50%, #F0E6FF 100%)',
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center',
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 180,
      paddingLeft: 80,
      paddingRight: 80,
    }}>
      {/* Decorative circles */}
      <div style={{
        position: 'absolute', top: -60, right: -60,
        width: 260, height: 260, borderRadius: '50%',
        background: 'rgba(255, 105, 180, 0.12)',
      }} />
      <div style={{
        position: 'absolute', top: 200, left: -40,
        width: 160, height: 160, borderRadius: '50%',
        background: 'rgba(179, 136, 255, 0.15)',
      }} />
      <div style={{
        position: 'absolute', bottom: 260, right: 60,
        width: 120, height: 120, borderRadius: '50%',
        background: 'rgba(165, 214, 167, 0.2)',
      }} />
      <div style={{
        position: 'absolute', bottom: 400, left: 100,
        width: 80, height: 80, borderRadius: '50%',
        background: 'rgba(255, 105, 180, 0.1)',
      }} />

      {/* Badge */}
      {data.badge && (
        <div style={{
          background: '#FF69B4', color: '#fff',
          fontSize: 28, fontWeight: 700, padding: '12px 42px',
          borderRadius: 50, letterSpacing: 2, marginBottom: 50,
          boxShadow: '0 4px 16px rgba(255, 105, 180, 0.3)',
        }}>
          {data.badge}
        </div>
      )}

      {/* Main Title */}
      <div style={{ textAlign: 'center', marginTop: 40, maxWidth: 920, wordBreak: 'break-all' as const }}>
        <div style={{
          fontSize: mainSize, fontWeight: 900, color: '#4A1942', lineHeight: 1.3,
        }}>
          {data.titleMain}
        </div>
        {data.titleAccent && (
          <div style={{
            fontSize: accentSize, fontWeight: 900, lineHeight: 1.3, marginTop: 10,
            display: 'inline-block',
            background: 'linear-gradient(135deg, #FF69B4, #B388FF)',
            color: '#fff',
            padding: '8px 28px', borderRadius: 20,
            boxShadow: '0 4px 16px rgba(255, 105, 180, 0.25)',
          }}>
            {data.titleAccent}
          </div>
        )}
      </div>

      {/* Subtitle */}
      {data.subtitle && (
        <div style={{
          fontSize: data.fontSizes?.bodyFontSize || 40, fontWeight: 600, color: '#7B5EA7',
          marginTop: 60, textAlign: 'center', lineHeight: 1.5,
        }}>
          {data.subtitle}
        </div>
      )}

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        height: 160,
        background: 'rgba(255, 255, 255, 0.7)',
        borderTop: '1px solid rgba(255, 105, 180, 0.15)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexDirection: 'column', gap: 8,
        backdropFilter: 'blur(10px)',
      }}>
        <div style={{ fontSize: 42, fontWeight: 900, color: '#4A1942' }}>
          {brand.name}
        </div>
        <div style={{ fontSize: 22, color: '#7B5EA7' }}>
          {brand.slogan}
        </div>
      </div>
    </div>
  );
}
