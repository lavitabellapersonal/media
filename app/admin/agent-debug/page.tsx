'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { trpc } from '@/lib/trpc';
import { TraceTimeline, stepsToTraceItems } from '@/components/trace/TraceTimeline';

// SSE 事件类型
type ProgressEvent =
  | { type: 'run_started'; runId: string }
  | { type: 'run_resumed'; runId: string }
  | { type: 'thought'; text: string }
  | { type: 'tool_call'; toolName: string; args: unknown }
  | { type: 'tool_result'; toolName: string; result: unknown }
  | { type: 'tool_error'; toolName: string; error: string }
  | { type: 'text_delta'; text: string }
  | { type: 'done'; finishReason: string }
  | { type: 'paused_for_user'; question: PausedQuestion }
  | { type: 'error'; error: string };

interface PausedQuestion {
  paused?: true;
  kind: 'confirm_brief' | 'confirm_content' | 'confirm_publish' | 'free_form';
  question: string;
  options?: string[];
  artifact?: { type: 'brief' | 'draft' | 'zip'; data: unknown };
}

interface ChatMessage {
  id: string;
  role: 'user' | 'agent';
  text: string;
  pausedQuestion?: PausedQuestion;
}

interface TraceItem {
  ts: string;
  type: 'thought' | 'tool_call' | 'tool_result' | 'tool_error' | 'system';
  toolName?: string;
  text?: string;
  data?: unknown;
}

