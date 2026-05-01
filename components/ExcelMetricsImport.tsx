'use client';

import { useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { trpc } from '@/lib/trpc';

// 小红书创作平台导出列名 → PostMetrics 字段
// 实际导出有中英文两套模板；我们按关键字匹配
const COLUMN_KEYWORDS: Record<string, RegExp[]> = {
  title:           [/笔记标题/, /^标题$/, /title/i],
  publishedAt:     [/发布时间/, /publish(ed)?[\s_]*(time|at|date)/i],
  impressions:     [/曝光(量|数)?/, /impressions?/i],
  views:           [/观看(数|量|次数)?/, /views?/i, /播放量?/],
  coverCtr:        [/封面点击率/, /cover[\s_]*ctr/i, /点击率/],
  likes:           [/点赞(量|数)?/, /likes?/i],
  comments:        [/评论(量|数)?/, /comments?/i],
  saves:           [/收藏(量|数)?/, /saves?|collect/i],
  follows:         [/涨粉|新增关注|粉丝增长/, /follows?/i],
  shares:          [/分享(量|数|次数)?/, /shares?/i, /转发/],
  avgWatchSeconds: [/人均观看时长|平均观看时长/, /avg[\s_]*watch/i, /average[\s_]*watch/i],
};

type FieldKey = keyof typeof COLUMN_KEYWORDS;
const NUMERIC_FIELDS: FieldKey[] = [
  'impressions', 'views', 'coverCtr', 'likes', 'comments',
  'saves', 'follows', 'shares', 'avgWatchSeconds',
];

interface ParsedRow {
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
  /** 原始行（给 debug） */
  raw: Record<string, unknown>;
}

interface PostLite { id: string; title: string; }

function titleSimilarity(a: string, b: string): number {
  if (!a || !b) return 0;
  if (a === b) return 1;
  if (a.includes(b) || b.includes(a)) return 0.9;
  const bigrams = (s: string) => {
    const out = new Set<string>();
    for (let i = 0; i < s.length - 1; i++) out.add(s.slice(i, i + 2));
    return out;
  };
  const A = bigrams(a), B = bigrams(b);
  if (A.size === 0 || B.size === 0) return 0;
  let hit = 0;
  for (const g of A) if (B.has(g)) hit++;
  return hit / Math.max(A.size, B.size);
}

/** 解析"1.2w" / "3.4k" / "12,345" / "16.7%" → number */
function parseCell(v: unknown, field?: FieldKey): number | undefined {
  if (v == null || v === '' || v === '-') return undefined;
  if (typeof v === 'number') {
    // 小红书导出把封面点击率存成小数（0.099 = 9.9%），统一展示成百分比数值
    if (field === 'coverCtr' && v > 0 && v < 1) return Math.round(v * 1000) / 10;
    return v;
  }
  const s = String(v).trim().replace(/,/g, '').replace(/%/g, '');
  if (!s) return undefined;
  const mW = s.match(/^([\d.]+)\s*[wW万]$/);
  if (mW) return Math.round(parseFloat(mW[1]) * 10000);
  const mK = s.match(/^([\d.]+)\s*[kK]$/);
  if (mK) return Math.round(parseFloat(mK[1]) * 1000);
  const mS = s.match(/^([\d.]+)\s*s$/i);
  if (mS) return parseFloat(mS[1]);
  const n = Number(s);
  if (Number.isNaN(n)) return undefined;
  if (field === 'coverCtr' && n > 0 && n < 1) return Math.round(n * 1000) / 10;
  return n;
}

/** 解析中文时间「2026年04月19日13时19分49秒」→ ISO；失败则返回原值 */
function parseDate(v: unknown): string | undefined {
  if (v == null || v === '') return undefined;
  const s = String(v).trim();
  const m = s.match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})(?:\D+(\d{1,2})\D+(\d{1,2})(?:\D+(\d{1,2}))?)?/);
  if (m) {
    const [, y, mo, d, h = '0', mi = '0', se = '0'] = m;
    const dt = new Date(
      Number(y), Number(mo) - 1, Number(d),
      Number(h), Number(mi), Number(se),
    );
    if (!Number.isNaN(dt.getTime())) return dt.toISOString();
  }
  return s;
}

