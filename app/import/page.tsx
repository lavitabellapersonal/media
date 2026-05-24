'use client';

// /import · 导入小红书发布数据
//
// 责任:把现有的 ExcelMetricsImport + OcrBatchImport 两个组件挂在一个页面上,
// 提供给从 chat banner 跳过来的用户一个明确的数据上传入口。
// 不重写组件本身。
//
// 触发场景(2026-05-14):
//  - chat banner 检测到当前 account 最近 7 天没 metrics → 提示用户来这页
//  - agent 在 prompt 规则 I 下,会主动告诉用户"去 /import 上传"

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { trpc } from '@/lib/trpc';
import { ExcelMetricsImport } from '@/components/ExcelMetricsImport';
import { OcrBatchImport } from '@/components/OcrBatchImport';

export default function ImportPage() {
  const router = useRouter();

  // 拉当前账号所有"已发布 / 草稿但可标记数据"的 post 做匹配候选
  // ExcelMetricsImport / OcrBatchImport 内部都靠这个 posts 列表做标题模糊匹配
  const postsQuery = trpc.posts.list.useQuery({ limit: 100 });
  const accountStatsQ = trpc.posts.accountStats.useQuery({});

  // 导入完成后用此 state 控制顶部 success banner,提示用户回 chat
  const [importSuccess, setImportSuccess] = useState<{
    method: 'excel' | 'ocr';
    finishedAt: number;
  } | null>(null);

  const postsLite = useMemo(
    () =>
      (postsQuery.data ?? []).map((p) => ({
        id: p.id,
        title: p.title,
      })),
    [postsQuery.data]
  );

  const onImported = (method: 'excel' | 'ocr') => {
    void postsQuery.refetch();
    void accountStatsQ.refetch();
    setImportSuccess({ method, finishedAt: Date.now() });
    // 不自动 dismiss — 让用户看到成功状态,自己点"回 chat"或"再导入"
  };

  return (
    <div
      style={{
        maxWidth: 980,
        margin: '0 auto',
        padding: '24px 20px 80px',
        color: '#0f172a',
        fontSize: 14,
      }}
    >
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 24,
          paddingBottom: 16,
          borderBottom: '1px solid #e2e8f0',
        }}
      >
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 4 }}>
            📊 导入小红书发布数据
          </h1>
          <div style={{ color: '#64748b', fontSize: 13 }}>
            把数据回流给 agent,选题/复盘/迭代基于真实表现
          </div>
        </div>
        <button
          onClick={() => router.back()}
          style={{
            padding: '8px 14px',
            border: '1px solid #cbd5e1',
            borderRadius: 6,
            background: '#fff',
            cursor: 'pointer',
            fontSize: 13,
          }}
        >
          ← 返回
        </button>
      </header>

      {/* 当前数据库状态 · 让用户随时知道现状 */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          marginBottom: 16,
          padding: '12px 16px',
          background: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: 8,
          fontSize: 13,
          color: '#475569',
        }}
      >
        <span>📊 当前账号已有数据:</span>
        <strong style={{ color: '#0f172a' }}>
          {accountStatsQ.isLoading ? '…' : `${accountStatsQ.data?.count ?? 0} 篇笔记`}
        </strong>
        <span>
          均 CES <strong style={{ color: '#0f172a' }}>{accountStatsQ.data?.avgCES ?? 0}</strong>
        </span>
        <span>
          均赞 <strong style={{ color: '#0f172a' }}>{accountStatsQ.data?.avgLikes ?? 0}</strong>
        </span>
        <button
          onClick={() => {
            void postsQuery.refetch();
            void accountStatsQ.refetch();
          }}
          style={{
            marginLeft: 'auto',
            padding: '4px 10px',
            fontSize: 11,
            border: '1px solid #cbd5e1',
            borderRadius: 6,
            background: '#fff',
            cursor: 'pointer',
            color: '#475569',
          }}
        >
          🔄 刷新
        </button>
      </div>

      {/* 导入成功 banner · 醒目反馈 + 回 chat 引导 */}
      {importSuccess && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
            marginBottom: 20,
            padding: '14px 18px',
            background: '#ecfdf5',
            border: '2px solid #10b981',
            borderRadius: 10,
            fontSize: 14,
            color: '#065f46',
          }}
        >
          <div>
            <div style={{ fontWeight: 700, marginBottom: 4 }}>
              ✅ 导入成功
            </div>
            <div style={{ fontSize: 12, color: '#047857', lineHeight: 1.6 }}>
              数据已入库 ·{' '}
              {accountStatsQ.data
                ? `当前共 ${accountStatsQ.data.count} 篇,均 CES ${accountStatsQ.data.avgCES}`
                : '正在统计…'}
              {' '}· 回 chat 让 agent 基于这些真实数据出下一期选题
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
            <button
              onClick={() => setImportSuccess(null)}
              style={{
                padding: '8px 14px',
                border: '1px solid #6ee7b7',
                borderRadius: 6,
                background: '#fff',
                color: '#065f46',
                cursor: 'pointer',
                fontSize: 13,
              }}
            >
              再导入一份
            </button>
            <button
              onClick={() => router.push('/chat')}
              style={{
                padding: '8px 14px',
                border: 'none',
                borderRadius: 6,
                background: '#10b981',
                color: '#fff',
                cursor: 'pointer',
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              回 chat →
            </button>
          </div>
        </div>
      )}

      <div
        style={{
          background: '#f1f5f9',
          border: '1px solid #cbd5e1',
          borderRadius: 8,
          padding: '12px 16px',
          marginBottom: 20,
          fontSize: 13,
          color: '#334155',
          lineHeight: 1.7,
        }}
      >
        <strong>3 种上传方式</strong>:本页支持 Excel/CSV 批量(方式 1)和 OCR 截图(方式 2)。
        另外也可以直接在 <Link href="/chat" style={{ color: '#2563eb', textDecoration: 'underline' }}>chat</Link>{' '}
        对话框里粘贴 CSV 文本、截图,或点 📎 上传 .xlsx / .csv / .txt / 图片,agent 自动解析。
      </div>

      <section style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>
          方式 1 · Excel / CSV(推荐)
        </h2>
        <div
          style={{
            color: '#64748b',
            fontSize: 12,
            marginBottom: 12,
            lineHeight: 1.6,
          }}
        >
          从小红书创作中心导出后台数据(支持 .xlsx / .xls / .csv)。系统自动按标题模糊匹配到对应笔记,
          匹配失败的标题可以一键新建笔记。
        </div>
        {postsQuery.isLoading ? (
          <div style={{ color: '#94a3b8', fontSize: 13 }}>加载笔记列表中...</div>
        ) : (
          <ExcelMetricsImport posts={postsLite} onDone={() => onImported('excel')} />
        )}
      </section>

      <section style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>
          方式 2 · OCR 截图批量识别
        </h2>
        <div
          style={{
            color: '#64748b',
            fontSize: 12,
            marginBottom: 12,
            lineHeight: 1.6,
          }}
        >
          上传小红书后台数据截图(可一次多张),系统用 OCR 识别表格行,自动配对笔记。20-60 秒/张。
        </div>
        {postsQuery.isLoading ? (
          <div style={{ color: '#94a3b8', fontSize: 13 }}>加载笔记列表中...</div>
        ) : (
          <OcrBatchImport posts={postsLite} onDone={() => onImported('ocr')} />
        )}
      </section>

      <div
        style={{
          marginTop: 40,
          padding: 12,
          background: '#fef3c7',
          border: '1px solid #fde68a',
          borderRadius: 6,
          fontSize: 12,
          color: '#78350f',
          lineHeight: 1.6,
        }}
      >
        💡 导入后回到{' '}
        <Link href="/chat" style={{ color: '#2563eb', textDecoration: 'underline' }}>chat</Link>{' '}
        继续创作,agent 会在选题时自动引用 CES、点赞、收藏等真实数据,候选会标"📈 历史参考: post-X(CES Y)..."
      </div>
    </div>
  );
}
