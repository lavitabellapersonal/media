'use client';

import { useMemo, useState } from 'react';
import { trpc } from '@/lib/trpc';

type OCRRow = {
  title?: string;
  publishedAt?: string;
  impressions?: number;
  views?: number;
  coverCtr?: number;
  likes?: number;
  comments?: number;
  saves?: number;
  follows?: number;
  shares?: number;
  avgWatchSeconds?: number;
};

interface PostLite {
  id: string;
  title: string;
}

/** 非常粗略的相似度：返回 [0,1]，按共同 2-gram 比例 */
function titleSimilarity(a: string, b: string): number {
  if (!a || !b) return 0;
  if (a === b) return 1;
  if (a.includes(b) || b.includes(a)) return 0.9;
  const bigrams = (s: string) => {
    const out = new Set<string>();
    for (let i = 0; i < s.length - 1; i++) out.add(s.slice(i, i + 2));
    return out;
  };
  const A = bigrams(a);
  const B = bigrams(b);
  if (A.size === 0 || B.size === 0) return 0;
  let hit = 0;
  for (const g of A) if (B.has(g)) hit++;
  return hit / Math.max(A.size, B.size);
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

export function OcrBatchImport({
  posts,
  onDone,
}: {
  posts: PostLite[];
  onDone?: () => void;
}) {
  const utils = trpc.useUtils();
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<OCRRow[]>([]);
  const [mapping, setMapping] = useState<Record<number, string>>({}); // rowIndex → postId
  const [accepted, setAccepted] = useState<Set<number>>(new Set());
  const [err, setErr] = useState<string | null>(null);
  const [progress, setProgress] = useState<string | null>(null);

  const recognize = trpc.posts.recognizeMetrics.useMutation();
  const upsert = trpc.posts.upsertMetrics.useMutation();
  const genInsight = trpc.insights.generate.useMutation();

  const onFile = async (file: File) => {
    setErr(null);
    setProgress('🤖 识别中...（20-60 秒）');
    setRows([]);
    setMapping({});
    setAccepted(new Set());
    try {
      const b64 = await fileToBase64(file);
      const res = await recognize.mutateAsync({ imageBase64: b64 });
      setRows(res.rows);
      // 自动映射
      const map: Record<number, string> = {};
      const acc = new Set<number>();
      res.rows.forEach((r, i) => {
        if (!r.title) return;
        let best: { id: string; score: number } | null = null;
        for (const p of posts) {
          const s = titleSimilarity(r.title!, p.title);
          if (!best || s > best.score) best = { id: p.id, score: s };
        }
        if (best && best.score >= 0.4) {
          map[i] = best.id;
          acc.add(i);
        }
      });
      setMapping(map);
      setAccepted(acc);
      setProgress(`✅ 识别出 ${res.rows.length} 行，自动匹配 ${acc.size} 条`);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
      setProgress(null);
    }
  };

  const applyAll = async () => {
    setErr(null);
    const toApply = Array.from(accepted).filter(i => mapping[i]);
    if (toApply.length === 0) {
      setErr('没有选中任何行');
      return;
    }
    setProgress(`⏳ 批量写入 ${toApply.length} 条...`);
    try {
      for (const i of toApply) {
        const r = rows[i];
        const postId = mapping[i];
        await upsert.mutateAsync({
          postId,
          impressions: r.impressions,
          views: r.views,
          coverCtr: r.coverCtr,
          likes: r.likes,
          comments: r.comments,
          saves: r.saves,
          follows: r.follows,
          shares: r.shares,
          avgWatchSeconds: r.avgWatchSeconds,
          source: 'ocr',
        });
      }
      setProgress(`✅ 已写入 ${toApply.length} 条，刷新 AI 建议中...`);
      void utils.posts.list.invalidate();
      try {
        await genInsight.mutateAsync();
        setProgress(`✅ 完成：${toApply.length} 条指标 + AI 建议已更新`);
      } catch {
        setProgress(`✅ ${toApply.length} 条已写入（AI 建议刷新失败，可在顶部手动点）`);
      }
      onDone?.();
      // 保留 open，清空本次数据，允许继续下一张
      setRows([]);
      setMapping({});
      setAccepted(new Set());
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
      setProgress(null);
    }
  };

  const canApply = useMemo(
    () => Array.from(accepted).some(i => mapping[i]),
    [accepted, mapping],
  );

  if (!open) {
    return (
      <button style={btnSecondary} onClick={() => setOpen(true)}>
        📋 批量 OCR 识别截图
      </button>
    );
  }

  return (
    <section style={{
      background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12,
      padding: 16, marginBottom: 16,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: 10 }}>
        <div style={{ fontSize: 14, fontWeight: 700 }}>📋 批量 OCR 识别</div>
        <button
          style={{ marginLeft: 'auto', ...btnSecondary, padding: '4px 10px', fontSize: 12 }}
          onClick={() => { setOpen(false); setRows([]); setErr(null); setProgress(null); }}
        >收起</button>
      </div>

      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 10 }}>
        <input
          type="file"
          accept="image/*"
          onChange={e => {
            const f = e.target.files?.[0];
            if (f) void onFile(f);
          }}
          disabled={recognize.isPending}
        />
        <span style={{ fontSize: 12, color: '#64748b' }}>
          上传小红书「创作服务平台 → 笔记数据」截图
        </span>
      </div>

      {err && (
        <div style={{ padding: 8, background: '#fef2f2', color: '#b91c1c', borderRadius: 6, fontSize: 12, marginBottom: 10 }}>
          ❌ {err}
        </div>
      )}
      {progress && (
        <div style={{ padding: 8, background: '#ecfdf5', color: '#166534', borderRadius: 6, fontSize: 12, marginBottom: 10 }}>
          {progress}
        </div>
      )}

      {rows.length > 0 && (
        <>
          <div style={{ overflowX: 'auto', marginBottom: 10 }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                  <th style={th}>✓</th>
                  <th style={th}>识别到</th>
                  <th style={th}>→ Post</th>
                  <th style={thNum}>👀</th>
                  <th style={thNum}>▶️</th>
                  <th style={thNum}>🎯</th>
                  <th style={thNum}>❤️</th>
                  <th style={thNum}>💬</th>
                  <th style={thNum}>⭐</th>
                  <th style={thNum}>👥</th>
                  <th style={thNum}>📤</th>
                  <th style={thNum}>⏱</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={td}>
                      <input
                        type="checkbox"
                        checked={accepted.has(i)}
                        onChange={e => {
                          setAccepted(s => {
                            const n = new Set(s);
                            if (e.target.checked) n.add(i); else n.delete(i);
                            return n;
                          });
                        }}
                      />
                    </td>
                    <td style={{ ...td, maxWidth: 180 }}>
                      <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {r.title ?? <span style={{ color: '#94a3b8' }}>（无标题）</span>}
                      </div>
                      {r.publishedAt && (
                        <div style={{ fontSize: 10, color: '#94a3b8' }}>{r.publishedAt}</div>
                      )}
                    </td>
                    <td style={td}>
                      <select
                        value={mapping[i] ?? ''}
                        onChange={e => {
                          const v = e.target.value;
                          setMapping(m => ({ ...m, [i]: v }));
                          if (v) setAccepted(s => { const n = new Set(s); n.add(i); return n; });
                        }}
                        style={{ ...selectStyle, maxWidth: 220 }}
                      >
                        <option value="">-- 选择 post --</option>
                        {posts.map(p => (
                          <option key={p.id} value={p.id}>
                            {p.id} · {p.title.slice(0, 20)}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td style={tdNum}>{r.impressions ?? '-'}</td>
                    <td style={tdNum}>{r.views ?? '-'}</td>
                    <td style={tdNum}>{r.coverCtr ?? '-'}</td>
                    <td style={tdNum}>{r.likes ?? '-'}</td>
                    <td style={tdNum}>{r.comments ?? '-'}</td>
                    <td style={tdNum}>{r.saves ?? '-'}</td>
                    <td style={tdNum}>{r.follows ?? '-'}</td>
                    <td style={tdNum}>{r.shares ?? '-'}</td>
                    <td style={tdNum}>{r.avgWatchSeconds ?? '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <button
              style={{ ...btnPrimary, opacity: canApply ? 1 : 0.5 }}
              disabled={!canApply || upsert.isPending || genInsight.isPending}
              onClick={applyAll}
            >
              💾 写入选中行 ({accepted.size})
            </button>
            <span style={{ fontSize: 11, color: '#64748b' }}>
              写入后自动触发 AI 建议重算
            </span>
          </div>
        </>
      )}
    </section>
  );
}

const btnPrimary: React.CSSProperties = {
  padding: '8px 16px', borderRadius: 8, border: 'none',
  background: '#0f172a', color: '#fff', fontSize: 13, fontWeight: 600,
  cursor: 'pointer', fontFamily: 'inherit',
};
const btnSecondary: React.CSSProperties = {
  padding: '8px 14px', borderRadius: 8, border: '1px solid #e2e8f0',
  background: '#fff', color: '#0f172a', fontSize: 13, fontWeight: 500,
  cursor: 'pointer', fontFamily: 'inherit',
};
const selectStyle: React.CSSProperties = {
  padding: '4px 8px', borderRadius: 6, border: '1px solid #e2e8f0',
  fontSize: 12, fontFamily: 'inherit', maxWidth: '100%',
};
const th: React.CSSProperties = {
  padding: '8px', textAlign: 'left', fontSize: 11, color: '#64748b', fontWeight: 600,
};
const thNum: React.CSSProperties = { ...th, textAlign: 'right', whiteSpace: 'nowrap' };
const td: React.CSSProperties = { padding: '6px 8px', verticalAlign: 'middle', fontSize: 12 };
const tdNum: React.CSSProperties = { ...td, textAlign: 'right', fontVariantNumeric: 'tabular-nums' };
