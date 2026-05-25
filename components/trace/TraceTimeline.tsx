// 2026-05-25 v3 Phase B 件套 ② · Trace Viewer 通用 step 时间线组件
//
// 双用途:
//   - mode='historical' · 渲染 DB 里的 AgentStep[] (trace viewer 用)
//   - mode='live' · 渲染 SSE event stream 转出来的 step (件套 ③ admin-debug 实时模式)
//
// 设计:
//   - 不知道数据从哪来,只接收统一的 TraceStepLike[]
//   - 7 种 type 各自颜色/图标 + JSON 折叠展开
//   - user_input 检测 parts 数组(件套 ① multimodal 落地后),image 部分显示缩略图

'use client';

import { useState } from 'react';

// ============================================================
// 统一类型 · DB 行 / SSE event 都映射到这个
// ============================================================
export interface TraceStepLike {
  /** 排序键 · DB 用 index, SSE 用接收顺序 */
  key: string | number;
  /** AgentStep.type 7 种或 SSE 事件类型 */
  type:
    | 'thought'
    | 'tool_call'
    | 'tool_result'
    | 'tool_error'
    | 'user_input'
    | 'assistant_text'
    | 'paused_for_user'
    | 'step_change'
    | 'error'
    | 'text_delta'
    | string;
  toolName?: string | null;
  /** 文本内容 · 优先取这个展示 */
  text?: string | null;
  /** 任意 JSON · 折叠详情展示 */
  data?: unknown;
  /** 错误 */
  errorMsg?: string | null;
  /** 性能 */
  tokens?: number | null;
  ms?: number | null;
  /** 时间戳 · 可选 */
  createdAt?: Date | string | null;
  /** 件套 ① · user_input 的 multimodal parts(可选) */
  parts?: Array<{ kind: 'text' | 'image'; text?: string; dataUrl?: string; mime?: string; filename?: string }>;
}

const TYPE_COLOR: Record<string, string> = {
  thought: '#94a3b8',
  tool_call: '#60a5fa',
  tool_result: '#86efac',
  tool_error: '#fca5a5',
  error: '#fca5a5',
  user_input: '#fbbf24',
  assistant_text: '#e2e8f0',
  paused_for_user: '#c084fc',
  step_change: '#a78bfa',
  text_delta: '#cbd5e1',
};

const TYPE_ICON: Record<string, string> = {
  thought: '💭',
  tool_call: '🔧',
  tool_result: '✅',
  tool_error: '❌',
  error: '⚠️',
  user_input: '👤',
  assistant_text: '🤖',
  paused_for_user: '⏸',
  step_change: '➡️',
  text_delta: '✏️',
};

