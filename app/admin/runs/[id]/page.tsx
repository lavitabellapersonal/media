// 2026-05-25 v3 Phase B 件套 ② · admin 看任意 run 详情
// 路由 /admin/runs/[id] · isAdminProcedure (不校验 userId)
// admin/layout.tsx server gate 已挡非 admin

'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { trpc } from '@/lib/trpc';
import { TraceTimeline, stepsToTraceItems } from '@/components/trace/TraceTimeline';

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

export default function AdminRunDetailPage() {
  const params = useParams<{ id: string }>();
  const runId = params.id;

  const detailQ = trpc.agentChat.getRunDetailAdmin.useQuery(
    { runId },
    {
      refetchInterval: (q) => {
        const status = (q.state.data as { run?: { status: string } } | undefined)?.run?.status;
        return status === 'running' || status === 'paused_for_user' ? 2000 : false;
      },
      staleTime: 1500,
    },
  );

  if (detailQ.isLoading) {
    return (
      <main style={{ maxWidth: 1080, margin: '40px auto', padding: 24, textAlign: 'center', color: '#94a3b8' }}>
        加载中…
      </main>
    );
  }

  if (detailQ.error || !detailQ.data?.run) {
    return (
      <main style={{ maxWidth: 720, margin: '40px auto', padding: 24, fontFamily: '"PingFang SC", sans-serif' }}>
        <h1>找不到这条 run</h1>
        <p style={{ color: '#94a3b8' }}>{detailQ.error?.message ?? 'run 不存在'}</p>
        <Link href="/admin/runs" style={{ color: '#3b82f6' }}>← 返回 Admin Trace Viewer</Link>
      </main>
    );
  }

  const { run, steps } = detailQ.data;
  const traceItems = stepsToTraceItems(steps);

  return (
    <main style={{
      maxWidth: 1080, margin: '24px auto', padding: '0 24px 80px',
      fontFamily: '"PingFang SC", system-ui, sans-serif',
    }}>
      <div style={{ marginBottom: 12 }}>
        <Link href="/admin/runs" style={{ color: '#3b82f6', fontSize: 12, textDecoration: 'none' }}>
          ← Admin · Agent 运行记录
        </Link>
      </div>

      <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: 20, marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
          <span style={{
            fontSize: 12, padding: '3px 10px', borderRadius: 999,
            background: STATUS_COLOR[run.status] ?? '#94a3b8', color: '#fff',
          }}>
            {STATUS_LABEL[run.status] ?? run.status}
          </span>
          <span style={{ fontSize: 12, color: '#64748b' }}>
            {run.source ? SOURCE_LABEL[run.source] ?? run.source : '未知入口'}
          </span>
          {run.user && (
            <span style={{ fontSize: 12, color: '#475569' }}>
              👤 {run.user.displayName || run.user.username}
            </span>
          )}
          <span style={{ fontSize: 12, color: '#94a3b8' }}>
            run.id <code style={{ fontSize: 11 }}>{run.id}</code>
          </span>
        </div>
        <h1 style={{ fontSize: 20, fontWeight: 700, margin: '4px 0' }}>{run.title || '(无标题)'}</h1>
        {run.goal && (
          <div style={{
            marginTop: 8, padding: 10, background: '#f8fafc', borderRadius: 6,
            fontSize: 13, color: '#475569', whiteSpace: 'pre-wrap',
          }}>
            💬 {run.goal}
          </div>
        )}

        <div style={{ display: 'flex', gap: 16, marginTop: 12, fontSize: 12, color: '#64748b' }}>
          <span>🪙 {run.totalTokens.toLocaleString()} tokens</span>
          <span>⏱ {fmtMs(run.totalMs)}</span>
          {run.totalCostUsd > 0 && <span>💰 ${run.totalCostUsd.toFixed(4)}</span>}
          <span>📊 {steps.length} steps</span>
          <span>🔧 kind = {run.kind}</span>
          <span>📍 step = {run.currentStep}</span>
        </div>

        {run.post && (
          <div style={{ marginTop: 12, padding: 8, background: '#f0f9ff', borderRadius: 6, fontSize: 12 }}>
            📝 Post: {run.post.title || run.post.id}{' '}
            <span style={{ color: '#94a3b8' }}>({run.post.contentForm} · {run.post.status})</span>
          </div>
        )}

        {run.errorMsg && (
          <div style={{
            marginTop: 12, padding: 10, background: '#fef2f2', border: '1px solid #fecaca',
            borderRadius: 6, fontSize: 13, color: '#b91c1c', whiteSpace: 'pre-wrap',
          }}>
            ⚠️ 失败原因: {run.errorMsg}
          </div>
        )}

        {run.finalAnswer != null && (
          <details style={{ marginTop: 12 }}>
            <summary style={{ fontSize: 12, color: '#64748b', cursor: 'pointer' }}>📦 最终交付物</summary>
            <pre style={{
              fontSize: 11, color: '#475569', background: '#f8fafc', padding: 10,
              borderRadius: 6, maxHeight: 300, overflow: 'auto', margin: '4px 0 0',
            }}>
{JSON.stringify(run.finalAnswer, null, 2)}
            </pre>
          </details>
        )}
      </div>

      <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: 16 }}>
        <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 12, color: '#1e293b' }}>
          ⛓ 完整时间线
          {(run.status === 'running' || run.status === 'paused_for_user') && (
            <span style={{ marginLeft: 8, fontSize: 11, color: '#3b82f6' }}>· 每 2s 自动刷新</span>
          )}
        </div>
        <TraceTimeline steps={traceItems} emptyMessage="还没有 step" />
      </div>
    </main>
  );
}
