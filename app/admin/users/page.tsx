// 2026-05-29 hotfix X · admin 用户管理 + 生成一次性重置链接
//
// 入口:用户菜单 admin 段「👥 用户管理」/ 直接访问 /admin/users
// 权限:app/admin/layout.tsx 已 server-side gate · tRPC 走 isAdminProcedure 再校验一次
// 用途:用户忘密码 → admin 点「生成重置链接」→ 复制链接通过微信/电话发给用户 → 用户自助设新密码

'use client';

import { useState } from 'react';
import Link from 'next/link';
import { trpc } from '@/lib/trpc';

const SECTION = {
  background: '#fff',
  border: '1px solid #e2e8f0',
  borderRadius: 12,
  padding: 20,
  marginBottom: 16,
} as const;

export default function AdminUsersPage() {
  const listQ = trpc.auth.adminListUsers.useQuery();
  const issueM = trpc.auth.adminIssueResetLink.useMutation({
    onSuccess: () => listQ.refetch(),
  });
  const [issued, setIssued] = useState<{ username: string; url: string; expiresAt: string } | null>(null);
  const [copied, setCopied] = useState(false);

  function copy(text: string) {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  async function handleIssue(userId: string, username: string) {
    if (!confirm(`给「${username}」生成一次性重置链接？\n· 该用户旧链接会立即失效\n· 新链接 30 分钟内有效 · 只显示一次`)) return;
    try {
      const r = await issueM.mutateAsync({ userId });
      const url = `${window.location.origin}/reset-password?token=${encodeURIComponent(r.token)}`;
      setIssued({
        username: r.username,
        url,
        expiresAt: new Date(r.expiresAt).toLocaleString('zh-CN', { dateStyle: 'short', timeStyle: 'short' }),
      });
    } catch (err) {
      alert('生成失败:' + (err as Error).message);
    }
  }

  // 非 admin 访问(tRPC FORBIDDEN)· layout 一般已挡 · 这里兜底
  if (listQ.error?.data?.code === 'FORBIDDEN' || listQ.error?.data?.code === 'UNAUTHORIZED') {
    return (
      <main style={{ maxWidth: 600, margin: '60px auto', padding: 24, textAlign: 'center' }}>
        <h1>⛔ 没权限</h1>
        <p style={{ color: '#64748b' }}>仅 admin 可访问此页 · 检查 ADMIN_USERNAMES env 配置</p>
        <Link href="/" style={{ color: '#3b82f6' }}>← 回首页</Link>
      </main>
    );
  }

  const users = listQ.data ?? [];
  const pendingCount = users.filter((u) => u.pendingResetAt).length;

  return (
    <main style={{ maxWidth: 960, margin: '40px auto', padding: '0 20px 80px', fontFamily: 'inherit', color: '#0f172a' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, margin: 0 }}>👥 用户管理</h1>
        <Link href="/" style={{ fontSize: 13, color: '#3b82f6' }}>← 回首页</Link>
      </div>
      <p style={{ color: '#64748b', fontSize: 14, marginBottom: 20, lineHeight: 1.7 }}>
        用户忘密码时：点对应用户的「🔑 生成重置链接」→ 复制链接 → 通过微信/电话发给 ta → 用户打开链接自助设新密码。
        链接 30 分钟有效、一次性使用。
        {pendingCount > 0 && (
          <span style={{ color: '#b45309', fontWeight: 600 }}> · 当前有 {pendingCount} 个用户提交了重置申请（下方标「待重置」）</span>
        )}
      </p>

      {/* 新生成的链接 · 一次性显示 */}
      {issued && (
        <div style={{ ...SECTION, background: '#ecfdf5', borderColor: '#6ee7b7' }}>
          <h2 style={{ margin: '0 0 10px', fontSize: 16, color: '#065f46' }}>
            ✅ 已为「{issued.username}」生成重置链接（{issued.expiresAt} 前有效）
          </h2>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', background: '#fff', padding: 12, borderRadius: 8, border: '1px solid #a7f3d0' }}>
            <code style={{ flex: 1, fontFamily: 'ui-monospace, monospace', fontSize: 13, color: '#065f46', wordBreak: 'break-all' }}>
              {issued.url}
            </code>
            <button
              onClick={() => copy(issued.url)}
              style={{ padding: '6px 14px', background: '#0f172a', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600, fontSize: 13, whiteSpace: 'nowrap' }}
            >
              {copied ? '✓ 已复制' : '📋 复制链接'}
            </button>
          </div>
          <p style={{ margin: '10px 0 0', fontSize: 13, color: '#065f46' }}>
            把这条链接通过微信/电话发给用户 · 链接只显示这一次 · 30 分钟内有效 · 用过即失效
          </p>
          <button
            onClick={() => setIssued(null)}
            style={{ marginTop: 10, padding: '4px 12px', background: '#fff', color: '#065f46', border: '1px solid #6ee7b7', borderRadius: 5, fontSize: 12, cursor: 'pointer', fontFamily: 'inherit' }}
          >
            知道了
          </button>
        </div>
      )}

      {/* 用户列表 */}
      <div style={SECTION}>
        <h2 style={{ margin: '0 0 12px', fontSize: 16 }}>全部用户（{users.length}）</h2>
        {listQ.isLoading ? (
          <div style={{ color: '#94a3b8', padding: '12px 0' }}>加载中…</div>
        ) : users.length === 0 ? (
          <div style={{ color: '#94a3b8', padding: '12px 0' }}>还没有用户</div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #e2e8f0', color: '#64748b', fontWeight: 600 }}>
                <th style={{ textAlign: 'left', padding: '8px 6px' }}>用户名</th>
                <th style={{ textAlign: 'left', padding: '8px 6px' }}>昵称</th>
                <th style={{ textAlign: 'left', padding: '8px 6px' }}>注册时间</th>
                <th style={{ textAlign: 'center', padding: '8px 6px' }}>账号数</th>
                <th style={{ textAlign: 'left', padding: '8px 6px' }}>状态</th>
                <th style={{ textAlign: 'right', padding: '8px 6px' }}>操作</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '10px 6px' }}>
                    <code style={{ fontFamily: 'ui-monospace, monospace', fontWeight: 700 }}>@{u.username}</code>
                    {u.isAdmin && (
                      <span style={{ marginLeft: 6, padding: '1px 6px', background: '#fef3c7', color: '#92400e', borderRadius: 8, fontSize: 10, fontWeight: 700 }}>admin</span>
                    )}
                  </td>
                  <td style={{ padding: '10px 6px', color: '#64748b' }}>{u.displayName || '—'}</td>
                  <td style={{ padding: '10px 6px', color: '#64748b', fontSize: 12 }}>
                    {new Date(u.createdAt).toLocaleDateString('zh-CN', { dateStyle: 'short' })}
                  </td>
                  <td style={{ padding: '10px 6px', textAlign: 'center', color: '#64748b' }}>{u.accountCount}</td>
                  <td style={{ padding: '10px 6px' }}>
                    {u.pendingResetAt ? (
                      <span style={{ display: 'inline-block', padding: '2px 8px', background: '#fef3c7', color: '#b45309', borderRadius: 12, fontSize: 11, fontWeight: 600 }}>
                        ⏳ 待重置
                      </span>
                    ) : (
                      <span style={{ color: '#cbd5e1', fontSize: 12 }}>—</span>
                    )}
                  </td>
                  <td style={{ padding: '10px 6px', textAlign: 'right' }}>
                    <button
                      onClick={() => handleIssue(u.id, u.username)}
                      disabled={issueM.isPending}
                      style={{ padding: '4px 12px', background: '#fff', color: '#0f172a', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: issueM.isPending ? 'wait' : 'pointer', fontFamily: 'inherit' }}
                    >
                      🔑 生成重置链接
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </main>
  );
}