function fmtTime(d?: Date | string | null): string {
  if (!d) return '';
  const dt = typeof d === 'string' ? new Date(d) : d;
  return dt.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function fmtMs(ms?: number | null): string {
  if (!ms) return '';
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

// ============================================================
// 单个 step 行
// ============================================================
function TraceLine({ step }: { step: TraceStepLike }) {
  const [open, setOpen] = useState(false);
  const color = TYPE_COLOR[step.type] ?? '#94a3b8';
  const icon = TYPE_ICON[step.type] ?? '•';
  const ts = fmtTime(step.createdAt);

  return (
    <div style={{
      marginBottom: 8,
      padding: '6px 10px',
      borderLeft: `3px solid ${color}`,
      background: '#fafafa',
      fontSize: 12,
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <span style={{ color: '#94a3b8', fontSize: 10 }}>{ts}</span>
        <span style={{ color, fontWeight: 600 }}>
          {icon} {step.toolName ?? step.type}
        </span>
        {step.tokens ? (
          <span style={{ color: '#64748b', fontSize: 10 }}>{step.tokens} tok</span>
        ) : null}
        {step.ms ? (
          <span style={{ color: '#64748b', fontSize: 10 }}>{fmtMs(step.ms)}</span>
        ) : null}
      </div>

      {/* 错误信息(高优先级) */}
      {step.errorMsg && (
        <div style={{
          marginTop: 4, color: '#b91c1c', fontSize: 11, whiteSpace: 'pre-wrap',
          background: '#fef2f2', padding: 4, borderRadius: 4,
        }}>
          {step.errorMsg}
        </div>
      )}

      {/* user_input 的 multimodal parts(件套 ① 落地后) */}
      {step.parts && step.parts.length > 0 && (
        <div style={{ marginTop: 4, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {step.parts.map((p, i) => {
            if (p.kind === 'image' && p.dataUrl) {
              return (
                <div key={i} style={{ display: 'inline-block' }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={p.dataUrl}
                    alt={p.filename ?? `image-${i}`}
                    style={{ maxWidth: 120, maxHeight: 90, border: '1px solid #e2e8f0', borderRadius: 4 }}
                  />
                </div>
              );
            }
            return (
              <div key={i} style={{ fontSize: 11, color: '#475569', whiteSpace: 'pre-wrap' }}>
                {p.text ?? ''}
              </div>
            );
          })}
        </div>
      )}

      {/* 文本内容(优先于 data JSON) */}
      {step.text && (
        <div style={{
          marginTop: 4, color: '#1e293b', fontSize: 12, whiteSpace: 'pre-wrap',
          lineHeight: 1.5,
        }}>
          {step.text.length > 600 && !open
            ? step.text.slice(0, 600) + '...'
            : step.text}
          {step.text.length > 600 && (
            <button
              onClick={() => setOpen(o => !o)}
              style={{
                marginLeft: 6, fontSize: 10, color: '#3b82f6', background: 'none',
                border: 'none', cursor: 'pointer', padding: 0,
              }}
            >
              {open ? '收起' : '展开'}
            </button>
          )}
        </div>
      )}

      {/* 结构化数据(JSON) */}
      {step.data !== undefined && step.data !== null && (
        <details style={{ marginTop: 4 }}>
          <summary style={{ fontSize: 10, color: '#64748b', cursor: 'pointer' }}>
            data {typeof step.data === 'object' && step.data !== null ? `(${Object.keys(step.data).length} keys)` : ''}
          </summary>
          <pre style={{
            fontSize: 10, color: '#475569', background: '#f8fafc', padding: 6,
            borderRadius: 4, maxHeight: 300, overflow: 'auto', margin: '4px 0 0',
          }}>
{JSON.stringify(step.data, null, 2).slice(0, 5000)}
          </pre>
        </details>
      )}
    </div>
  );
}

// ============================================================
// 时间线(主组件)
// ============================================================
export function TraceTimeline({
  steps,
  emptyMessage = '暂无步骤',
}: {
  steps: TraceStepLike[];
  emptyMessage?: string;
}) {
  if (steps.length === 0) {
    return (
      <div style={{
        padding: 40, textAlign: 'center', color: '#94a3b8', fontSize: 13,
      }}>
        {emptyMessage}
      </div>
    );
  }

  return (
    <div>
      {steps.map((s) => (
        <TraceLine key={s.key} step={s} />
      ))}
    </div>
  );
}

// ============================================================
// 转换辅助 · DB AgentStep → TraceStepLike
// ============================================================
export function stepsToTraceItems(
  steps: Array<{
    id: string;
    index: number;
    type: string;
    toolName?: string | null;
    input?: unknown;
    output?: unknown;
    tokens?: number | null;
    ms?: number | null;
    errorMsg?: string | null;
    createdAt: Date | string;
  }>,
): TraceStepLike[] {
  return steps.map((s): TraceStepLike => {
    // 取 text 字段(优先 output.text → input.text → 通用文本)
    const out = (s.output as Record<string, unknown> | null) ?? null;
    const inp = (s.input as Record<string, unknown> | null) ?? null;
    let text: string | null = null;
    let parts: TraceStepLike['parts'] | undefined;
    let data: unknown = undefined;

    if (s.type === 'user_input' || s.type === 'assistant_text' || s.type === 'thought') {
      text =
        (typeof out?.text === 'string' ? out.text : null) ??
        (typeof inp?.text === 'string' ? inp.text : null);
      // user_input 件套 ① 的 multimodal parts
      if (Array.isArray(out?.parts)) {
        parts = out.parts as TraceStepLike['parts'];
      } else if (Array.isArray(inp?.parts)) {
        parts = inp.parts as TraceStepLike['parts'];
      }
    } else if (s.type === 'tool_call') {
      data = inp;
    } else if (s.type === 'tool_result') {
      data = out;
    } else if (s.type === 'error' || s.type === 'tool_error') {
      data = out ?? inp;
    } else {
      data = out ?? inp;
    }

    return {
      key: s.id,
      type: s.type,
      toolName: s.toolName,
      text,
      data,
      parts,
      errorMsg: s.errorMsg,
      tokens: s.tokens,
      ms: s.ms,
      createdAt: s.createdAt,
    };
  });
}
