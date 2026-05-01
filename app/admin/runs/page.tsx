'use client';

import Link from 'next/link';

export default function AdminRunsPlaceholder() {
  return (
    <main style={{
      maxWidth: 720, margin: '60px auto', padding: '0 24px 80px',
      fontFamily: '"PingFang SC", system-ui, sans-serif',
    }}>
      <div style={{ textAlign: 'center', marginBottom: 24 }}>
        <div style={{ fontSize: 56 }}>📊</div>
        <h1 style={{ fontSize: 26, fontWeight: 800, margin: '8px 0 4px' }}>
          Trace Viewer · 建设中
        </h1>
        <p style={{ color: '#64748b', fontSize: 14 }}>
          v3 Phase A · 计划在 Day 9 上线
        </p>
      </div>
      <section style={{
        background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12,
        padding: 20, fontSize: 14, lineHeight: 1.8, color: '#475569',
      }}>
        <div style={{ fontWeight: 700, marginBottom: 8 }}>用途</div>
        <p style={{ margin: 0 }}>
          展示每次 agent run 的完整 timeline（thought / tool_call / tool_result），
          可点开看 input/output JSON，可单步 replay 验证 prompt 调整效果。
        </p>
        <p style={{ margin: '8px 0 0' }}>
          数据源：AgentRun + AgentStep 表（Day 2 schema 建好，Day 5 起开始填充）。
        </p>
      </section>
      <div style={{ marginTop: 24, textAlign: 'center', fontSize: 13 }}>
        <Link href="/" style={{ color: '#2563eb' }}>← 回首页</Link>
      </div>
    </main>
  );
}
