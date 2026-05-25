'use client';

import { CoverCardData } from '@/lib/types';
import { THEME_COLORS } from '@/lib/templates';
import { calcTitleFontSize } from '@/lib/card-utils';
import { useBrand } from '@/lib/brand-context';

const c = THEME_COLORS['notion-style'];

export default function CoverCard({ data }: { data: CoverCardData }) {
  const brand = useBrand();
  const mainSize = calcTitleFontSize(data.titleMain || '', 72, 860, data.fontSizes?.titleFontSize);
  const accentSize = calcTitleFontSize(data.titleAccent || '', 72, 860, data.fontSizes?.titleFontSize);

  return (
    <div style={{
      width: 1080, height: 1440, position: 'relative', overflow: 'hidden',
      background: c.bg,
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      display: 'flex', flexDirection: 'column',
      paddingTop: data.fontSizes?.paddingTop ?? 0,
      paddingBottom: data.fontSizes?.paddingBottom ?? 0,
    }}>
      {/* Breadcrumb navigation bar */}
      <div style={{
        padding: '40px 80px 20px',
        fontSize: 24, color: c.muted, fontWeight: 500,
        display: 'flex', alignItems: 'center', gap: 10,
      }}>
        <span>Workspace</span>
        <span style={{ color: c.line }}>/</span>
        <span>知识库</span>
        <span style={{ color: c.line }}>/</span>
        <span style={{ color: c.ink }}>当前页面</span>
      </div>

      {/* Main content area */}
      <div style={{
        flex: 1, display: 'flex', flexDirection: 'column',
        alignItems: 'flex-start', justifyContent: 'center',
        padding: '40px 80px',
      }}>
        {/* Page icon */}
        <div style={{
          width: 120, height: 120, borderRadius: '50%',
          background: c.paper, border: `2px solid ${c.line}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 64, marginBottom: 40,
        }}>
          📋
        </div>

        {/* Badge as property tag */}
        {data.badge && (
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            marginBottom: 30,
          }}>
            <span style={{
              background: '#E8F4F8', color: c.primary,
              fontSize: 24, fontWeight: 600, padding: '8px 20px',
              borderRadius: 6,
            }}>
              {data.badge}
            </span>
          </div>
        )}

        {/* Title */}
        <div style={{ maxWidth: 860, wordBreak: 'break-all' as const }}>
          <div style={{
            fontSize: mainSize, fontWeight: 700, color: c.ink, lineHeight: 1.3,
            letterSpacing: -0.5,
          }}>
            {data.titleMain}
          </div>
          {data.titleAccent && (
            <div style={{
              fontSize: accentSize, fontWeight: 700, lineHeight: 1.3, marginTop: 12,
              color: c.primary,
            }}>
              {data.titleAccent}
            </div>
          )}
        </div>

        {/* Subtitle */}
        {data.subtitle && (
          <div style={{
            fontSize: data.fontSizes?.bodyFontSize || 32, fontWeight: 400, color: c.muted,
            marginTop: 30, lineHeight: 1.6, maxWidth: 860,
          }}>
            {data.subtitle}
          </div>
        )}

        {/* Property tags row */}
        <div style={{
          display: 'flex', gap: 12, marginTop: 40, flexWrap: 'wrap' as const,
        }}>
          {[
            { label: '状态', value: '已发布', bg: '#DBEDDB', color: c.green },
            { label: '类型', value: '知识卡片', bg: '#E8DEEE', color: c.purple },
            { label: '优先级', value: '高', bg: '#FDECC8', color: c.orange },
          ].map((tag, i) => (
            <div key={i} style={{
              display: 'flex', alignItems: 'center', gap: 6,
              fontSize: 22, color: c.muted,
            }}>
              <span>{tag.label}</span>
              <span style={{
                background: tag.bg, color: tag.color,
                padding: '4px 14px', borderRadius: 4,
                fontWeight: 600, fontSize: 20,
              }}>
                {tag.value}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Divider */}
      <div style={{ height: 1, background: c.line, margin: '0 80px' }} />

      {/* Brand footer */}
      <div style={{
        height: 140,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexDirection: 'column', gap: 6,
      }}>
        <div style={{ fontSize: 36, fontWeight: 700, color: c.ink }}>
          {brand.name}
        </div>
        <div style={{ fontSize: 20, color: c.muted }}>
          {brand.slogan}
        </div>
      </div>
    </div>
  );
}