export default function AgentPage() {
  // 2026-05-25 v3 Phase B 件套 ③ · 加 mode toggle:
  //   - debug  = admin 自己调 prompt 跑新 goal (原 SSE 流, 100% 保留)
  //   - observe = admin 观察任意用户的 run (新 trace viewer, 轮询 getRunDetailAdmin)
  const [mode, setMode] = useState<'debug' | 'observe'>('debug');
  const [observeUserId, setObserveUserId] = useState<string>('');
  const [observeRunId, setObserveRunId] = useState<string>('');

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [trace, setTrace] = useState<TraceItem[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [runId, setRunId] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const traceRef = useRef<HTMLDivElement>(null);

  // observe 模式用 · 拉所有 user (admin 权限,layout 已挡)
  const usersQ = trpc.agentChat.adminListUsers.useQuery(undefined, { enabled: mode === 'observe' });
  // observe 模式 + 选中 user 后 · 拉该用户最近 50 个 run
  const runsQ = trpc.agentChat.listAllRuns.useQuery(
    { userIdFilter: observeUserId || undefined, limit: 50 },
    { enabled: mode === 'observe' && !!observeUserId, refetchInterval: 5_000 },
  );
  // observe 模式 + 选中 run · 拉详情 (运行中每 2s 刷)
  const detailQ = trpc.agentChat.getRunDetailAdmin.useQuery(
    { runId: observeRunId },
    {
      enabled: mode === 'observe' && !!observeRunId,
      refetchInterval: (q) => {
        const status = (q.state.data as { run?: { status: string } } | undefined)?.run?.status;
        return status === 'running' || status === 'paused_for_user' ? 2000 : false;
      },
    },
  );

  // 自动滚到底
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);
  useEffect(() => {
    traceRef.current?.scrollTo({ top: traceRef.current.scrollHeight, behavior: 'smooth' });
  }, [trace]);

  const pushTrace = (it: TraceItem) =>
    setTrace(prev => [...prev, { ...it, ts: new Date().toLocaleTimeString('zh-CN') }]);

  const handleSSE = async (resp: Response) => {
    if (!resp.ok || !resp.body) {
      const err = await resp.text();
      setMessages(prev => [...prev, { id: crypto.randomUUID(), role: 'agent', text: `❌ ${resp.status}: ${err.slice(0, 200)}` }]);
      setBusy(false);
      return;
    }
    const reader = resp.body.getReader();
    const decoder = new TextDecoder();
    let buf = '';
    let pendingAgentText = '';
    let agentMessageId: string | null = null;

    const flushAgentMessage = () => {
      if (!pendingAgentText.trim() || !agentMessageId) return;
      const id = agentMessageId;
      const text = pendingAgentText;
      setMessages(prev => prev.map(m => m.id === id ? { ...m, text } : m));
    };

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      const lines = buf.split('\n');
      buf = lines.pop() ?? '';
      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        const dataStr = line.slice(6).trim();
        if (!dataStr) continue;
        let event: ProgressEvent;
        try { event = JSON.parse(dataStr); } catch { continue; }

        switch (event.type) {
          case 'run_started':
          case 'run_resumed':
            setRunId(event.runId);
            pushTrace({ ts: '', type: 'system', text: `▶ ${event.type === 'run_started' ? 'Run started' : 'Run resumed'} (${event.runId})` });
            break;

          case 'thought':
            // thought 显示在主对话区作为 agent 中间想法
            if (!agentMessageId) {
              agentMessageId = crypto.randomUUID();
              setMessages(prev => [...prev, { id: agentMessageId!, role: 'agent', text: '' }]);
            }
            pendingAgentText = event.text;
            flushAgentMessage();
            pushTrace({ ts: '', type: 'thought', text: event.text });
            break;

          case 'tool_call':
            pushTrace({ ts: '', type: 'tool_call', toolName: event.toolName, data: event.args });
            break;

          case 'tool_result':
            pushTrace({ ts: '', type: 'tool_result', toolName: event.toolName, data: event.result });
            break;

          case 'tool_error':
            pushTrace({ ts: '', type: 'tool_error', toolName: event.toolName, text: event.error });
            break;

          case 'paused_for_user': {
            const pq = event.question as unknown as PausedQuestion;
            setPaused(true);
            setBusy(false);
            setMessages(prev => [...prev, {
              id: crypto.randomUUID(),
              role: 'agent',
              text: pq.question,
              pausedQuestion: pq,
            }]);
            pushTrace({ ts: '', type: 'system', text: `⏸ paused (${pq.kind})` });
            break;
          }

          case 'done':
            pushTrace({ ts: '', type: 'system', text: `🏁 done (${event.finishReason})` });
            setBusy(false);
            break;

          case 'error':
            setMessages(prev => [...prev, { id: crypto.randomUUID(), role: 'agent', text: `❌ ${event.error}` }]);
            pushTrace({ ts: '', type: 'system', text: `💥 error: ${event.error}` });
            setBusy(false);
            break;
        }
      }
    }
  };

  const sendStart = async (goal: string) => {
    setBusy(true); setPaused(false);
    setTrace([]);
    setMessages([{ id: crypto.randomUUID(), role: 'user', text: goal }]);
    const resp = await fetch('/api/agent/run', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ goal }),
    });
    await handleSSE(resp);
  };

  const sendResume = async (reply: string) => {
    if (!runId) return;
    setBusy(true); setPaused(false);
    setMessages(prev => [...prev, { id: crypto.randomUUID(), role: 'user', text: reply }]);
    const resp = await fetch('/api/agent/resume', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ runId, userReply: reply }),
    });
    await handleSSE(resp);
  };

  const onSend = () => {
    const text = input.trim();
    if (!text || busy) return;
    setInput('');
    if (paused) sendResume(text);
    else sendStart(text);
  };

  const onClickOption = (opt: string) => {
    if (busy) return;
    sendResume(opt);
  };

  return (
    <main style={{ height: 'calc(100vh - 60px)', display: 'flex', flexDirection: 'column' }}>
      {/* 顶部 mode 切换条 · 2026-05-25 v3 Phase B 件套 ③ */}
      <div style={{
        padding: '10px 20px', background: '#fff', borderBottom: '1px solid #e2e8f0',
        display: 'flex', alignItems: 'center', gap: 16, fontSize: 13,
      }}>
        <strong style={{ fontSize: 14 }}>🧪 Admin Agent 工作台</strong>
        <div style={{ display: 'flex', gap: 0, border: '1px solid #cbd5e1', borderRadius: 6, overflow: 'hidden' }}>
          <button
            onClick={() => setMode('debug')}
            style={{
              padding: '5px 14px', fontSize: 12, cursor: 'pointer', border: 'none',
              background: mode === 'debug' ? '#0f172a' : '#fff',
              color: mode === 'debug' ? '#fff' : '#475569',
            }}
          >
            🔧 Debug（跑新 prompt）
          </button>
          <button
            onClick={() => setMode('observe')}
            style={{
              padding: '5px 14px', fontSize: 12, cursor: 'pointer', border: 'none',
              borderLeft: '1px solid #cbd5e1',
              background: mode === 'observe' ? '#0f172a' : '#fff',
              color: mode === 'observe' ? '#fff' : '#475569',
            }}
          >
            👁 Observe（看任意用户的 run）
          </button>
        </div>

        {mode === 'observe' && (
          <>
            <label style={{ marginLeft: 12 }}>
              用户:{' '}
              <select
                value={observeUserId}
                onChange={(e) => { setObserveUserId(e.target.value); setObserveRunId(''); }}
                style={{ padding: '4px 8px', borderRadius: 4, border: '1px solid #cbd5e1', fontSize: 12 }}
              >
                <option value="">— 选择 —</option>
                {(usersQ.data ?? []).map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.displayName || u.username} (@{u.username})
                  </option>
                ))}
              </select>
            </label>
            <label>
              run:{' '}
              <select
                value={observeRunId}
                onChange={(e) => setObserveRunId(e.target.value)}
                disabled={!observeUserId}
                style={{ padding: '4px 8px', borderRadius: 4, border: '1px solid #cbd5e1', fontSize: 12, minWidth: 280 }}
              >
                <option value="">— 选择 —</option>
                {(runsQ.data?.items ?? []).map((r) => (
                  <option key={r.id} value={r.id}>
                    [{r.status}] {r.title || r.goal?.slice(0, 30) || r.id.slice(0, 8)}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}

        <div style={{ marginLeft: 'auto', fontSize: 11, color: '#94a3b8' }}>
          {mode === 'debug' ? 'GigaCoder gpt-5.5 · SSE 实时' : (
            detailQ.data?.run && (detailQ.data.run.status === 'running' || detailQ.data.run.status === 'paused_for_user')
              ? '每 2s 刷新'
              : ''
          )}
        </div>
      </div>

      {/* debug 模式: 原 SSE 调试界面 · 100% 保留 */}
      {mode === 'debug' && (
        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
          {/* 主对话区 */}
          <div style={{ flex: '0 0 65%', display: 'flex', flexDirection: 'column', borderRight: '1px solid #e2e8f0', background: '#fafbfc' }}>
            <div ref={scrollRef} style={{ flex: 1, overflowY: 'auto', padding: '20px 24px' }}>
              {messages.length === 0 && !busy && <Empty />}
              {messages.map(m => (
                <Bubble key={m.id} msg={m} onClickOption={onClickOption} />
              ))}
              {busy && <ThinkingDots />}
            </div>

            <Composer
              value={input}
              setValue={setInput}
              busy={busy}
              paused={paused}
              onSend={onSend}
            />
          </div>

          {/* 右侧 trace */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: '#0f172a', color: '#e2e8f0' }}>
            <div style={{
              padding: '10px 16px', fontSize: 11, fontWeight: 700,
              borderBottom: '1px solid #1e293b', textTransform: 'uppercase',
              letterSpacing: 1, color: '#94a3b8', display: 'flex', alignItems: 'center',
            }}>
              <span>📊 trace</span>
              {runId && <span style={{ marginLeft: 'auto', fontSize: 9, fontFamily: 'ui-monospace, monospace' }}>{runId.slice(0, 14)}</span>}
            </div>
            <div ref={traceRef} style={{ flex: 1, overflowY: 'auto', padding: '8px 16px', fontFamily: 'ui-monospace, "SF Mono", monospace', fontSize: 11, lineHeight: 1.6 }}>
              {trace.length === 0 && <div style={{ color: '#475569', fontStyle: 'italic' }}>等待 agent 开始...</div>}
              {trace.map((t, i) => <TraceLine key={i} item={t} />)}
            </div>
          </div>
        </div>
      )}

      {/* observe 模式: 看任意用户的任意 run */}
      {mode === 'observe' && (
        <div style={{ flex: 1, overflow: 'auto', padding: '20px 24px', background: '#fafbfc' }}>
          {!observeUserId ? (
            <div style={{ textAlign: 'center', padding: 60, color: '#94a3b8' }}>
              👆 选择一个用户 · 然后选择该用户某个 run · 实时观察其 trace
            </div>
          ) : !observeRunId ? (
            <div style={{ textAlign: 'center', padding: 60, color: '#94a3b8' }}>
              👆 选择上方的 run 下拉 ({runsQ.data?.items?.length ?? 0} 个 run 可选)
            </div>
          ) : detailQ.isLoading ? (
            <div style={{ textAlign: 'center', padding: 60, color: '#94a3b8' }}>加载中…</div>
          ) : !detailQ.data?.run ? (
            <div style={{ textAlign: 'center', padding: 60, color: '#ef4444' }}>找不到这条 run</div>
          ) : (
            <div style={{ maxWidth: 980, margin: '0 auto' }}>
              <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: 16, marginBottom: 16 }}>
                <div style={{ fontSize: 11, color: '#94a3b8' }}>
                  status={detailQ.data.run.status} · source={detailQ.data.run.source ?? '?'} · {detailQ.data.steps.length} steps · 🪙 {detailQ.data.run.totalTokens} tok · ⏱ {(detailQ.data.run.totalMs/1000).toFixed(1)}s
                </div>
                <h2 style={{ fontSize: 16, fontWeight: 700, margin: '6px 0 4px' }}>{detailQ.data.run.title || '(无标题)'}</h2>
                {detailQ.data.run.goal && (
                  <div style={{ fontSize: 13, color: '#475569', marginTop: 4, whiteSpace: 'pre-wrap' }}>
                    💬 {detailQ.data.run.goal}
                  </div>
                )}
                {detailQ.data.run.errorMsg && (
                  <div style={{ marginTop: 8, padding: 8, background: '#fef2f2', borderRadius: 6, fontSize: 12, color: '#b91c1c' }}>
                    ⚠️ {detailQ.data.run.errorMsg}
                  </div>
                )}
                <div style={{ marginTop: 8, fontSize: 11 }}>
                  <Link href={`/admin/runs/${detailQ.data.run.id}`} style={{ color: '#3b82f6' }}>
                    📋 在 trace viewer 里完整查看 →
                  </Link>
                </div>
              </div>

              <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: 16 }}>
                <TraceTimeline
                  steps={stepsToTraceItems(detailQ.data.steps)}
                  emptyMessage="还没有 step"
                />
              </div>
            </div>
          )}
        </div>
      )}
    </main>
  );
}

