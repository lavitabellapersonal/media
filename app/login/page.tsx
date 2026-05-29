'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { trpc } from '@/lib/trpc';

function LoginInner() {
  const router = useRouter();
  const search = useSearchParams();
  const from = search.get('from') || '/';
  const [tab, setTab] = useState<'login' | 'register'>('login');

  return (
    <main style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 50%, #fbbf24 100%)',
      padding: 20,
      fontFamily: '"PingFang SC", system-ui, sans-serif',
    }}>
      <div style={{
        background: '#fff',
        borderRadius: 16,
        padding: 36,
        boxShadow: '0 20px 40px rgba(0,0,0,0.08)',
        width: '100%',
        maxWidth: tab === 'register' ? 560 : 420,
        transition: 'max-width .2s',
      }}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div style={{ fontSize: 40 }}>📕</div>
          <h1 style={{ fontSize: 22, fontWeight: 800, margin: '6px 0 2px' }}>
            小红书内容创作助手
          </h1>
          <div style={{ fontSize: 12, color: '#64748b' }}>v3 · 多账号矩阵 + AI 生成 + 去 AI 味</div>
        </div>

        <div style={{
          display: 'flex', borderBottom: '1px solid #e2e8f0', marginBottom: 20,
        }}>
          <TabBtn active={tab === 'login'} onClick={() => setTab('login')}>登录</TabBtn>
          <TabBtn active={tab === 'register'} onClick={() => setTab('register')}>注册</TabBtn>
        </div>

        {tab === 'login' ? <LoginForm from={from} /> : <RegisterForm from={from} onDone={() => router.push(from)} />}
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<main style={{ padding: 40 }}>loading...</main>}>
      <LoginInner />
    </Suspense>
  );
}

function TabBtn({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        flex: 1, padding: '10px 0', border: 'none',
        background: 'transparent',
        fontSize: 14,
        fontWeight: 700,
        color: active ? '#0f172a' : '#94a3b8',
        borderBottom: `2px solid ${active ? '#0f172a' : 'transparent'}`,
        cursor: 'pointer',
        fontFamily: 'inherit',
      }}
    >{children}</button>
  );
}

function LoginForm({ from }: { from: string }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const utils = trpc.useUtils();

  const loginM = trpc.auth.login.useMutation({
    onSuccess: async () => {
      setErr(null);
      await utils.invalidate();
      // 完整刷新，保证 middleware 重新读 cookie
      window.location.href = from;
    },
    onError: e => setErr(e.message),
  });

  return (
    <form
      onSubmit={e => { e.preventDefault(); if (!loginM.isPending) loginM.mutate({ username, password }); }}
      style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
    >
      <Field label="用户名">
        <input
          type="text"
          value={username}
          onChange={e => setUsername(e.target.value)}
          autoFocus
          required
          autoComplete="username"
          style={inputStyle}
        />
      </Field>
      <Field label="密码">
        <input
          type="password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          required
          autoComplete="current-password"
          style={inputStyle}
        />
      </Field>
      {err && <ErrorBox msg={err} />}
      <button type="submit" disabled={loginM.isPending} style={btnPrimary}>
        {loginM.isPending ? '登录中...' : '🔑 登录'}
      </button>
      <div style={{ textAlign: 'right' }}>
        <Link href="/forgot-password" style={{ fontSize: 12, color: '#64748b' }}>忘记密码?</Link>
      </div>
    </form>
  );
}

