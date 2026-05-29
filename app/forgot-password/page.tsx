// 2026-05-29 hotfix X · 找回密码(自助申请页)
// 无邮件基建 → 提交后只通知 admin 排队 · 实际重置链接由 admin 在 /admin/users 生成后微信/电话发给用户
// 防枚举:后端对存在/不存在用户名都返回同一 ok

'use client';

import { useState } from 'react';
import Link from 'next/link';
import { trpc } from '@/lib/trpc';

export default function ForgotPasswordPage() {
  const [username, setUsername] = useState('');
  const [done, setDone] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const reqM = trpc.auth.requestPasswordReset.useMutation({
    onSuccess: () => { setErr(null); setDone(true); },
    onError: (e) => setErr(e.message),
  });

  return (
    <main style={mainStyle}>
      <div style={cardStyle}>
        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <div style={{ fontSize: 40 }}>🔑</div>
          <h1 style={{ fontSize: 20, fontWeight: 800, margin: '6px 0 2px' }}>找回密码</h1>
          <div style={{ fontSize: 12, color: '#64748b' }}>小红书内容创作助手 · v3</div>
        </div>

        {done ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{
              padding: 14, borderRadius: 10, background: '#ecfdf5',
              border: '1px solid #6ee7b7', color: '#065f46', fontSize: 13, lineHeight: 1.7,
            }}>
              ✅ 若该账号存在，已通知管理员。
              <br />
              本系统暂未开通邮件自助找回，请<strong>联系管理员（微信/电话）</strong>获取一次性重置链接来设置新密码。
            </div>
            <Link href="/login" style={backLinkStyle}>← 返回登录</Link>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!reqM.isPending && username.trim()) reqM.mutate({ username: username.trim() });
            }}
            style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
          >
            <p style={{ fontSize: 13, color: '#475569', lineHeight: 1.6, margin: 0 }}>
              输入你的用户名，提交后管理员会为你生成一次性重置链接并发给你。
            </p>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontSize: 12, color: '#475569', fontWeight: 600 }}>用户名</span>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoFocus
                required
                autoComplete="username"
                style={inputStyle}
              />
            </label>
            {err && <ErrorBox msg={err} />}
            <button type="submit" disabled={reqM.isPending} style={btnPrimary}>
              {reqM.isPending ? '提交中...' : '提交申请'}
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

function ErrorBox({ msg }: { msg: string }) {
  return (
    <div style={{
      padding: '10px 14px', background: '#fef2f2', color: '#b91c1c',
      border: '1px solid #fecaca', borderRadius: 8, fontSize: 13,
      display: 'flex', alignItems: 'center', gap: 6,
    }}>
      ❌ {msg}
    </div>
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
const backLinkStyle: React.CSSProperties = { fontSize: 12, color: '#64748b' };