function Empty() {
  return (
    <div style={{ textAlign: 'center', padding: '80px 0', color: '#64748b' }}>
      <div style={{ fontSize: 48, marginBottom: 12 }}>🤖</div>
      <div style={{ fontSize: 16, fontWeight: 700, color: '#0f172a' }}>跟 Agent 说说你今天想做什么</div>
      <div style={{ fontSize: 13, marginTop: 8 }}>
        例：「看看我最近表现，写一篇延续 post-33 风格的笔记」
      </div>
      <div style={{ fontSize: 12, marginTop: 20, color: '#94a3b8' }}>
        Agent 会跑 选题 → 写 → 图卡 → 打包，3 个停顿点等你确认
      </div>
    </div>
  );
}

function ThinkingDots() {
  return (
    <div style={{
      padding: '12px 16px', display: 'inline-flex', alignItems: 'center', gap: 8,
      color: '#64748b', fontSize: 13,
    }}>
      <div style={{
        width: 8, height: 8, background: '#2563eb', borderRadius: '50%',
        animation: 'pulse 1.2s ease-in-out infinite',
      }} />
      Agent 思考中...
      <style jsx>{`
        @keyframes pulse {
          0%, 100% { opacity: 0.3; }
          50% { opacity: 1; }
        }
      `}</style>
    </div>
  );
}

