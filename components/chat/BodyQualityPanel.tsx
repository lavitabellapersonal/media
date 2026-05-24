'use client';

// 第 4 步 confirm_body 暂停时 UI 渲染的"质检面板"
// 二合一:违禁词命中 + critic 去 AI 味建议
//
// 交互流(Q4 = UI 标记 → agent 调):
//   1. 自动加载 banned hits + critic diffs(tRPC getBodyQualityHits)
//   2. 默认勾选规则:
//      - 所有 block 级违禁词:**必勾,UI 禁用取消**
//      - 所有 high severity critic diff:默认勾上(可取消)
//   3. 用户点"应用勾选" → tRPC requestApplyHits → 把勾选注入成 user message → agent 收到 → 循环调 apply tool
//   4. agent 改完会再 askUserToConfirm,用户在 ChatStream 那边点 OK 继续
//
// 跟 BodyQualityPanel 配合的 OK 按钮约束:
//   - 在 ChatStream 渲染 confirm_body 暂停时,若 panel 还有未勾选的 block 违禁词 → OK 按钮置灰
//   - 这块约束实际放在 ChatStream.tsx,本组件只负责 panel 内部 UI

import { useEffect, useState, useMemo } from 'react';
import { trpc } from '@/lib/trpc';

interface BannedHitView {
  id: string;
  word: string;
  severity: 'block' | 'warn';
  anchor: 'title' | 'body';
  category: string;
  index: number;
  suggestedReplacement: string;
}

interface CriticDiffView {
  id: string;
  anchor: 'title' | 'body';
  before: string;
  after: string;
  severity: 'high' | 'medium' | 'low';
  reason: string;
}

