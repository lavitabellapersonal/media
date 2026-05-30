'use client';

// 📌 小红书热点 mini panel
//
// 用途:展示最近 7 天 XhsTrendSnapshot,带「🔄 一键扫最新热点」按钮触发 Tavily 抓取。
//
// 2026-05-15 v2:从 ChatPreview 移到 ChatStream 顶部。
// 原因:
//   - 这是「选题阶段辅助」,跟对话流贴近(ChatPreview 是「作品预览」语义)
//   - 在 ChatPreview 时被 grid overflow:hidden 裁,看不全也滚不动
//   - 用户期望:看了热点能直接发给 agent 出选题 → 跟对话框近一点

import { useState } from 'react';
import { trpc } from '@/lib/trpc';

export function XhsTrendsMiniPanel({
  defaultOpen = false,
  onSendToChat,
}: {
  defaultOpen?: boolean;
  /// 用户点 "用这批出选题" 时调用,把 titles 拼成消息发给 agent
  onSendToChat?: (message: string) => void;
}) {
  const utils = trpc.useUtils();
  const [open, setOpen] = useState(defaultOpen);

  const trendsQ = trpc.agentChat.listXhsTrendSnapshotsForUI.useQuery(
    { days: 7, limit: 3 },
    { enabled: open, staleTime: 30_000 },
  );

  // 2026-05-17 v3 · 后台 cron 状态 · UI 显示新鲜度
  const cronInfoQ = trpc.agentChat.getXhsTrendCronInfo.useQuery(undefined, {
    enabled: open,
    staleTime: 5 * 60_000,
  });

  const triggerSyncM = trpc.agentChat.triggerXhsTrendSync.useMutation({
    onSuccess: () => {
      void utils.agentChat.listXhsTrendSnapshotsForUI.invalidate();
    },
  });

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        style={{
          padding: '8px 16px',
          background: '#fff7ed',
          borderBottom: '1px solid #fed7aa',
          borderTop: 'none',
          borderLeft: 'none',
          borderRight: 'none',
          fontSize: 13,
          color: '#9a3412',
          cursor: 'pointer',
          textAlign: 'left',
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          flexShrink: 0,
        }}
      >
        <span>📌 小红书热点 · 点开看最近 7 天 / 一键扫最新 / 用作选题素材</span>
        <span style={{ color: '#c2410c' }}>▸</span>
      </button>
    );
  }

  const data = trendsQ.data;
  const isEmpty = !trendsQ.isLoading && (!data || data.snapshotCount === 0);

  // 把最近一批的 top 10 titles 拼成消息,让 agent 直接用作选题素材
  const sendTopTitlesToChat = () => {
    if (!onSendToChat || !data || data.snapshotCount === 0) return;
    const top = data.snapshots[0];
    const msg =
      `这是我让系统刚抓的小红书热点(${top.titleCount} 条 · query: ${top.query ?? '-'}),` +
      `基于这些标题帮我出 5 个不套路的选题(每条带"📌 小红书参考"标注):\n\n` +
      top.titles.slice(0, 10).map((t, i) => `${i + 1}. ${t}`).join('\n');
    onSendToChat(msg);
  };

  return (
    <div
      style={{
        padding: '12px 20px',
        background: '#fff7ed',
        borderBottom: '1px solid #fed7aa',
        fontSize: 13,
        flexShrink: 0,
        maxHeight: 360,
        overflowY: 'auto',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 8,
        }}
      >
        <span style={{ fontWeight: 600, color: '#9a3412' }}>
          📌 小红书热点(7 天)
        </span>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {data && data.snapshotCount > 0 && onSendToChat && (
            <button
              onClick={sendTopTitlesToChat}
              title="把最近一批的前 10 个标题发给 agent,让它用作选题素材"
              style={{
                background: '#0f172a',
                color: '#fff',
                border: 'none',
                borderRadius: 5,
                padding: '4px 10px',
                fontSize: 11,
                cursor: 'pointer',
                fontWeight: 600,
              }}
            >
              💬 用这批出选题
            </button>
          )}
          <button
            onClick={() => triggerSyncM.mutate({ maxQueries: 6 })}
            disabled={triggerSyncM.isPending}
            title="基于账号 niches 派生子词并发 Tavily 抓取(15-30 秒);没设 niches 则刷新全局每日 Top 20"
            style={{
              background: triggerSyncM.isPending ? '#f3f4f6' : '#ea580c',
              color: triggerSyncM.isPending ? '#9ca3af' : '#fff',
              border: 'none',
              borderRadius: 5,
              padding: '4px 10px',
              fontSize: 11,
              cursor: triggerSyncM.isPending ? 'wait' : 'pointer',
              fontWeight: 600,
            }}
          >
            {triggerSyncM.isPending ? '⏳ 扫描中…' : '🔄 一键扫最新'}
          </button>
          <button
            onClick={() => setOpen(false)}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#c2410c',
              cursor: 'pointer',
              fontSize: 11,
            }}
          >
            收起 ▾
          </button>
        </div>
      </div>

      {/* 2026-05-17 v3 · cron 自动刷新状态行 */}
      {cronInfoQ.data && (
        <div
          style={{
            fontSize: 11,
            color: '#7c2d12',
            marginBottom: 6,
            padding: '6px 10px',
            background: '#fffbeb',
            border: '1px dashed #fed7aa',
            borderRadius: 6,
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <span>
            ⏱{' '}
            <strong>
              上次刷新:
              {data?.snapshots?.[0]?.capturedAt
                ? formatAgo(data.snapshots[0].capturedAt)
                : '(还没数据)'}
            </strong>
          </span>
          {cronInfoQ.data.enabled ? (
            <span>
              ⏰{' '}
              <strong>
                下次自动刷新:
                {cronInfoQ.data.nextRunAt
                  ? formatNextRun(cronInfoQ.data.nextRunAt)
                  : '(无法估算)'}
              </strong>
            </span>
          ) : (
            <span style={{ color: '#9a3412' }}>
              ⚠️ 后台自动刷新已关 · 仅手动模式
            </span>
          )}
          <span
            style={{ marginLeft: 'auto', color: '#9a3412', fontSize: 10 }}
            title="cron 表达式"
          >
            ({cronInfoQ.data.cronExpr})
          </span>
        </div>
      )}

      <div
        style={{
          fontSize: 11,
          color: '#7c2d12',
          marginBottom: 10,
          lineHeight: 1.6,
        }}
      >
        💡 用法:后台<strong>每天 09:00</strong> 自动抓「全局每日 Top 20」热点,你无需手动按。面板显示<strong>全局每日 Top 20 + 你粘贴的素材</strong>,Agent 选题时也会自动读。
        想立即刷新就点 <strong>🔄 一键扫最新</strong>。抓完点 <strong>💬 用这批出选题</strong> 把标题直接发给 agent。
      </div>

      {triggerSyncM.isPending && (
        <div
          style={{
            padding: 8,
            marginBottom: 8,
            background: '#fff',
            border: '1px dashed #fdba74',
            borderRadius: 6,
            color: '#9a3412',
            lineHeight: 1.6,
          }}
        >
          ⏳ 派生子词 + 并发 Tavily 抓取中,15-30 秒…(advanced 模式 + 6 个 query)
        </div>
      )}

      {triggerSyncM.error && (
        <div
          style={{
            padding: 8,
            marginBottom: 8,
            background: '#fef2f2',
            border: '1px solid #fecaca',
            borderRadius: 6,
            color: '#b91c1c',
            lineHeight: 1.6,
          }}
        >
          ❌ {triggerSyncM.error.message}
        </div>
      )}

      {triggerSyncM.data?.ok && (
        <div
          style={{
            padding: 8,
            marginBottom: 8,
            background: '#ecfdf5',
            border: '1px solid #a7f3d0',
            borderRadius: 6,
            color: '#065f46',
            lineHeight: 1.6,
          }}
        >
          ✅ 抓到 {triggerSyncM.data.titleCount} 条 · query:{' '}
          {triggerSyncM.data.queriesUsed.join(' / ')}
        </div>
      )}

      {trendsQ.isLoading && <div style={{ color: '#9ca3af' }}>加载中…</div>}

      {isEmpty && !triggerSyncM.isPending && (
        <div style={{ color: '#7c2d12', lineHeight: 1.7 }}>
          最近 7 天没有小红书信号。点 <strong>🔄 一键扫最新</strong>,或在对话框粘贴小红书标题让 agent 用 parseXhsBatchTitles 入库。
        </div>
      )}

      {data && data.snapshotCount > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {data.snapshots.map((s) => (
            <details
              key={s.id}
              open
              style={{
                background: '#fff',
                border: '1px solid #fed7aa',
                borderRadius: 6,
                padding: '6px 10px',
              }}
            >
              <summary
                style={{
                  cursor: 'pointer',
                  fontSize: 11,
                  color: '#9a3412',
                  marginBottom: 6,
                }}
              >
                {new Date(s.capturedAt).toLocaleString('zh-CN', {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}{' '}
                · {s.source === 'daily_global' ? '🌐 全局每日 Top' : s.source === 'tavily' ? 'Tavily 抓取' : '用户粘贴'} ·{' '}
                {s.titleCount} 条 · query:{' '}
                <span style={{ color: '#c2410c' }}>{s.query ?? '-'}</span>
              </summary>
              <div
                style={{
                  fontSize: 12,
                  color: '#475569',
                  lineHeight: 1.65,
                  paddingTop: 4,
                }}
              >
                {s.titles.map((t, i) => (
                  <div key={i} style={{ padding: '2px 0' }}>
                    {i + 1}. {t}
                  </div>
                ))}
              </div>
            </details>
          ))}
        </div>
      )}
    </div>
  );
}

// 2026-05-17 v3 · 格式化「N 小时前 / N 天前」(给 capturedAt)
function formatAgo(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  const min = Math.floor(ms / 60_000);
  if (min < 1) return '刚刚';
  if (min < 60) return `${min} 分钟前`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} 小时前`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d} 天前`;
  return `${Math.floor(d / 30)} 个月前`;
}

// 2026-05-17 v3 · 格式化「N 小时后 / 后天 9:00」(给 nextRunAt)
function formatNextRun(iso: string): string {
  const now = new Date();
  const next = new Date(iso);
  const ms = next.getTime() - now.getTime();
  if (ms <= 0) return '即将运行';
  const min = Math.floor(ms / 60_000);
  if (min < 60) return `${min} 分钟后`;
  const h = Math.floor(min / 60);
  if (h < 24) {
    const hh = String(next.getHours()).padStart(2, '0');
    const mm = String(next.getMinutes()).padStart(2, '0');
    return `${h} 小时后(今天 ${hh}:${mm})`;
  }
  const dayDiff = Math.ceil((next.getTime() - now.getTime()) / 86_400_000);
  const hh = String(next.getHours()).padStart(2, '0');
  const mm = String(next.getMinutes()).padStart(2, '0');
  if (dayDiff === 1) return `明天 ${hh}:${mm}`;
  if (dayDiff === 2) return `后天 ${hh}:${mm}`;
  return `${dayDiff} 天后(${next.getMonth() + 1}-${next.getDate()} ${hh}:${mm})`;
}
