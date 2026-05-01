'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { trpc } from '@/lib/trpc';
import {
  getCurrentAccountIdClient,
  setCurrentAccountIdClient,
} from '@/lib/account-context';

/**
 * 顶栏账号切换器
 * - 读 cookie currentAccountId；若无则回退到 accounts.getDefault
 * - 切换账号时写 cookie + 刷新页面（让 tRPC 新请求带上新 accountId）
 */
export function AccountSwitcher() {
  const [currentId, setCurrentId] = useState<string | null>(null);
  const accounts = trpc.accounts.list.useQuery();
  const defaultAccount = trpc.accounts.getDefault.useQuery();

  useEffect(() => {
    setCurrentId(getCurrentAccountIdClient());
  }, []);

  // 若 cookie 没有 currentId 但有 default，自动写入（首次访问）
  useEffect(() => {
    if (currentId) return;
    if (defaultAccount.data && !getCurrentAccountIdClient()) {
      setCurrentAccountIdClient(defaultAccount.data.id);
      setCurrentId(defaultAccount.data.id);
    }
  }, [currentId, defaultAccount.data]);

  if (accounts.isLoading) {
    return <div style={chipStyle}>…</div>;
  }

  const list = accounts.data ?? [];
  const active = list.find(a => a.id === currentId) ?? defaultAccount.data ?? list[0];

  if (!active) {
    // 无任何账号
    return (
      <Link
        href="/settings/accounts"
        style={{ ...chipStyle, background: '#fef3c7', borderColor: '#fbbf24', color: '#92400e' }}
      >
        ⚠️ 未配置账号 · 去创建
      </Link>
    );
  }

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
      <select
        value={active.id}
        onChange={e => {
          setCurrentAccountIdClient(e.target.value);
          // 切换后软刷新所有 tRPC query
          window.location.reload();
        }}
        style={{
          padding: '6px 10px',
          borderRadius: 8,
          border: '1px solid #e2e8f0',
          fontSize: 13,
          fontWeight: 600,
          background: '#fff',
          cursor: 'pointer',
          fontFamily: 'inherit',
        }}
        title="切换账号"
      >
        {list.map(a => (
          <option key={a.id} value={a.id}>
            {a.isDefault ? '⭐ ' : ''}{a.name}
          </option>
        ))}
      </select>
      <Link
        href="/settings/accounts"
        style={{
          fontSize: 11,
          color: '#64748b',
          textDecoration: 'none',
        }}
        title="账号管理"
      >
        ⚙
      </Link>
    </div>
  );
}

const chipStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  padding: '6px 10px',
  borderRadius: 8,
  border: '1px solid #e2e8f0',
  fontSize: 13,
  background: '#f8fafc',
  textDecoration: 'none',
  color: '#0f172a',
};
