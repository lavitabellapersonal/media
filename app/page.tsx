'use client';

import Link from 'next/link';
import { trpc } from '@/lib/trpc';

export default function HomePage() {
  const meQ = trpc.auth.me.useQuery(undefined, { staleTime: 60_000 });

  return (
    <main style={{
      maxWidth: 720, margin: '60px auto', padding: '0 24px 80px',
      fontFamily: '"PingFang SC", system-ui, sans-serif',
    }}>
      <div style={{ marginBottom: 32, textAlign: 'center' }}>
        <div style={{ fontSize: 56, marginBottom: 8 }}>🤖</div>
        <h1 style={{ fontSize: 28, fontWeight: 800, margin: 0 }}>
          小红书内容助手 <span style={{ color: '#94a3b8', fontSize: 16, fontWeight: 600 }}>v0.3 alpha</span>
        </h1>
        <p style={{ color: '#64748b', marginTop: 8, fontSize: 14 }}>
          AI Native · Agent 自规划自执行
        </p>
        {meQ.data && (
          <p style={{ color: '#0f172a', marginTop: 4, fontSize: 13 }}>
            欢迎，<b>{meQ.data.displayName || meQ.data.username}</b>
          </p>
        )}
      </div>

      <section style={{
        background: '#fff',
        border: '1px solid #e2e8f0',
        borderRadius: 16,
        padding: 24,
        marginBottom: 16,
      }}>
        <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 10 }}>🤖 进入 Agent 对话</div>
        <p style={{ fontSize: 13, color: '#64748b', marginBottom: 16, lineHeight: 1.6 }}>
          跟 agent 一句话描述你的目标，它会自动跑选题 → 写正文 → 图卡 → 发布物料。
          关键节点会停下来问你确认。
        </p>
        <Link
          href="/agent"
          style={{
            display: 'inline-block',
            padding: '10px 24px',
            borderRadius: 10,
            background: '#0f172a',
            color: '#fff',
            textDecoration: 'none',
            fontSize: 14,
            fontWeight: 700,
          }}
        >
          🚀 开始对话 →
        </Link>
      </section>

      <section style={{
        background: '#fef3c7',
        border: '1px solid #fde68a',
        borderRadius: 12,
        padding: 16,
        fontSize: 13,
        color: '#854d0e',
      }}>
        <div style={{ fontWeight: 700, marginBottom: 6 }}>⚒️ 工具模式（v2）</div>
        <p style={{ margin: '0 0 8px' }}>
          想自己手动操作（精修标题/直接编辑/手动选模板）→ 跳到 v2 系统：
        </p>
        <a
          href="http://localhost:3001"
          target="_blank"
          rel="noreferrer"
          style={{ color: '#1d4ed8', fontWeight: 600 }}
        >
          打开 localhost:3001 →
        </a>
      </section>
    </main>
  );
}
