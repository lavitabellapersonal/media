'use client';

import { useState } from 'react';
import { trpc } from '@/lib/trpc';

interface DiffItem {
  id: string;
  anchor: string;
  before: string;
  after: string;
  reason: string;
  severity: 'must' | 'nice-to-have';
}

export function CriticAdvisor({ postId }: { postId: string }) {
  const utils = trpc.useUtils();
  const [result, setResult] = useState<{ totalScore: number; diffSuggestions: DiffItem[] } | null>(null);
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const [applying, setApplying] = useState<string | null>(null);

  const diagnoseM = trpc.ai.diagnose.useMutation({
    onSuccess: (data) => {
      setResult(data);
      setDismissed(new Set());
    },
    onError: (e) => alert(`诊断失败：${e.message}`),
  });

  const applyM = trpc.posts.applyDiff.useMutation({
    onSuccess: async () => {
      await utils.posts.get.invalidate({ id: postId });
      setApplying(null);
    },
    onError: (e) => {
      alert(`应用失败：${e.message}`);
      setApplying(null);
    },
  });

  const remaining = result?.diffSuggestions.filter(d => !dismissed.has(d.id)) ?? [];

  return (
    <section style={wrap}>
      <div style={header}>
        <div>
          <div style={{ fontSize: 14, fontWeight: 700 }}>🧐 去 AI 味诊断</div>
          <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
            AI 对标题/正文/标签打分并给可执行改写，逐条决定接受或忽略
          </div>
        </div>
        <button
          style={btnPrimary}
          onClick={() => diagnoseM.mutate({ postId })}
          disabled={diagnoseM.isPending}
        >
          {diagnoseM.isPending ? '诊断中...（30-60 秒）' : result ? '🔄 重新诊断' : '🔍 开始诊断'}
        </button>
      </div>

      {!result && !diagnoseM.isPending && (
        <div style={{ padding: 12, fontSize: 13, color: '#64748b' }}>
          点「开始诊断」让 AI 对当前内容打分并给具体改写建议。
        </div>
      )}

      {result && (
        <>
          <div style={scoreBar(result.totalScore)}>
            <span style={{ fontSize: 32, fontWeight: 800 }}>{result.totalScore}</span>
            <span style={{ fontSize: 14, color: '#64748b' }}>/ 100</span>
            <span style={{ fontSize: 12, color: '#94a3b8', marginLeft: 12 }}>
              {result.totalScore >= 85 ? '✅ 可发布' : result.totalScore >= 70 ? '⚠️ 建议改' : '❌ 需重写'}
            </span>
            <div style={{ flex: 1 }} />
            <span style={{ fontSize: 12, color: '#64748b' }}>
              {remaining.length} / {result.diffSuggestions.length} 条建议待处理
            </span>
          </div>

          {remaining.length === 0 && (
            <div style={{ padding: 16, fontSize: 13, color: '#16a34a', textAlign: 'center' }}>
              ✅ 所有建议已处理
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {remaining.map(d => (
              <div key={d.id} style={diffCard(d.severity)}>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 8 }}>
                  <span style={severityBadge(d.severity)}>
                    {d.severity === 'must' ? '必改' : '建议'}
                  </span>
                  <span style={{ fontSize: 11, color: '#64748b' }}>{d.anchor}</span>
                  <div style={{ flex: 1 }} />
                </div>
                <div style={{ fontSize: 12, color: '#334155', marginBottom: 6 }}>
                  💡 {d.reason}
                </div>
                <div style={diffRow('#fef2f2', '#dc2626')}>
                  <span style={diffLabel('#dc2626')}>改前</span>
                  <div style={diffContent}>{d.before}</div>
                </div>
                <div style={diffRow('#f0fdf4', '#16a34a')}>
                  <span style={diffLabel('#16a34a')}>改后</span>
                  <div style={diffContent}>{d.after}</div>
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 8, justifyContent: 'flex-end' }}>
                  <button
                    style={btnGhost}
                    onClick={() => setDismissed(prev => new Set([...prev, d.id]))}
                    disabled={applying === d.id}
                  >
                    ✗ 忽略
                  </button>
                  <button
                    style={btnAccept}
                    onClick={() => {
                      setApplying(d.id);
                      applyM.mutate(
                        {
                          postId,
                          anchor: (d.anchor === 'title' ? 'title' : 'body'),
                          before: d.before,
                          after: d.after,
                        },
                        {
                          onSuccess: () => {
                            setDismissed(prev => new Set([...prev, d.id]));
                          },
                        },
                      );
                    }}
                    disabled={applying === d.id || applyM.isPending}
                  >
                    {applying === d.id ? '应用中...' : '✓ 接受'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

const wrap: React.CSSProperties = {
  background: '#fff',
  border: '1px solid #e2e8f0',
  borderRadius: 12,
  padding: 16,
  marginBottom: 16,
};
const header: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 12,
  marginBottom: 12,
};
function scoreBar(n: number): React.CSSProperties {
  const color = n >= 85 ? '#16a34a' : n >= 70 ? '#d97706' : '#dc2626';
  return {
    display: 'flex',
    alignItems: 'baseline',
    gap: 6,
    padding: 14,
    borderRadius: 10,
    background: `${color}10`,
    border: `1px solid ${color}30`,
    color,
    marginBottom: 14,
  };
}
function diffCard(severity: 'must' | 'nice-to-have'): React.CSSProperties {
  const color = severity === 'must' ? '#dc2626' : '#0ea5e9';
  return {
    padding: 12,
    borderRadius: 10,
    border: `1px solid ${color}30`,
    background: '#fff',
  };
}
function severityBadge(s: 'must' | 'nice-to-have'): React.CSSProperties {
  const color = s === 'must' ? '#dc2626' : '#0ea5e9';
  return {
    fontSize: 11,
    padding: '2px 8px',
    borderRadius: 999,
    background: `${color}15`,
    color,
    fontWeight: 700,
  };
}
function diffRow(bg: string, color: string): React.CSSProperties {
  return {
    display: 'flex',
    gap: 8,
    padding: 8,
    borderRadius: 6,
    background: bg,
    marginBottom: 4,
    borderLeft: `3px solid ${color}`,
  };
}
function diffLabel(color: string): React.CSSProperties {
  return {
    fontSize: 10,
    fontWeight: 700,
    color,
    flexShrink: 0,
    paddingTop: 2,
  };
}
const diffContent: React.CSSProperties = {
  fontSize: 13,
  color: '#334155',
  lineHeight: 1.6,
  whiteSpace: 'pre-wrap',
};
const btnPrimary: React.CSSProperties = {
  padding: '8px 14px',
  borderRadius: 8,
  border: 'none',
  background: '#0f172a',
  color: '#fff',
  fontSize: 13,
  fontWeight: 600,
  cursor: 'pointer',
  fontFamily: 'inherit',
};
const btnGhost: React.CSSProperties = {
  padding: '6px 12px',
  borderRadius: 6,
  border: '1px solid #e2e8f0',
  background: '#fff',
  fontSize: 12,
  cursor: 'pointer',
  fontFamily: 'inherit',
  color: '#64748b',
};
const btnAccept: React.CSSProperties = {
  ...btnGhost,
  background: '#16a34a',
  color: '#fff',
  border: 'none',
  fontWeight: 600,
};
