'use client';

import Link from 'next/link';
import { trpc } from '@/lib/trpc';

/** 顶部展示最近一条 insight。用在 /topic 和 /insights 列表页 */
export function TodayInsightCard({ compact }: { compact?: boolean }) {
  const q = trpc.insights.latest.useQuery();

  if (q.isLoading) return null;
  if (!q.data) {
    return (
      <div style={emptyStyle}>
        <div style={{ fontSize: 13, fontWeight: 600 }}>💡 还没有 AI 建议</div>
        <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
          有笔记发布后，系统会自动生成改进建议
        </div>
        <Link href="/insights" style={{ fontSize: 12, color: '#2563eb', marginTop: 6, display: 'inline-block' }}>
          手动生成一条 →
        </Link>
      </div>
    );
  }

  const s = q.data.suggestions as { do?: string[]; avoid?: string[]; tryNew?: string[] } | null;

  if (compact) {
    return (
      <div style={compactStyle}>
        <div style={{ fontSize: 12, fontWeight: 700, color: '#92400e' }}>💡 AI 建议 · {q.data.date}</div>
        <div style={{ fontSize: 12, color: '#475569', marginTop: 4, lineHeight: 1.5 }}>{q.data.summary}</div>
      </div>
    );
  }

  return (
    <div style={cardStyle}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <span style={{ fontSize: 14, fontWeight: 700 }}>💡 今日 AI 建议</span>
        <Link href="/insights" style={{ fontSize: 11, color: '#2563eb' }}>
          查看历史 →
        </Link>
      </div>
      <div style={{ fontSize: 13, color: '#334155', marginBottom: 10, lineHeight: 1.6 }}>
        {q.data.summary}
      </div>
      {s && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, fontSize: 12 }}>
          <Col color="#16a34a" icon="✅" title="继续做" items={s.do ?? []} />
          <Col color="#dc2626" icon="⛔" title="避免" items={s.avoid ?? []} />
          <Col color="#2563eb" icon="🚀" title="可尝试" items={s.tryNew ?? []} />
        </div>
      )}
    </div>
  );
}

function Col({ color, icon, title, items }: { color: string; icon: string; title: string; items: string[] }) {
  return (
    <div style={{
      padding: 10,
      borderRadius: 8,
      border: `1px solid ${color}30`,
      background: `${color}08`,
    }}>
      <div style={{ fontSize: 11, fontWeight: 700, color, marginBottom: 6 }}>{icon} {title}</div>
      {items.length === 0 ? (
        <div style={{ fontSize: 11, color: '#94a3b8' }}>（无）</div>
      ) : (
        <ul style={{ margin: 0, paddingLeft: 16, color: '#334155', lineHeight: 1.5 }}>
          {items.map((it, i) => <li key={i}>{it}</li>)}
        </ul>
      )}
    </div>
  );
}

const cardStyle: React.CSSProperties = {
  border: '1px solid #fde68a',
  background: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)',
  borderRadius: 12,
  padding: 14,
  marginBottom: 12,
};

const compactStyle: React.CSSProperties = {
  padding: '8px 12px',
  borderRadius: 8,
  background: '#fef3c7',
  border: '1px solid #fbbf24',
  marginBottom: 8,
};

const emptyStyle: React.CSSProperties = {
  padding: 12,
  borderRadius: 10,
  border: '1px dashed #e2e8f0',
  background: '#f8fafc',
  marginBottom: 12,
};
