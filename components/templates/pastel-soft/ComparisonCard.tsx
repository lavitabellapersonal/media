'use client';

import { ComparisonCardData } from '@/lib/types';

import { clampText, mapVerticalAlign } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

export default function ComparisonCard({ data }: { data: ComparisonCardData }) {
  const brand = useBrand();
  const beforeText = clampText(data.beforeText || '', 150);
  const afterText = clampText(data.afterText || '', 150);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      display: 'flex', flexDirection: 'column' as const,
      background: 'linear-gradient(180deg, #FFF0F5 0%, #F8F0FF 100%)',
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      paddingTop: data.fontSizes?.paddingTop ?? 80,
      paddingBottom: data.fontSizes?.paddingBottom ?? 160,
      paddingLeft: 80,
      paddingRight: 80,
      justifyContent: mapVerticalAlign(data.fontSizes?.verticalAlign),
    }}>
      {/* Title */}
      <div style={{
        display: 'inline-block',
        background: 'linear-gradient(135deg, #FF69B4, #B388FF)',
        color: '#fff',
        padding: '16px 36px',
        fontSize: data.fontSizes?.titleFontSize || 42,
        fontWeight: 800,
        borderRadius: 50,
        marginBottom: 50,
        letterSpacing: 2,
        boxShadow: '0 4px 16px rgba(255, 105, 180, 0.25)',
      }}>
        {data.title || data.sceneName}
      </div>

      {/* Before */}
      <div style={{ marginTop: 30 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}>
          <span style={{
            background: '#FF8A80', color: '#fff', fontSize: 28, fontWeight: 900,
            padding: '8px 24px', borderRadius: 50,
          }}>
            {data.beforeLabel || 'BEFORE'}
          </span>
          <span style={{ fontSize: 36 }}>{'👎'}</span>
        </div>
        <div style={{
          background: 'rgba(255, 138, 128, 0.08)',
          borderLeft: '5px solid #FF8A80',
          padding: '26px 32px',
          fontSize: data.fontSizes?.bodyFontSize || 30,
          lineHeight: 1.7,
          color: '#7B5EA7',
          borderRadius: 16,
          whiteSpace: 'pre-line' as const,
          boxShadow: '0 2px 12px rgba(255, 138, 128, 0.08)',
        }}>
          {beforeText}
        </div>
      </div>

      {/* Divider */}
      <div style={{
        height: 3,
        background: 'linear-gradient(90deg, #FF69B4, #B388FF, #A5D6A7)',
        margin: '40px 0 20px',
        borderRadius: 2,
      }} />

      {/* After */}
      <div style={{ marginTop: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}>
          <span style={{
            background: '#A5D6A7', color: '#fff', fontSize: 28, fontWeight: 900,
            padding: '8px 24px', borderRadius: 50,
          }}>
            {data.afterLabel || 'AFTER'}
          </span>
          <span style={{ fontSize: 36 }}>{'👍'}</span>
        </div>
        <div style={{
          background: 'rgba(165, 214, 167, 0.1)',
          borderLeft: '5px solid #A5D6A7',
          padding: '26px 32px',
          fontSize: data.fontSizes?.bodyFontSize || 30,
          lineHeight: 1.7,
          color: '#4A1942',
          borderRadius: 16,
          whiteSpace: 'pre-line' as const,
          boxShadow: '0 2px 12px rgba(165, 214, 167, 0.1)',
        }}>
          {afterText}
        </div>
      </div>

      {/* Brand footer */}
      <div style={{
        position: 'absolute', bottom: 50, right: 80,
        fontSize: 24, color: '#7B5EA7', fontWeight: 600,
      }}>
        {brand.handle}
      </div>
    </div>
  );
}