export function BodyQualityPanel({
  postId,
  sessionId,
}: {
  postId: string;
  sessionId: string;
}) {
  const hitsQ = trpc.agentChat.getBodyQualityHits.useQuery(
    { postId },
    { staleTime: 30_000 }, // 30s 内不重跑,避免点 refresh 反复扫
  );

  const [selectedBanned, setSelectedBanned] = useState<Set<string>>(new Set());
  const [selectedCritic, setSelectedCritic] = useState<Set<string>>(new Set());
  const [initialized, setInitialized] = useState(false);

  // 数据回来后:block 全勾(且不可取消),critic high 默认勾(可改)
  useEffect(() => {
    if (!hitsQ.data || initialized) return;
    const blockIds = new Set(
      hitsQ.data.bannedHits.filter((h) => h.severity === 'block').map((h) => h.id),
    );
    const allBanned = new Set(hitsQ.data.bannedHits.map((h) => h.id));
    // 默认勾选:block 全勾 + warn 不勾
    setSelectedBanned(blockIds);
    // critic high 全勾
    const highIds = new Set(
      hitsQ.data.criticDiffs.filter((d) => d.severity === 'high').map((d) => d.id),
    );
    setSelectedCritic(highIds);
    setInitialized(true);
  }, [hitsQ.data, initialized]);

  const applyM = trpc.agentChat.requestApplyHits.useMutation({
    onSuccess: () => {
      // 不用刷新 panel — agent 改完会再 askUserToConfirm,ChatPreview 自动会 invalidate
    },
    onError: (e) => alert('应用失败: ' + e.message),
  });

  const toggleBanned = (h: BannedHitView) => {
    if (h.severity === 'block') return; // block 不允许取消
    const next = new Set(selectedBanned);
    if (next.has(h.id)) next.delete(h.id);
    else next.add(h.id);
    setSelectedBanned(next);
  };
  const toggleCritic = (id: string) => {
    const next = new Set(selectedCritic);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedCritic(next);
  };

  const selectedBannedHits = useMemo<BannedHitView[]>(
    () =>
      (hitsQ.data?.bannedHits ?? []).filter((h) => selectedBanned.has(h.id)),
    [hitsQ.data, selectedBanned],
  );
  const selectedCriticDiffs = useMemo<CriticDiffView[]>(
    () =>
      (hitsQ.data?.criticDiffs ?? []).filter((d) => selectedCritic.has(d.id)),
    [hitsQ.data, selectedCritic],
  );

  const handleApply = () => {
    applyM.mutate({
      sessionId,
      bannedHits: selectedBannedHits.map((h) => ({
        anchor: h.anchor,
        before: h.word,
        after: h.suggestedReplacement || ('挺' + h.word.slice(-1)),
      })),
      criticDiffs: selectedCriticDiffs.map((d) => ({
        anchor: d.anchor,
        before: d.before,
        after: d.after,
      })),
    });
  };

  if (hitsQ.isLoading) {
    return (
      <div style={{ ...cardStyle, color: '#94a3b8', fontSize: 12 }}>
        ⏳ 跑违禁词扫描 + critic 评分(并行,约 5-15s)…
      </div>
    );
  }
  if (hitsQ.error) {
    return (
      <div style={{ ...cardStyle, color: '#991b1b', fontSize: 12 }}>
        质检加载失败: {hitsQ.error.message}
      </div>
    );
  }
  if (!hitsQ.data) return null;

  const { bannedHits, criticDiffs, summary, totalScore } = hitsQ.data;

  return (
    <div style={cardStyle}>
      {/* 顶部摘要 */}
      <div
        style={{
          display: 'flex',
          gap: 12,
          padding: '8px 12px',
          background: '#fafafa',
          borderRadius: 6,
          fontSize: 12,
          marginBottom: 12,
          flexWrap: 'wrap',
        }}
      >
        <span>
          <span style={{ color: '#9ca3af' }}>critic 分</span>{' '}
          <span style={{ fontWeight: 600, color: totalScore >= 80 ? '#15803d' : '#92400e' }}>
            {totalScore}/100
          </span>
        </span>
        <span>
          <span style={{ color: '#9ca3af' }}>违禁词</span>{' '}
          <span style={{ fontWeight: 600 }}>
            {summary.blockCount > 0 && (
              <span style={{ color: '#991b1b' }}>{summary.blockCount} block</span>
            )}
            {summary.blockCount > 0 && summary.warnCount > 0 && ' · '}
            {summary.warnCount > 0 && (
              <span style={{ color: '#92400e' }}>{summary.warnCount} warn</span>
            )}
            {summary.blockCount === 0 && summary.warnCount === 0 && (
              <span style={{ color: '#15803d' }}>0 命中 ✓</span>
            )}
          </span>
        </span>
        <span>
          <span style={{ color: '#9ca3af' }}>critic 建议</span>{' '}
          <span style={{ fontWeight: 600, color: '#0f172a' }}>{criticDiffs.length} 条</span>
        </span>
      </div>

      {/* 违禁词区 */}
      {bannedHits.length > 0 && (
        <Section title={`🚫 违禁词命中(${summary.blockCount} block 必改 · ${summary.warnCount} warn 可选)`}>
          {bannedHits.map((h) => {
            const isBlock = h.severity === 'block';
            const checked = selectedBanned.has(h.id);
            return (
              <label
                key={h.id}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 8,
                  padding: '6px 8px',
                  cursor: isBlock ? 'default' : 'pointer',
                  borderRadius: 6,
                  background: checked ? '#fef2f2' : 'transparent',
                }}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={isBlock}
                  onChange={() => toggleBanned(h)}
                  style={{ marginTop: 2 }}
                />
                <div style={{ flex: 1, fontSize: 12, lineHeight: 1.5 }}>
                  <div>
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 700,
                        padding: '1px 6px',
                        borderRadius: 3,
                        background: isBlock ? '#fee2e2' : '#fef3c7',
                        color: isBlock ? '#991b1b' : '#92400e',
                        marginRight: 6,
                      }}
                    >
                      {h.severity}
                    </span>
                    <span style={{ fontWeight: 600, color: '#0f172a' }}>"{h.word}"</span>
                    <span style={{ color: '#9ca3af', marginLeft: 6 }}>
                      在{h.anchor === 'title' ? '标题' : '正文'} · {h.category}
                    </span>
                    {isBlock && (
                      <span style={{ color: '#991b1b', marginLeft: 6, fontSize: 11 }}>
                        必勾
                      </span>
                    )}
                  </div>
                  <div style={{ color: '#475569', marginTop: 2 }}>
                    → 建议替换: <strong>"{h.suggestedReplacement || '(LLM 没出)'}"</strong>
                  </div>
                </div>
              </label>
            );
          })}
        </Section>
      )}

      {/* critic 区 */}
      {criticDiffs.length > 0 && (
        <Section title={`🤖 去 AI 味建议(${criticDiffs.length} 条 · default 勾 high)`}>
          {criticDiffs.map((d) => {
            const checked = selectedCritic.has(d.id);
            const sevColor =
              d.severity === 'high' ? '#7c2d12' : d.severity === 'medium' ? '#92400e' : '#475569';
            const sevBg =
              d.severity === 'high' ? '#fed7aa' : d.severity === 'medium' ? '#fef3c7' : '#e2e8f0';
            return (
              <label
                key={d.id}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 8,
                  padding: '6px 8px',
                  cursor: 'pointer',
                  borderRadius: 6,
                  background: checked ? '#f0fdf4' : 'transparent',
                }}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleCritic(d.id)}
                  style={{ marginTop: 2 }}
                />
                <div style={{ flex: 1, fontSize: 12, lineHeight: 1.5 }}>
                  <div>
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 700,
                        padding: '1px 6px',
                        borderRadius: 3,
                        background: sevBg,
                        color: sevColor,
                        marginRight: 6,
                      }}
                    >
                      {d.severity}
                    </span>
                    <span style={{ color: '#9ca3af' }}>在{d.anchor === 'title' ? '标题' : '正文'}</span>
                    {d.reason && (
                      <span style={{ color: '#64748b', marginLeft: 6, fontSize: 11 }}>
                        · {d.reason.slice(0, 40)}
                      </span>
                    )}
                  </div>
                  <div
                    style={{
                      marginTop: 4,
                      padding: '6px 8px',
                      background: '#fafafa',
                      borderRadius: 4,
                      fontSize: 11,
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word',
                      lineHeight: 1.5,
                    }}
                  >
                    <div style={{ color: '#dc2626', textDecoration: 'line-through' }}>
                      {d.before.slice(0, 100)}
                    </div>
                    <div style={{ color: '#15803d', marginTop: 2 }}>
                      ↳ {d.after.slice(0, 100)}
                    </div>
                  </div>
                </div>
              </label>
            );
          })}
        </Section>
      )}

      {bannedHits.length === 0 && criticDiffs.length === 0 && (
        <div style={{ padding: 24, textAlign: 'center', color: '#15803d', fontSize: 13 }}>
          ✓ 没有违禁词命中,critic 也没建议改的地方 — 可以直接说 OK
        </div>
      )}

      {/* 应用按钮 */}
      {(bannedHits.length > 0 || criticDiffs.length > 0) && (
        <div
          style={{
            display: 'flex',
            gap: 8,
            marginTop: 12,
            padding: '10px 0 0',
            borderTop: '1px solid #f3f4f6',
            alignItems: 'center',
          }}
        >
          <button
            onClick={handleApply}
            disabled={
              applyM.isPending ||
              (selectedBannedHits.length === 0 && selectedCriticDiffs.length === 0)
            }
            style={{
              padding: '8px 14px',
              fontSize: 13,
              fontWeight: 600,
              background: applyM.isPending ? '#cbd5e1' : '#0f172a',
              color: '#fff',
              border: 'none',
              borderRadius: 8,
              cursor:
                applyM.isPending ||
                (selectedBannedHits.length === 0 && selectedCriticDiffs.length === 0)
                  ? 'not-allowed'
                  : 'pointer',
              fontFamily: 'inherit',
            }}
          >
            {applyM.isPending
              ? '⏳ 已注入,等 agent 改…'
              : `应用 ${selectedBannedHits.length + selectedCriticDiffs.length} 项 → agent 改正文`}
          </button>
          <span style={{ fontSize: 11, color: '#9ca3af', flex: 1 }}>
            {applyM.isSuccess
              ? '✓ 已发给 agent,它会循环调 applyBannedReplace + applyCriticDiff,改完会再问你'
              : 'agent 收到后循环调 apply tool,改完再 askUserToConfirm 让你看新版本'}
          </span>
        </div>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 10 }}>
      <div
        style={{
          fontSize: 11,
          fontWeight: 700,
          color: '#475569',
          marginBottom: 6,
          textTransform: 'uppercase',
          letterSpacing: 0.3,
        }}
      >
        {title}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>{children}</div>
    </div>
  );
}

const cardStyle: React.CSSProperties = {
  border: '1px solid #e5e7eb',
  borderRadius: 10,
  padding: 12,
  background: '#fff',
};

/** 给 ChatStream 用:判断 panel 是否还有未勾选 block 违禁词(决定 OK 按钮是否置灰) */
export function hasUncheckedBlockBanned(
  bannedHits: BannedHitView[],
  selectedIds: Set<string>,
): boolean {
  return bannedHits.some((h) => h.severity === 'block' && !selectedIds.has(h.id));
}
