'use client';

import Link from 'next/link';

export default function AgentPlaceholder() {
  return (
    <main style={{
      maxWidth: 720, margin: '60px auto', padding: '0 24px 80px',
      fontFamily: '"PingFang SC", system-ui, sans-serif',
    }}>
      <div style={{ textAlign: 'center', marginBottom: 24 }}>
        <div style={{ fontSize: 56 }}>🚧</div>
        <h1 style={{ fontSize: 26, fontWeight: 800, margin: '8px 0 4px' }}>
          Agent 对话界面 · 建设中
        </h1>
        <p style={{ color: '#64748b', fontSize: 14 }}>
          v3 Phase A · 计划在 Day 7-8 上线
        </p>
      </div>

      <section style={{
        background: '#f8fafc',
        border: '1px solid #e2e8f0',
        borderRadius: 12,
        padding: 20,
        fontSize: 14,
        lineHeight: 1.8,
      }}>
        <div style={{ fontWeight: 700, marginBottom: 8 }}>📋 目前进度</div>
        <ul style={{ margin: 0, paddingLeft: 20, color: '#475569' }}>
          <li>✅ Day 1：项目骨架 + 风险验证 + 端口 3003</li>
          <li>⏳ Day 2：Prisma schema 加 4 张 agent 表</li>
          <li>⏳ Day 3-4：Tool registry（14 个 tools，包 v2 tRPC）</li>
          <li>⏳ Day 5-6：ContentAgent runner + 3 段子 agent（CLI 跑通）</li>
          <li>⏳ <b>Day 7-8：本页面正式实现</b>（聊天 + 流式 trace + 工件抽屉）</li>
          <li>⏳ Day 9：/admin/runs trace viewer</li>
          <li>⏳ Day 10：安全 guardrails + askUserToConfirm UI</li>
          <li>⏳ Day 11-12：联调 + demo + tag</li>
        </ul>
      </section>

      <div style={{ marginTop: 24, textAlign: 'center', fontSize: 13, color: '#64748b' }}>
        <Link href="/" style={{ color: '#2563eb', textDecoration: 'none', marginRight: 12 }}>
          ← 回首页
        </Link>
        <a
          href="http://localhost:3001"
          target="_blank"
          rel="noreferrer"
          style={{ color: '#2563eb', textDecoration: 'none' }}
        >
          ⚒️ 现在去 v2 工具模式 →
        </a>
      </div>
    </main>
  );
}
