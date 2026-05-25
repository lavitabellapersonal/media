// 2026-05-25 v3 Phase B 件套 ② · admin 全量 run 列表
// 路由 /admin/runs · isAdminProcedure · admin/layout.tsx server-gate 双保险
// 看任意用户的 run · 支持 user/status/source 筛选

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
  paused_for_user: '等待用户',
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

export default function AdminRunsPage() {
  const [userIdFilter, setUserIdFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [sourceFilter, setSourceFilter] = useState<string>('');

  const usersQ = trpc.agentChat.adminListUsers.useQuery();
  const runsQ = trpc.agentChat.listAllRuns.useQuery(
    {
      limit: 60,
      userIdFilter: userIdFilter || undefined,
      statusFilter: statusFilter || undefined,
      sourceFilter: sourceFilter || undefined,
    },
    { staleTime: 5_000, refetchInterval: 8_000 },
  );

  const items = runsQ.data?.items ?? [];

  return (
    <main style={{
      maxWidth: 1200, margin: '24px auto', padding: '0 24px 80px',
      fontFamily: '"PingFang SC", system-ui, sans-serif',
    }}>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, margin: '0 0 4px' }}>
          📊 Agent 运行记录 · Admin
        </h1>
        <p style={{ color: '#64748b', fontSize: 13, margin: 0 }}>
          全部用户的 run · 每 8s 自动刷新 · 点入看完整 trace / token / 错误
        </p>
      </div>

      {/* 过滤条 */}
      <div style={{
        display: 'flex', gap: 12, marginBottom: 16, padding: 12, alignItems: 'center',
        background: '#f8fafc', borderRadius: 8, fontSize: 13, flexWrap: 'wrap',
      }}>
        <label>
          用户:{' '}
          <select
            value={userIdFilter}
            onChange={(e) => setUserIdFilter(e.target.value)}
            style={{ padding: '4px 8px', borderRadius: 4, border: '1px solid #cbd5e1', fontSize: 13 }}
          >
            <option value="">全部</option>
            {(usersQ.data ?? []).map((u) => (
              <option key={u.id} value={u.id}>
                {u.displayName || u.username} (@{u.username})
              </option>
            ))}
          </select>
        </label>
        <label>
          状态:{' '}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ padding: '4px 8px', borderRadius: 4, border: '1px solid #cbd5e1', fontSize: 13 }}
          >
            <option value="">全部</option>
            <option value="running">运行中</option>
            <option value="paused_for_user">等待用户</option>
            <option value="completed">已完成</option>
            <option value="failed">失败</option>
            <option value="cancelled">已取消</option>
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

      {/* 列表(表格风格,信息密度高) */}
      {items.length === 0 ? (
        <div style={{ padding: 40, textAlign: 'center', color: '#94a3b8' }}>
          {runsQ.isLoading ? '加载中…' : '没有匹配的 run'}
        </div>
      ) : (
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr style={{ background: '#f8fafc', textAlign: 'left' }}>
                <th style={{ padding: '8px 10px' }}>状态</th>
                <th style={{ padding: '8px 10px' }}>用户</th>
                <th style={{ padding: '8px 10px' }}>标题 / Goal</th>
                <th style={{ padding: '8px 10px' }}>入口</th>
                <th style={{ padding: '8px 10px' }}>Token</th>
                <th style={{ padding: '8px 10px' }}>耗时</th>
                <th style={{ padding: '8px 10px' }}>创建</th>
              </tr>
            </thead>
            <tbody>
              {items.map((r) => (
                <tr
                  key={r.id}
                  style={{ borderTop: '1px solid #f1f5f9', cursor: 'pointer' }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = '#f8fafc'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = '#fff'; }}
                  onClick={() => { window.location.href = `/admin/runs/${r.id}`; }}
                >
                  <td style={{ padding: '8px 10px' }}>
                    <span style={{
                      fontSize: 10, padding: '2px 6px', borderRadius: 999,
                      background: STATUS_COLOR[r.status] ?? '#94a3b8', color: '#fff',
                    }}>
                      {STATUS_LABEL[r.status] ?? r.status}
                    </span>
                  </td>
                  <td style={{ padding: '8px 10px' }}>
                    {r.user ? (
                      <span>{r.user.displayName || r.user.username}</span>
                    ) : (
                      <span style={{ color: '#94a3b8' }}>?</span>
                    )}
                  </td>
                  <td style={{ padding: '8px 10px', maxWidth: 360 }}>
                    <div style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {r.title || '(无标题)'}
                    </div>
                    {r.goal && (
                      <div style={{ color: '#64748b', fontSize: 11, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        💬 {r.goal.slice(0, 80)}
                      </div>
                    )}
                  </td>
                  <td style={{ padding: '8px 10px', color: '#64748b' }}>
                    {r.source ? SOURCE_LABEL[r.source] ?? r.source : <span style={{ color: '#cbd5e1' }}>?</span>}
                  </td>
                  <td style={{ padding: '8px 10px', color: '#64748b' }}>
                    {r.totalTokens > 0 ? r.totalTokens.toLocaleString() : '-'}
                  </td>
                  <td style={{ padding: '8px 10px', color: '#64748b' }}>
                    {fmtMs(r.totalMs)}
                  </td>
                  <td style={{ padding: '8px 10px', color: '#94a3b8' }}>
                    {fmtDate(r.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {runsQ.data?.nextCursor && (
        <div style={{ textAlign: 'center', marginTop: 16, color: '#94a3b8', fontSize: 12 }}>
          （仅显示最近 60 条 · 翻页待加）
        </div>
      )}
    </main>
  );
}
