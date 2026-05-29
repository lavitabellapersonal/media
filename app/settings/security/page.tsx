// 2026-05-29 hotfix X · 账户安全(登录态自助改密码)
// 入口:用户菜单「🔒 修改密码」/ 直接访问 /settings/security
// 走 trpc.auth.changePassword(protectedProcedure · 校验当前密码)

'use client';

import { useState } from 'react';
import Link from 'next/link';
import { trpc } from '@/lib/trpc';

export default function SecuritySettingsPage() {
  const [current, setCurrent] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const changeM = trpc.auth.changePassword.useMutation({
    onSuccess: () => {
      setErr(null);
      setDone(true);
      setCurrent(''); setPw(''); setPw2('');
    },
    onError: (e) => setErr(e.message),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (changeM.isPending) return;
    setDone(false);
    if (pw.length < 6) { setErr('新密码至少 6 位'); return; }
    if (pw !== pw2) { setErr('两次输入的新密码不一致'); return; }
    if (pw === current) { setErr('新密码不能和当前密码相同'); return; }
    changeM.mutate({ currentPassword: current, newPassword: pw });
  };

  return (
    <main style={{ maxWidth: 520, margin: '40px auto', padding: '0 20px 80px', fontFamily: 'inherit', color: '#0f172a' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <h1 style={{ fontSize: 22, margin: 0 }}>🔒 账户安全</h1>
        <Link href="/" style={{ fontSize: 13, color: '#3b82f6' }}>← 回首页</Link>
      </div>

      <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 24 }}>
        <h2 style={{ fontSize: 16, margin: '0 0 16px' }}>修改密码</h2>
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Field label="当前密码">
            <input type="password" value={current} onChange={(e) => setCurrent(e.target.value)}
              required autoComplete="current-password" style={inputStyle} />
          </Field>
          <Field label="新密码（≥ 6 位）">
            <input type="password" value={pw} onChange={(e) => setPw(e.target.value)}
              required minLength={6} autoComplete="new-password" style={inputStyle} />
          </Field>
          <Field label="再次输入新密码">
            <input type="password" value={pw2} onChange={(e) => setPw2(e.target.value)}
              required minLength={6} autoComplete="new-password" style={inputStyle} />
          </Field>

          {err && (
            <div style={{
              padding: '10px 14px', background: '#fef2f2', color: '#b91c1c',
              border: '1px solid #fecaca', borderRadius: 8, fontSize: 13,
              display: 'flex', alignItems: 'center', gap: 6,
            }}>
              ❌ {err}
            </div>
          )}
          {done && (
            <div style={{
              padding: '10px 14px', background: '#ecfdf5', color: '#065f46',
              border: '1px solid #6ee7b7', borderRadius: 8, fontSize: 13,
            }}>
              ✅ 密码已修改 · 下次登录请用新密码
            </div>
          )}

          <button type="submit" disabled={changeM.isPending} style={btnPrimary}>
            {changeM.isPending ? '提交中...' : '修改密码'}
          </button>
        </form>
        <p style={{ fontSize: 12, color: '#94a3b8', marginTop: 14, lineHeight: 1.6 }}>
          忘记当前密码？请退出后在登录页点「忘记密码」，或联系管理员获取重置链接。
        </p>
      </div>
    </main>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <span style={{ fontSize: 12, color: '#475569', fontWeight: 600 }}>{label}</span>
      {children}
    </label>
  );
}

const inputStyle: React.CSSProperties = {
  width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #e2e8f0',
  fontSize: 14, fontFamily: 'inherit', boxSizing: 'border-box', outline: 'none',
};
const btnPrimary: React.CSSProperties = {
  width: '100%', padding: '12px 20px', borderRadius: 10, border: 'none',
  background: '#0f172a', color: '#fff', fontSize: 15, fontWeight: 700,
  cursor: 'pointer', fontFamily: 'inherit', marginTop: 4,
};
