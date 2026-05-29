// 2026-05-29 hotfix X · 重置密码(消费一次性链接)
// 链接形如 /reset-password?token=xhs_reset_xxx · 由 admin 在 /admin/users 生成
// useSearchParams 必须 Suspense 包裹(Next.js 16 · 否则 prod build 报错)

'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { trpc } from '@/lib/trpc';

function ResetInner() {
  const search = useSearchParams();
  const token = search.get('token') ?? '';
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const resetM = trpc.auth.resetPassword.useMutation({
    onSuccess: () => {
      setErr(null);
      setDone(true);
      setTimeout(() => { window.location.href = '/login'; }, 1600);
    },
    onError: (e) => setErr(e.message),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (resetM.isPending) return;
    if (pw.length < 6) { setErr('新密码至少 6 位'); return; }
    if (pw !== pw2) { setErr('两次输入的密码不一致'); return; }
    resetM.mutate({ token, newPassword: pw });
  };

  return (
    <main style={mainStyle}>
      <div style={cardStyle}>
        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <div style={{ fontSize: 40 }}>🔒</div>
          <h1 style={{ fontSize: 20, fontWeight: 800, margin: '6px 0 2px' }}>设置新密码</h1>
          <div style={{ fontSize: 12, color: '#64748b' }}>小红书内容创作助手 · v3</div>
        </div>

        {!token ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={infoBoxRed}>❌ 链接无效（缺少 token）· 请向管理员重新索取重置链接。</div>
            <Link href="/login" style={backLinkStyle}>← 返回登录</Link>
          </div>
        ) : done ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={infoBoxGreen}>✅ 密码已重置成功，正在跳转到登录页…</div>
            <Link href="/login" style={backLinkStyle}>立即前往登录 →</Link>
          </div>
        ) : (
          <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontSize: 12, color: '#475569', fontWeight: 600 }}>新密码（≥ 6 位）</span>
              <input
                type="password" value={pw} onChange={(e) => setPw(e.target.value)}
                autoFocus required minLength={6} autoComplete="new-password" style={inputStyle}
              />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontSize: 12, color: '#475569', fontWeight: 600 }}>再次输入新密码</span>
              <input
                type="password" value={pw2} onChange={(e) => setPw2(e.target.value)}
                required minLength={6} autoComplete="new-password" style={inputStyle}
              />
            </label>
            {err && (
              <div style={{
                padding: '10px 14px', background: '#fef2f2', color: '#b91c1c',
                border: '1px solid #fecaca', borderRadius: 8, fontSize: 13,
                display: 'flex', alignItems: 'center', gap: 6,
              }}>
                ❌ {err}
              </div>
            )}
            <button type="submit" disabled={resetM.isPending} style={btnPrimary}>
              {resetM.isPending ? '提交中...' : '确认重置密码'}
            </button>
            <div style={{ textAlign: 'center' }}>
              <Link href="/login" style={backLinkStyle}>← 返回登录</Link>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<main style={mainStyle}><div style={cardStyle}>loading...</div></main>}>
      <ResetInner />
    </Suspense>
  );
}

const mainStyle: React.CSSProperties = {
  minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
  background: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 50%, #fbbf24 100%)',
  padding: 20, fontFamily: '"PingFang SC", system-ui, sans-serif',
};
const cardStyle: React.CSSProperties = {
  background: '#fff', borderRadius: 16, padding: 36,
  boxShadow: '0 20px 40px rgba(0,0,0,0.08)', width: '100%', maxWidth: 420,
};
const inputStyle: React.CSSProperties = {
  width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #e2e8f0',
  fontSize: 14, fontFamily: 'inherit', boxSizing: 'border-box', outline: 'none',
};
const btnPrimary: React.CSSProperties = {
  width: '100%', padding: '12px 20px', borderRadius: 10, border: 'none',
  background: '#0f172a', color: '#fff', fontSize: 15, fontWeight: 700,
  cursor: 'pointer', fontFamily: 'inherit', marginTop: 4,
};
const backLinkStyle: React.CSSProperties = { fontSize: 12, color: '#64748b', textAlign: 'center' };
const infoBoxRed: React.CSSProperties = {
  padding: 14, borderRadius: 10, background: '#fef2f2',
  border: '1px solid #fecaca', color: '#b91c1c', fontSize: 13, lineHeight: 1.7,
};
const infoBoxGreen: React.CSSProperties = {
  padding: 14, borderRadius: 10, background: '#ecfdf5',
  border: '1px solid #6ee7b7', color: '#065f46', fontSize: 13, lineHeight: 1.7,
};
