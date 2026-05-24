'use client';

import Link from 'next/link';
import { trpc } from '@/lib/trpc';

export default function HomePage() {
  const meQ = trpc.auth.me.useQuery(undefined, { staleTime: 60_000 });

  return (
    <main
      style={{
        maxWidth: 720,
        margin: '60px auto',
        padding: '0 24px 80px',
        fontFamily: '"PingFang SC", system-ui, sans-serif',
      }}
    >
      <div style={{ marginBottom: 40, textAlign: 'center' }}>
        <div style={{ fontSize: 56, marginBottom: 8 }}>🤖</div>
        <h1 style={{ fontSize: 28, fontWeight: 700, margin: 0, color: '#0f172a' }}>
          小红书内容助手{' '}
          <span style={{ color: '#9ca3af', fontSize: 16, fontWeight: 500 }}>
            v0.3 alpha
          </span>
        </h1>
        <p style={{ color: '#6b7280', marginTop: 8, fontSize: 14 }}>
          AI Native · Agent 自规划自执行
        </p>
        {meQ.data && (
          <p style={{ color: '#374151', marginTop: 6, fontSize: 13 }}>
            欢迎，<b>{meQ.data.displayName || meQ.data.username}</b>
          </p>
        )}
      </div>

      {/* 主入口:智能创作 */}
      <section
        style={{
          background: '#ffffff',
          border: '1px solid #e5e7eb',
          borderRadius: 16,
          padding: 28,
          marginBottom: 16,
        }}
      >
        <div
          style={{
            fontSize: 14,
            fontWeight: 600,
            marginBottom: 8,
            color: '#0f172a',
          }}
        >
          🤖 智能创作
        </div>
        <p
          style={{
            fontSize: 13,
            color: '#6b7280',
            marginBottom: 18,
            lineHeight: 1.65,
          }}
        >
          一句话告诉 agent 你的目标,它会自动跑选题 → 写正文 → 出图卡 → 准备发布物料。
          关键节点会停下来问你确认。
        </p>
        <Link
          href="/chat"
          style={{
            display: 'inline-block',
            padding: '10px 22px',
            borderRadius: 10,
            background: '#0f172a',
            color: '#fff',
            textDecoration: 'none',
            fontSize: 14,
            fontWeight: 600,
          }}
        >
          开始对话 →
        </Link>
      </section>

      {/* 手动工具入口:留 fallback 给"想自己写"的场景,链到 v3 自己的页面 */}
      <section
        style={{
          background: '#fafafa',
          border: '1px solid #f3f4f6',
          borderRadius: 12,
          padding: 18,
          fontSize: 13,
          color: '#374151',
        }}
      >
        <div
          style={{
            fontWeight: 600,
            marginBottom: 6,
            color: '#0f172a',
          }}
        >
          ⚒️ 手动工具
        </div>
        <p style={{ margin: '0 0 10px', color: '#6b7280', lineHeight: 1.6 }}>
          想直接编辑标题/正文/图卡,不让 agent 自动写,可以用这些手动页面:
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <ToolLink href="/next">下一期建议</ToolLink>
          <ToolLink href="/insights">数据洞察</ToolLink>
          <ToolLink href="/topic">选题库</ToolLink>
          <ToolLink href="/settings/accounts">账号设置</ToolLink>
          <ToolLink href="/admin/runs">Agent 运行记录</ToolLink>
        </div>
      </section>
    </main>
  );
}

function ToolLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      style={{
        padding: '6px 12px',
        background: '#ffffff',
        border: '1px solid #e5e7eb',
        borderRadius: 8,
        fontSize: 12,
        color: '#374151',
        textDecoration: 'none',
        transition: 'background 0.12s',
      }}
    >
      {children}
    </Link>
  );
}
