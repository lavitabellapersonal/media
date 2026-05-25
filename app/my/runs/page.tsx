// 2026-05-25 v3 Phase B 件套 ② · 用户自己的 Agent 运行记录列表
// 路由 /my/runs · protectedProcedure (middleware 已挡未登录)
// 列出当前用户在 *所有 account* 上的 run · 支持 status / source 过滤

'use client';

import Link from 'next/link';
import { useState } from 'react';
import { trpc } from '@/lib/trpc';

const STATUS_COLOR: Record<string, string> = {
  running: '#3b82f6',
  paused_for_user: '#a855f7',
  completed: '#22c55e',
  failed: '#ef4444',
  cancelled: '#94a3b8',
  idle: '#94a3b8',
};

const STATUS_LABEL: Record<string, string> = {
  running: '运行中',
  paused_for_user: '等待你',
  completed: '已完成',
  failed: '失败',
  cancelled: '已取消',
  idle: '未启动',
};

const SOURCE_LABEL: Record<string, string> = {
  chat: '💬 智能创作',
  admin_debug: '🧪 Admin 调试',
  api: '🔌 API',
};

function fmtMs(ms: number): string {
  if (!ms) return '-';
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)}s`;
  return `${(ms / 60_000).toFixed(1)}m`;
}

function fmtDate(d: string | Date): string {
  const dt = typeof d === 'string' ? new Date(d) : d;
  const now = Date.now();
  const diff = now - dt.getTime();
  if (diff < 60_000) return '刚刚';
  if (diff < 3600_000) return `${Math.floor(diff / 60_000)} 分钟前`;
  if (diff < 86400_000) return `${Math.floor(diff / 3600_000)} 小时前`;
  return dt.toLocaleString('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default function MyRunsPage() {
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [sourceFilter, setSourceFilter] = useState<string>('');

  const runsQ = trpc.agentChat.listMyRuns.useQuery(
    {
      limit: 50,
      statusFilter: statusFilter || undefined,
      sourceFilter: sourceFilter || undefined,
    },
    { staleTime: 10_000 },
  );

  const items = runsQ.data?.items ?? [];

  return (
    <main style={{
      maxWidth: 1080, margin: '32px auto', padding: '0 24px 80px',
      fontFamily: '"PingFang SC", system-ui, sans-serif',
    }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, margin: '0 0 4px' }}>
          📑 我的运行记录
        </h1>
        <p style={{ color: '#64748b', fontSize: 13, margin: 0 }}>
          你在所有账号下跟 Agent 的对话历史 · 可看完整 trace、token 消耗、最终交付物
        </p>
      </div>

      {/* 过滤条 */}
      <div style={{
        display: 'flex', gap: 12, marginBottom: 16, padding: 12,
        background: '#f8fafc', borderRadius: 8, fontSize: 13,
      }}>
        <label>
          状态:{' '}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ padding: '4px 8px', borderRadius: 4, border: '1px solid #cbd5e1', fontSize: 13 }}
          >
            <option value="">全部</option>
            <option value="running">运行中</option>
            <option value="paused_for_user">等待我</option>
            <option value="completed">已完成</option>
            <option value="failed">失败</option>
            <option value="cancelled">已取消</option>
            <option value="idle">未启动</option>
          </select>
        </label>
        <label>
          入口:{' '}
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            style={{ padding: '4px 8px', borderRadius: 4, border: '1px solid #cbd5e1', fontSize: 13 }}
          >
            <option value="">全部</option>
            <option value="chat">💬 智能创作</option>
            <option value="admin_debug">🧪 Admin 调试</option>
          </select>
        </label>
        <div style={{ marginLeft: 'auto', color: '#94a3b8', fontSize: 12 }}>
          {runsQ.isLoading ? '加载中…' : `${items.length} 条`}
        </div>
      </div>

      {/* 列表 */}
      {runsQ.isLoading ? (
        <div style={{ padding: 40, textAlign: 'center', color: '#94a3b8' }}>加载中…</div>
      ) : items.length === 0 ? (
        <div style={{ padding: 40, textAlign: 'center', color: '#94a3b8' }}>
          暂无运行记录 · 去 <Link href="/chat" style={{ color: '#3b82f6' }}>智能创作</Link> 跟 Agent 聊一聊吧
        </div>
      ) : (
        <div>
          {items.map((r) => (
            <Link
              key={r.id}
              href={`/my/runs/${r.id}`}
              style={{ textDecoration: 'none', color: 'inherit', display: 'block', marginBottom: 8 }}
            >
              <div style={{
                padding: 14, background: '#fff', border: '1px solid #e2e8f0',
                borderRadius: 8, transition: 'all 0.1s',
                cursor: 'pointer',
              }}
                onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#94a3b8'; e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.04)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.boxShadow = 'none'; }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 6 }}>
                  <span style={{
                    fontSize: 11, padding: '2px 8px', borderRadius: 999,
                    background: STATUS_COLOR[r.status] ?? '#94a3b8', color: '#fff',
                  }}>
                    {STATUS_LABEL[r.status] ?? r.status}
                  </span>
                  <span style={{ fontSize: 11, color: '#64748b' }}>
                    {r.source ? SOURCE_LABEL[r.source] ?? r.source : '未知入口'}
                  </span>
                  <span style={{ fontSize: 11, color: '#94a3b8', marginLeft: 'auto' }}>
                    {fmtDate(r.createdAt)}
                  </span>
                </div>
                <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 4 }}>
                  {r.title || '(无标题)'}
                </div>
                {r.goal && (
                  <div style={{
                    fontSize: 12, color: '#64748b', overflow: 'hidden',
                    textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                  }}>
                    💬 {r.goal.slice(0, 100)}
                  </div>
                )}
                <div style={{ display: 'flex', gap: 16, marginTop: 8, fontSize: 11, color: '#94a3b8' }}>
                  {r.totalTokens > 0 && <span>🪙 {r.totalTokens} tok</span>}
                  {r.totalMs > 0 && <span>⏱ {fmtMs(r.totalMs)}</span>}
                  {r.totalCostUsd > 0 && <span>💰 ${r.totalCostUsd.toFixed(4)}</span>}
                  {r.post && <span>📝 关联 Post: {r.post.title || r.post.id}</span>}
                  {r.errorMsg && <span style={{ color: '#ef4444' }}>⚠️ 错误</span>}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {runsQ.data?.nextCursor && (
        <div style={{ textAlign: 'center', marginTop: 16, color: '#94a3b8', fontSize: 12 }}>
          （仅显示最近 50 条 · 翻页待加）
        </div>
      )}
    </main>
  );
}