function Bubble({ msg, onClickOption }: { msg: ChatMessage; onClickOption: (opt: string) => void }) {
  const isUser = msg.role === 'user';
  return (
    <div style={{ margin: '14px 0', display: 'flex', flexDirection: isUser ? 'row-reverse' : 'row' }}>
      <div style={{
        maxWidth: '85%',
        padding: '12px 16px',
        borderRadius: 14,
        background: isUser ? '#0f172a' : '#fff',
        color: isUser ? '#fff' : '#0f172a',
        border: isUser ? 'none' : '1px solid #e2e8f0',
        fontSize: 14,
        lineHeight: 1.6,
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
        boxShadow: isUser ? 'none' : '0 1px 2px rgba(0,0,0,.04)',
      }}>
        {msg.text}

        {msg.pausedQuestion?.options && msg.pausedQuestion.options.length > 0 && (
          <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
            {msg.pausedQuestion.options.map((opt, i) => (
              <button
                key={i}
                onClick={() => onClickOption(opt)}
                style={{
                  textAlign: 'left',
                  padding: '8px 12px',
                  borderRadius: 8,
                  border: '1px solid #cbd5e1',
                  background: '#f8fafc',
                  fontSize: 13,
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                  transition: 'background .15s',
                }}
                onMouseEnter={e => (e.currentTarget.style.background = '#eff6ff')}
                onMouseLeave={e => (e.currentTarget.style.background = '#f8fafc')}
              >
                {opt}
              </button>
            ))}
          </div>
        )}

        {msg.pausedQuestion?.artifact && <ArtifactCard artifact={msg.pausedQuestion.artifact} />}
      </div>
    </div>
  );
}