/** 自动从 header 推断列 → field 映射 */
function autoMap(headers: string[]): Record<FieldKey, number> {
  const out = {} as Record<FieldKey, number>;
  for (const field of Object.keys(COLUMN_KEYWORDS) as FieldKey[]) {
    const patterns = COLUMN_KEYWORDS[field];
    const idx = headers.findIndex(h => patterns.some(re => re.test(h)));
    out[field] = idx;
  }
  return out;
}

/** 多行表头自动检测：在前 5 行里找命中 COLUMN_KEYWORDS 最多的那一行当 header */
function detectHeaderRow(aoa: unknown[][]): number {
  const allPatterns = Object.values(COLUMN_KEYWORDS).flat();
  let bestIdx = 0, bestScore = -1;
  for (let i = 0; i < Math.min(5, aoa.length); i++) {
    const cells = (aoa[i] ?? []).map(x => String(x ?? '').trim());
    const uniq = new Set(cells);
    if (uniq.size <= 1) continue;   // 整行同值（banner 行）pass
    const score = cells.reduce(
      (s, c) => s + (allPatterns.some(re => re.test(c)) ? 1 : 0),
      0,
    );
    if (score > bestScore) { bestScore = score; bestIdx = i; }
  }
  return bestIdx;
}

export function ExcelMetricsImport({
  posts,
  onDone,
}: {
  posts: PostLite[];
  onDone?: () => void;
}) {
  const utils = trpc.useUtils();
  const [headers, setHeaders] = useState<string[]>([]);
  const [colMap, setColMap] = useState<Record<FieldKey, number>>({} as Record<FieldKey, number>);
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [mapping, setMapping] = useState<Record<number, string>>({});   // rowIdx → postId
  const [accepted, setAccepted] = useState<Set<number>>(new Set());
  const [err, setErr] = useState<string | null>(null);
  const [progress, setProgress] = useState<string | null>(null);

  const upsert = trpc.posts.upsertMetrics.useMutation();
  const bulkImport = trpc.posts.bulkImportMetrics.useMutation();
  const genInsight = trpc.insights.generate.useMutation();
  const genDiff = trpc.insights.generateFromDiff.useMutation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [autoCreate, setAutoCreate] = useState(true);
  const [deltaPreview, setDeltaPreview] = useState<{
    comparedTo: string | null;
    risers: { postId: string; title: string; delta: number | null; ces_today: number; ces_yesterday: number | null }[];
    fallers: { postId: string; title: string; delta: number | null; ces_today: number; ces_yesterday: number | null }[];
    newPosts: { postId: string; title: string; ces_today: number }[];
  } | null>(null);

  const onFile = async (file: File) => {
    setErr(null);
    setFileName(file.name);
    setProgress(`📄 解析 ${file.name}...`);
    setRows([]);
    setMapping({});
    setAccepted(new Set());
    setDeltaPreview(null);
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const aoa: unknown[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
      if (aoa.length < 2) {
        setErr('表格为空或没有数据行');
        setProgress(null);
        return;
      }
      const hdrIdx = detectHeaderRow(aoa);
      const hdr = (aoa[hdrIdx] as unknown[]).map(x => String(x ?? '').trim());
      setHeaders(hdr);
      const cm = autoMap(hdr);
      setColMap(cm);

      const dataRows = aoa.slice(hdrIdx + 1);
      const parsed: ParsedRow[] = dataRows
        .filter(r => r.some(c => c !== '' && c != null))
        .map(r => {
          const raw: Record<string, unknown> = {};
          hdr.forEach((h, i) => { raw[h] = r[i]; });
          const p: ParsedRow = { raw };
          if (cm.title >= 0) p.title = String(r[cm.title] ?? '').trim();
          if (cm.publishedAt >= 0) p.publishedAt = parseDate(r[cm.publishedAt]);
          for (const f of NUMERIC_FIELDS) {
            const idx = cm[f];
            if (idx >= 0) {
              const v = parseCell(r[idx], f);
              if (v !== undefined) (p as unknown as Record<string, unknown>)[f] = v;
            }
          }
          return p;
        });
      setRows(parsed);

      // 自动匹配
      const autoMapping: Record<number, string> = {};
      const auto = new Set<number>();
      parsed.forEach((pr, i) => {
        if (!pr.title) return;
        let best: { id: string; score: number } | null = null;
        for (const post of posts) {
          const s = titleSimilarity(pr.title!, post.title);
          if (!best || s > best.score) best = { id: post.id, score: s };
        }
        if (best && best.score >= 0.4) {
          autoMapping[i] = best.id;
          auto.add(i);
        }
      });
      setMapping(autoMapping);
      setAccepted(auto);
      setProgress(`✅ 解析 ${parsed.length} 行，自动匹配 ${auto.size} 条`);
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
    setProgress(`⏳ 写入 ${toApply.length} 条...`);
    try {
      for (const i of toApply) {
        const r = rows[i];
        await upsert.mutateAsync({
          postId: mapping[i],
          impressions: r.impressions,
          views: r.views,
          coverCtr: r.coverCtr,
          likes: r.likes,
          comments: r.comments,
          saves: r.saves,
          follows: r.follows,
          shares: r.shares,
          avgWatchSeconds: r.avgWatchSeconds,
          source: 'excel',
        });
      }
      void utils.posts.list.invalidate();
      try {
        await genInsight.mutateAsync();
        setProgress(`✅ 完成：${toApply.length} 条指标 + AI 建议已更新`);
      } catch {
        setProgress(`✅ ${toApply.length} 条已写入`);
      }
      onDone?.();
      setRows([]);
      setMapping({});
      setAccepted(new Set());
      setHeaders([]);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
      setProgress(null);
    }
  };

  const canApply = useMemo(
    () => Array.from(accepted).some(i => mapping[i]),
    [accepted, mapping],
  );

  /** 一键导入：服务端全自动匹配 + 未匹配则自动创建新笔记 */
  const oneClickImport = async () => {
    setErr(null);
    if (rows.length === 0) {
      setErr('还没解析到数据');
      return;
    }
    setProgress(`⚡ 一键导入 ${rows.length} 行...`);
    try {
      const res = await bulkImport.mutateAsync({
        autoCreateUnmatched: autoCreate,
        rows: rows.map(r => ({
          title: r.title,
          publishedAt: r.publishedAt,
          impressions: r.impressions,
          views: r.views,
          coverCtr: r.coverCtr,
          likes: r.likes,
          comments: r.comments,
          saves: r.saves,
          follows: r.follows,
          shares: r.shares,
          avgWatchSeconds: r.avgWatchSeconds,
        })),
      });
      void utils.posts.list.invalidate();
      let msg = `✅ 总计 ${res.total}：匹配更新 ${res.matched} 条`;
      if (res.created > 0) msg += ` · 自动新建 ${res.created} 条`;
      if (res.skipped > 0) msg += ` · 跳过 ${res.skipped}`;
      setProgress(msg + '，正在算日差 + 刷新 AI 建议...');
      try {
        const { delta } = await genDiff.mutateAsync();
        setDeltaPreview({
          comparedTo: delta.comparedTo,
          risers: delta.risers,
          fallers: delta.fallers,
          newPosts: delta.newPosts,
        });
        void utils.insights.latest.invalidate();
        void utils.insights.latestDelta.invalidate();
        setProgress(msg + (delta.comparedTo
          ? ` · 💡 已对比 ${delta.comparedTo} → 今日 AI 建议已生成`
          : ' · 首次导入，AI 建议已生成（明天再导入可看日差）'));
      } catch (e) {
        setProgress(msg + ` · ⚠️ 日差分析失败：${e instanceof Error ? e.message : '未知'}`);
      }
      onDone?.();
      setRows([]); setMapping({}); setAccepted(new Set()); setHeaders([]);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
      setProgress(null);
    }
  };

  const hasData = rows.length > 0;
  const isBusy = bulkImport.isPending || genDiff.isPending;

  return (
    <section style={{
      background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12,
      padding: 20, marginBottom: 16,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: 14 }}>
        <div>
          <div style={{ fontSize: 16, fontWeight: 800 }}>📄 每日数据导入</div>
          <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
            从小红书创作平台「数据中心」导出 .xlsx，一键入库 + 对比昨日 + 刷新 AI 建议
          </div>
        </div>
        {(fileName || hasData || err) && (
          <button
            style={{ marginLeft: 'auto', ...btnSecondary, padding: '6px 12px', fontSize: 12 }}
            onClick={() => {
              setRows([]); setHeaders([]); setErr(null); setProgress(null);
              setMapping({}); setAccepted(new Set()); setFileName(null);
              setDeltaPreview(null);
              if (fileInputRef.current) fileInputRef.current.value = '';
            }}
          >重新选择</button>
        )}
      </div>

      {/* 🎯 主入口：大 dropzone 或 导入控制区 */}
      {!hasData && !isBusy && (
        <div
          onClick={() => fileInputRef.current?.click()}
          onDragOver={e => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={e => {
            e.preventDefault();
            setDragOver(false);
            const f = e.dataTransfer.files?.[0];
            if (f) void onFile(f);
          }}
          style={{
            border: `2px dashed ${dragOver ? '#2563eb' : '#cbd5e1'}`,
            borderRadius: 12,
            padding: '32px 20px',
            textAlign: 'center',
            cursor: 'pointer',
            background: dragOver ? '#eff6ff' : '#f8fafc',
            transition: 'all 0.15s',
          }}
        >
          <div style={{ fontSize: 48, lineHeight: 1, marginBottom: 12 }}>📥</div>
          <div style={{ fontSize: 16, fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>
            点击选择 xlsx / csv 文件
          </div>
          <div style={{ fontSize: 13, color: '#64748b' }}>
            或拖拽文件到此处
          </div>
          {fileName && !hasData && !err && (
            <div style={{ fontSize: 12, color: '#2563eb', marginTop: 10 }}>
              📄 {fileName}
            </div>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={e => {
              const f = e.target.files?.[0];
              if (f) void onFile(f);
            }}
            style={{ display: 'none' }}
          />
        </div>
      )}

      {err && (
        <div style={{
          padding: '10px 14px', marginTop: 12,
          background: '#fef2f2', color: '#b91c1c',
          border: '1px solid #fecaca', borderRadius: 8,
          fontSize: 13, display: 'flex', alignItems: 'center', gap: 8,
        }}>
          <span style={{ fontSize: 16 }}>❌</span>
          <span style={{ flex: 1 }}>{err}</span>
        </div>
      )}
      {progress && !err && (
        <div style={{
          padding: '10px 14px', marginTop: 12,
          background: '#ecfdf5', color: '#166534',
          border: '1px solid #86efac', borderRadius: 8,
          fontSize: 13,
        }}>
          {progress}
        </div>
      )}

      {deltaPreview && (
        <div style={{ padding: 12, background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, marginBottom: 12, fontSize: 12 }}>
          <div style={{ fontWeight: 700, marginBottom: 8 }}>
            📈 日差预览
            {deltaPreview.comparedTo ? ` · 今日 vs ${deltaPreview.comparedTo}` : '（首次导入，无对比）'}
          </div>
          {deltaPreview.risers.length > 0 && (
            <div style={{ marginBottom: 6 }}>
              <span style={{ color: '#166534', fontWeight: 600 }}>↑ 涨幅 TOP：</span>
              {deltaPreview.risers.map(r => (
                <span key={r.postId} style={{ marginLeft: 8 }}>
                  {r.postId} CES {r.ces_yesterday}→{r.ces_today}
                  <span style={{ color: '#166534', fontWeight: 600 }}> (+{r.delta})</span>
                </span>
              ))}
            </div>
          )}
          {deltaPreview.fallers.length > 0 && (
            <div style={{ marginBottom: 6 }}>
              <span style={{ color: '#b91c1c', fontWeight: 600 }}>↓ 跌幅 TOP：</span>
              {deltaPreview.fallers.map(r => (
                <span key={r.postId} style={{ marginLeft: 8 }}>
                  {r.postId} CES {r.ces_yesterday}→{r.ces_today}
                  <span style={{ color: '#b91c1c', fontWeight: 600 }}> ({r.delta})</span>
                </span>
              ))}
            </div>
          )}
          {deltaPreview.newPosts.length > 0 && (
            <div>
              <span style={{ color: '#2563eb', fontWeight: 600 }}>🆕 今日新增：</span>
              {deltaPreview.newPosts.map(r => (
                <span key={r.postId} style={{ marginLeft: 8 }}>
                  {r.postId} 《{r.title.slice(0, 14)}》 首日 CES {r.ces_today}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {headers.length > 0 && (
        <details style={{ marginBottom: 12, fontSize: 12 }}>
          <summary style={{ cursor: 'pointer', color: '#64748b' }}>
            🔧 列映射（已自动识别，点开可调整）
          </summary>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 6, marginTop: 8 }}>
            {(Object.keys(COLUMN_KEYWORDS) as FieldKey[]).map(field => (
              <label key={field} style={{ fontSize: 12 }}>
                <div style={{ color: '#64748b' }}>{field}</div>
                <select
                  value={colMap[field] ?? -1}
                  onChange={e => setColMap(m => ({ ...m, [field]: Number(e.target.value) }))}
                  style={selectStyle}
                >
                  <option value={-1}>— 不导入 —</option>
                  {headers.map((h, i) => (
                    <option key={i} value={i}>{h}</option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        </details>
      )}

      {hasData && (
        <>
          {/* 🚀 一键导入控制面板 */}
          <div style={{
            padding: 16, marginBottom: 14,
            background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
            color: '#fff',
            borderRadius: 12,
            boxShadow: '0 4px 12px rgba(15,23,42,0.15)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: 200 }}>
                <div style={{ fontSize: 16, fontWeight: 800 }}>
                  ⚡ {fileName ?? 'Excel'} · 共 {rows.length} 行
                </div>
                <div style={{ fontSize: 12, color: '#cbd5e1', marginTop: 4 }}>
                  服务端按标题匹配 → 写入指标 → 保存快照 → 对比昨日 → 刷新 AI 建议
                </div>
              </div>
              <button
                style={{
                  padding: '12px 28px', borderRadius: 10, border: 'none',
                  background: isBusy ? '#475569' : '#2563eb',
                  color: '#fff', fontSize: 15, fontWeight: 800,
                  cursor: isBusy ? 'wait' : 'pointer', fontFamily: 'inherit',
                  boxShadow: isBusy ? 'none' : '0 2px 8px rgba(37,99,235,0.4)',
                  minWidth: 160,
                }}
                disabled={isBusy}
                onClick={oneClickImport}
              >
                {bulkImport.isPending ? '⏳ 导入中...' : genDiff.isPending ? '🤖 分析中...' : `⚡ 一键导入`}
              </button>
            </div>
            <label style={{
              display: 'flex', alignItems: 'center', gap: 8,
              fontSize: 12, color: '#e2e8f0', marginTop: 12,
              paddingTop: 12, borderTop: '1px solid #334155',
              cursor: 'pointer',
            }}>
              <input
                type="checkbox"
                checked={autoCreate}
                onChange={e => setAutoCreate(e.target.checked)}
                style={{ cursor: 'pointer' }}
              />
              未匹配到本地 post 的行 → 自动新建笔记（带发布时间 + 指标）
            </label>
          </div>

          <details style={{ marginBottom: 10 }}>
            <summary style={{ cursor: 'pointer', fontSize: 12, color: '#64748b', padding: '6px 0' }}>
              🔍 预览解析结果 / 手动逐行映射（高级）
            </summary>
          <div style={{ overflowX: 'auto', marginBottom: 10, marginTop: 10 }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                  <th style={th}>✓</th>
                  <th style={th}>标题</th>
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
                        {r.title || <span style={{ color: '#94a3b8' }}>（无标题）</span>}
                      </div>
                      {r.publishedAt && <div style={{ fontSize: 10, color: '#94a3b8' }}>{r.publishedAt}</div>}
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
          </details>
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
