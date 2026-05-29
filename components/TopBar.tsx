'use client';

import Link from 'next/link';
import { useState } from 'react';
import { AccountSwitcher } from './AccountSwitcher';
import { trpc } from '@/lib/trpc';

export function TopBar() {
  const meQ = trpc.auth.me.useQuery(undefined, { staleTime: 60_000 });
  // 未登录时不渲染顶栏（middleware 会把人挡到 /login 但 SSR 首帧仍可能看到）
  if (meQ.data === null || meQ.data === undefined) {
    // 加载中也先不显示，避免闪烁出现 TopBar 然后消失
    if (meQ.isLoading) return null;
    return null;
  }

  return (
    <header className="xhs-topbar">
      <Link href="/" className="xhs-topbar-logo">
        <span className="xhs-topbar-logo-icon">🤖</span>
        <span className="xhs-topbar-logo-name">小红书助手</span>
        <span className="xhs-topbar-logo-version">· v0.3 alpha</span>
      </Link>

      <nav className="xhs-topbar-nav">
        <NavLink href="/chat">🤖 智能创作</NavLink>
        <NavLink href="/import">📊 导入数据</NavLink>
        {/* 移除:📊 Trace(移到 user menu)、⚒️ 工具模式 v2(用户决定 v2 不再投入,链接也是错的 3001) */}
      </nav>

      <AccountSwitcher />
      <UserMenu />
    </header>
  );
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="xhs-topbar-navlink">
      {children}
    </Link>
  );
}

function UserMenu() {
  const meQ = trpc.auth.me.useQuery(undefined, { staleTime: 60_000 });
  const logoutM = trpc.auth.logout.useMutation({
    onSuccess: () => { window.location.href = '/login'; },
  });
  const [open, setOpen] = useState(false);

  if (!meQ.data) return null;
  const u = meQ.data;

  return (
    <div style={{ position: 'relative', marginLeft: 8 }}>
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          padding: '6px 12px',
          borderRadius: 999,
          border: '1px solid #e2e8f0',
          background: '#fff',
          fontSize: 13,
          cursor: 'pointer',
          fontFamily: 'inherit',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          color: '#0f172a',
        }}
      >
        <span style={{ fontSize: 14 }}>👤</span>
        <span style={{ fontWeight: 600 }}>{u.displayName || u.username}</span>
        <span style={{ fontSize: 10, color: '#94a3b8' }}>▾</span>
      </button>
      {open && (
        <>
          {/* 点击空白关闭 */}
          <div
            onClick={() => setOpen(false)}
            style={{
              position: 'fixed', inset: 0, zIndex: 50, background: 'transparent',
            }}
          />
          <div style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            right: 0,
            background: '#fff',
            border: '1px solid #e2e8f0',
            borderRadius: 10,
            boxShadow: '0 8px 24px rgba(0,0,0,0.08)',
            minWidth: 180,
            zIndex: 51,
            padding: 6,
          }}>
            <div style={{ padding: '8px 12px', borderBottom: '1px solid #f1f5f9', fontSize: 11, color: '#94a3b8' }}>
              @{u.username}
            </div>
            <MenuItem href="/settings/accounts" onClick={() => setOpen(false)}>
              ⚙️ 小红书账号设置
            </MenuItem>
            <MenuItem href="/settings/banned-words" onClick={() => setOpen(false)}>
              🛡 违禁词设置
            </MenuItem>
            <MenuItem href="/settings/display" onClick={() => setOpen(false)}>
              🔤 字体大小
            </MenuItem>
            <MenuItem href="/settings/security" onClick={() => setOpen(false)}>
              🔒 修改密码
            </MenuItem>
            <MenuItem href="/help/extension" onClick={() => setOpen(false)}>
              🔌 浏览器插件
            </MenuItem>
            <MenuItem href="/my/runs" onClick={() => setOpen(false)}>
              📑 我的运行记录
            </MenuItem>
            {/* admin 专属菜单 · 2026-05-25 v13 · 走 trpc.auth.me 返回的 isAdmin */}
            {u.isAdmin && (
              <>
                <div style={{
                  padding: '4px 12px', fontSize: 10, color: '#94a3b8',
                  borderTop: '1px solid #f1f5f9', marginTop: 4,
                }}>
                  Admin
                </div>
                <MenuItem href="/admin/invites" onClick={() => setOpen(false)}>
                  🔑 邀请码管理
                </MenuItem>
                <MenuItem href="/admin/users" onClick={() => setOpen(false)}>
                  👥 用户管理
                </MenuItem>
                <MenuItem href="/admin/runs" onClick={() => setOpen(false)}>
                  📊 全部 Agent 运行（admin）
                </MenuItem>
                <MenuItem href="/admin/agent-debug" onClick={() => setOpen(false)}>
                  🧪 Agent 调试
                </MenuItem>
              </>
            )}
            <button
              onClick={() => { setOpen(false); logoutM.mutate(); }}
              disabled={logoutM.isPending}
              style={{
                display: 'block', width: '100%', textAlign: 'left',
                padding: '8px 12px', fontSize: 13,
                background: 'transparent', border: 'none',
                borderTop: '1px solid #f1f5f9',
                color: '#b91c1c', cursor: 'pointer',
                fontFamily: 'inherit',
              }}
            >
              🚪 {logoutM.isPending ? '登出中...' : '登出'}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function MenuItem({ href, onClick, children }: {
  href: string; onClick?: () => void; children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      style={{
        display: 'block', padding: '8px 12px',
        textDecoration: 'none', color: '#0f172a', fontSize: 13,
        borderRadius: 6,
      }}
    >
      {children}
    </Link>
  );
}