function ArtifactCard({ artifact }: { artifact: { type: string; data: unknown } }) {
  return (
    <details style={{ marginTop: 10, padding: 10, background: '#f8fafc', borderRadius: 8, fontSize: 11, color: '#475569' }}>
      <summary style={{ cursor: 'pointer', fontWeight: 600 }}>📋 {artifact.type} 详情</summary>
      <pre style={{ overflow: 'auto', maxHeight: 240, margin: '8px 0 0', fontSize: 10, lineHeight: 1.5 }}>
{JSON.stringify(artifact.data, null, 2)}
      </pre>
    </details>
  );
}

function Composer({
  value, setValue, busy, paused, onSend,
}: {
  value: string; setValue: (v: string) => void; busy: boolean; paused: boolean; onSend: () => void;
}) {
  return (
    <div style={{
      padding: 14, borderTop: '1px solid #e2e8f0', background: '#fff',
    }}>
      {paused && (
        <div style={{
          fontSize: 11, color: '#1d4ed8', marginBottom: 6,
          padding: '4px 10px', background: '#eff6ff', borderRadius: 999,
          display: 'inline-block',
        }}>
          ⏸ Agent 正在等你回应（点上面选项 或 在下方写自由回答）
        </div>
      )}
      <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
        <textarea
          value={value}
          onChange={e => setValue(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              onSend();
            }
          }}
          placeholder={paused ? '回答上面的问题，或换一个方向...' : '说点什么... (Enter 发送 · Shift+Enter 换行)'}
          rows={2}
          style={{
            flex: 1, padding: 10, border: '1px solid #e2e8f0', borderRadius: 10,
            fontSize: 14, fontFamily: 'inherit', resize: 'none', outline: 'none',
            minHeight: 44,
          }}
        />
        <button
          onClick={onSend}
          disabled={!value.trim() || busy}
          style={{
            padding: '10px 18px', borderRadius: 10, border: 'none',
            background: !value.trim() || busy ? '#cbd5e1' : '#0f172a',
            color: '#fff', fontSize: 14, fontWeight: 700,
            cursor: !value.trim() || busy ? 'not-allowed' : 'pointer',
            fontFamily: 'inherit',
          }}
        >
          {busy ? '⏳' : '↑'}
        </button>
      </div>
      <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 4 }}>
        基于 GigaCoder gpt-5.5 · 单次 8-30 秒 · 关键节点会停下问你
      </div>
    </div>
  );
}

function TraceLine({ item }: { item: TraceItem }) {
  const colorMap: Record<string, string> = {
    thought: '#94a3b8',
    tool_call: '#60a5fa',
    tool_result: '#86efac',
    tool_error: '#fca5a5',
    system: '#a78bfa',
  };
  const prefixMap: Record<string, string> = {
    thought: '💭',
    tool_call: '🔧',
    tool_result: '✅',
    tool_error: '❌',
    system: 'ℹ',
  };
  return (
    <div style={{ marginBottom: 6 }}>
      <span style={{ color: '#475569', marginRight: 6 }}>{item.ts}</span>
      <span style={{ color: colorMap[item.type], marginRight: 6 }}>
        {prefixMap[item.type]} {item.toolName ?? item.type}
      </span>
      {item.text && (
        <div style={{ marginLeft: 22, color: '#cbd5e1', whiteSpace: 'pre-wrap', fontSize: 10, marginTop: 2 }}>
          {item.text.slice(0, 300)}{item.text.length > 300 ? '...' : ''}
        </div>
      )}
      {item.data !== undefined && (
        <details style={{ marginLeft: 22, marginTop: 2 }}>
          <summary style={{ fontSize: 9, color: '#64748b', cursor: 'pointer' }}>data</summary>
          <pre style={{ fontSize: 9, color: '#94a3b8', maxHeight: 200, overflow: 'auto', margin: '2px 0' }}>
{JSON.stringify(item.data, null, 2).slice(0, 2000)}
          </pre>
        </details>
      )}
    </div>
  );
}

// 兜底：让 Link 不报未使用
const _l = Link;
void _l;