function RegisterForm({ from, onDone }: { from: string; onDone: () => void }) {
  // 2026-05-24 v13 P0.2 · 邀请码必填
  const [inviteCode, setInviteCode] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [accName, setAccName] = useState('');
  const [positioning, setPositioning] = useState('');
  const [audience, setAudience] = useState('');
  const [voice, setVoice] = useState('');
  const [niches, setNiches] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const utils = trpc.useUtils();

  const regM = trpc.auth.register.useMutation({
    onSuccess: async () => {
      setErr(null);
      await utils.invalidate();
      window.location.href = from;
      onDone();
    },
    onError: e => setErr(e.message),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (regM.isPending) return;
    if (!inviteCode.trim()) {
      setErr('请填写邀请码 · 向团队 admin 索要');
      return;
    }
    const nicheList = niches.split(/[,，\s]+/).map(s => s.trim()).filter(Boolean);
    if (nicheList.length === 0) {
      setErr('请填写至少 1 个主打方向');
      return;
    }
    regM.mutate({
      inviteCode: inviteCode.trim(),
      username,
      password,
      displayName: displayName.trim() || undefined,
      account: {
        name: accName.trim(),
        slogan: '',
        positioning: positioning.trim(),
        audience: audience.trim() || '',
        voice: voice.trim() || '',
        niches: nicheList,
        avoidList: [],
        goals: '',
      },
    });
  };

  return (
    <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{
        padding: 10, borderRadius: 8, background: '#fef3c7',
        color: '#78350f', fontSize: 12, lineHeight: 1.6,
      }}>
        🔑 <strong>需要邀请码</strong> · 本系统是团队内部使用 · 向 admin 索取邀请码后才能注册
      </div>
      <Field label="邀请码 *(向 admin 索取 · 形如 XHS-XXXX-XXXX)">
        <input type="text" value={inviteCode} onChange={e => setInviteCode(e.target.value.toUpperCase())}
          required maxLength={30} placeholder="XHS-XXXX-XXXX"
          autoComplete="off"
          style={{...inputStyle, fontFamily: 'ui-monospace, monospace', letterSpacing: '0.05em'}} />
      </Field>

      <div style={{
        padding: 10, borderRadius: 8, background: '#eff6ff',
        color: '#1d4ed8', fontSize: 12, lineHeight: 1.6,
      }}>
        💡 注册时顺带把你的小红书账号「人设」填完，下次登录就能直接开始写稿。人设之后可以在 /settings/accounts 调整。
      </div>

      <SectionTitle>账户信息</SectionTitle>
      <Field label="用户名（字母/数字/_/- 3-20 位）">
        <input type="text" value={username} onChange={e => setUsername(e.target.value)}
          required minLength={3} maxLength={20} pattern="[a-zA-Z0-9_\-]+"
          autoComplete="username" style={inputStyle} />
      </Field>
      <Field label="密码（≥ 6 位）">
        <input type="password" value={password} onChange={e => setPassword(e.target.value)}
          required minLength={6} autoComplete="new-password" style={inputStyle} />
      </Field>
      <Field label="昵称（可选）">
        <input type="text" value={displayName} onChange={e => setDisplayName(e.target.value)}
          maxLength={40} placeholder={username || '显示用'} style={inputStyle} />
      </Field>

      <SectionTitle>小红书账号人设</SectionTitle>
      <Field label="账号名 *">
        <input type="text" value={accName} onChange={e => setAccName(e.target.value)}
          required maxLength={40} placeholder='如"奇哥讲AI"' style={inputStyle} />
      </Field>
      <Field label="一句话定位 *">
        <input type="text" value={positioning} onChange={e => setPositioning(e.target.value)}
          required maxLength={200}
          placeholder="如：教普通职场人用 AI 提升个人效率"
          style={inputStyle} />
      </Field>
      <Field label="主打方向（至少 1 个，逗号/空格分隔）*">
        <input type="text" value={niches} onChange={e => setNiches(e.target.value)}
          required
          placeholder="AI 提效模板，Excel + AI 偷懒法，职场 AI 必修"
          style={inputStyle} />
      </Field>
      <Field label="目标受众（可选）">
        <input type="text" value={audience} onChange={e => setAudience(e.target.value)}
          placeholder="25-40 岁普通职场人" style={inputStyle} />
      </Field>
      <Field label="语调/风格（可选）">
        <input type="text" value={voice} onChange={e => setVoice(e.target.value)}
          placeholder="同事感 + 口语化 + 重实操" style={inputStyle} />
      </Field>

      {err && <ErrorBox msg={err} />}

      <button type="submit" disabled={regM.isPending} style={btnPrimary}>
        {regM.isPending ? '创建中...' : '🚀 注册并登录'}
      </button>

      <div style={{ fontSize: 11, color: '#94a3b8', textAlign: 'center' }}>
        注册即认可本工具仅用于个人/团队内部内容创作。密码使用 bcrypt 加密存储。
      </div>
    </form>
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

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      fontSize: 12, color: '#64748b', fontWeight: 700,
      marginTop: 4, paddingTop: 4,
      borderTop: '1px dashed #e2e8f0',
    }}>
      {children}
    </div>
  );
}

function ErrorBox({ msg }: { msg: string }) {
  return (
    <div style={{
      padding: '10px 14px',
      background: '#fef2f2',
      color: '#b91c1c',
      border: '1px solid #fecaca',
      borderRadius: 8,
      fontSize: 13,
      display: 'flex', alignItems: 'center', gap: 6,
    }}>
      ❌ {msg}
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '10px 12px',
  borderRadius: 8,
  border: '1px solid #e2e8f0',
  fontSize: 14,
  fontFamily: 'inherit',
  boxSizing: 'border-box',
  outline: 'none',
};

const btnPrimary: React.CSSProperties = {
  width: '100%',
  padding: '12px 20px',
  borderRadius: 10,
  border: 'none',
  background: '#0f172a',
  color: '#fff',
  fontSize: 15,
  fontWeight: 700,
  cursor: 'pointer',
  fontFamily: 'inherit',
  marginTop: 4,
};

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const _link = Link;  // 避免未使用警告（以后可能用到）
