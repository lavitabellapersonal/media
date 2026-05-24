// 2026-05-24 v13 P0.2 + P2.1 · admin 邀请码管理页
//
// 入口:用户菜单只有 admin 才看见 / 直接访问 /admin/invites
// 权限:走 trpc.auth.listInviteCodes / createInviteCode / revokeInviteCode(isAdminProcedure 校验)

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

const CODE_STYLE = {
  fontFamily: 'ui-monospace, SFMono-Regular, monospace',
  fontWeight: 700,
  fontSize: 14,
  color: '#0f172a',
} as const;

export default function AdminInvitesPage() {
  const listQ = trpc.auth.listInviteCodes.useQuery();
  const createM = trpc.auth.createInviteCode.useMutation({
    onSuccess: () => listQ.refetch(),
  });
  const revokeM = trpc.auth.revokeInviteCode.useMutation({
    onSuccess: () => listQ.refetch(),
  });
  const [note, setNote] = useState('');
  const [days, setDays] = useState(7);
  const [newCode, setNewCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  function copy(text: string) {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  async function handleCreate() {
    try {
      const r = await createM.mutateAsync({
        note: note.trim() || undefined,
        expiresInDays: days,
      });
      setNewCode(r.code);
      setNote('');
    } catch (err) {
      alert('生成失败:' + (err as Error).message);
    }
  }

  async function handleRevoke(id: string, code: string) {
    if (!confirm(`确认撤销邀请码 "${code}"?撤销后此码不能再用于注册`)) return;
    await revokeM.mutateAsync({ inviteId: id });
  }

  // admin 校验错误(非 admin 访问)
  if (listQ.error?.data?.code === 'FORBIDDEN' || listQ.error?.data?.code === 'UNAUTHORIZED') {
    return (
      <main style={{ maxWidth: 600, margin: '60px auto', padding: 24, textAlign: 'center' }}>
        <h1>⛔ 没权限</h1>
        <p style={{ color: '#64748b' }}>仅 admin 可访问此页 · 检查 ADMIN_USERNAMES env 配置</p>
        <Link href="/" style={{ color: '#3b82f6' }}>← 回首页</Link>
      </main>
    );
  }

  const codes = listQ.data ?? [];
  const active = codes.filter((c) => c.status === 'active');
  const used = codes.filter((c) => c.status === 'used');
  const revoked = codes.filter((c) => c.status === 'revoked');
  const expired = codes.filter((c) => c.status === 'expired');

  return (
    <main style={{ maxWidth: 900, margin: '40px auto', padding: '0 20px 80px', fontFamily: 'inherit', color: '#0f172a' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, margin: 0 }}>🔑 邀请码管理</h1>
        <Link href="/" style={{ fontSize: 13, color: '#3b82f6' }}>← 回首页</Link>
      </div>
      <p style={{ color: '#64748b', fontSize: 14, marginBottom: 20 }}>
        v13 P0.2 · 团队多用户注册必须用邀请码 · 生成后发给团队成员 · 一次性使用 · 默认 7 天过期
      </p>

      {/* 新生成 · 一次性显示 */}
      {newCode && (
        <div style={{...SECTION, background: '#ecfdf5', borderColor: '#6ee7b7'}}>
          <h2 style={{margin: '0 0 10px', fontSize: 16, color: '#065f46'}}>✅ 邀请码生成成功</h2>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', background: '#fff', padding: 12, borderRadius: 8, border: '1px solid #a7f3d0' }}>
            <code style={{...CODE_STYLE, flex: 1, fontSize: 18, color: '#065f46'}}>{newCode}</code>
            <button
              onClick={() => copy(newCode)}
              style={{ padding: '6px 14px', background: '#0f172a', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600, fontSize: 13 }}
            >
              {copied ? '✓ 已复制' : '📋 复制'}
            </button>
          </div>
          <p style={{margin: '10px 0 0', fontSize: 13, color: '#065f46'}}>
            把这串复制发给团队成员 · 他们在登录页点「注册」时输入 · {days} 天后过期
          </p>
          <button
            onClick={() => setNewCode(null)}
            style={{ marginTop: 10, padding: '4px 12px', background: '#fff', color: '#065f46', border: '1px solid #6ee7b7', borderRadius: 5, fontSize: 12, cursor: 'pointer', fontFamily: 'inherit' }}
          >
            知道了
          </button>
        </div>
      )}

      {/* 生成表单 */}
      <div style={SECTION}>
        <h2 style={{margin: '0 0 12px', fontSize: 16}}>+ 生成新邀请码</h2>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="备注(发给谁 · 如「张三 13800138000」)"
            maxLength={200}
            style={{ flex: 1, minWidth: 200, padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13, fontFamily: 'inherit' }}
          />
          <select
            value={days}
            onChange={(e) => setDays(parseInt(e.target.value, 10))}
            style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13, fontFamily: 'inherit' }}
          >
            <option value={1}>1 天</option>
            <option value={3}>3 天</option>
            <option value={7}>7 天(默认)</option>
            <option value={14}>14 天</option>
            <option value={30}>30 天</option>
          </select>
          <button
            onClick={handleCreate}
            disabled={createM.isPending}
            style={{ padding: '8px 18px', background: '#0f172a', color: '#fff', border: 'none', borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: createM.isPending ? 'wait' : 'pointer', fontFamily: 'inherit', opacity: createM.isPending ? 0.5 : 1 }}
          >
            {createM.isPending ? '⏳ 生成中…' : '+ 生成'}
          </button>
        </div>
      </div>

      {/* 状态汇总 */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, marginBottom: 20 }}>
        <StatBox label="🟢 active" value={active.length} color="#16a34a" />
        <StatBox label="✓ 已用" value={used.length} color="#3b82f6" />
        <StatBox label="⏰ 过期" value={expired.length} color="#94a3b8" />
        <StatBox label="🚫 撤销" value={revoked.length} color="#b91c1c" />
      </div>

      {/* 列表 · active 在最前 */}
      <div style={SECTION}>
        <h2 style={{margin: '0 0 12px', fontSize: 16}}>邀请码列表</h2>
        {listQ.isLoading ? (
          <div style={{ color: '#94a3b8', padding: '12px 0' }}>加载中…</div>
        ) : codes.length === 0 ? (
          <div style={{ color: '#94a3b8', padding: '12px 0' }}>还没有邀请码 · 点上面「+ 生成新邀请码」</div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #e2e8f0', color: '#64748b', fontWeight: 600 }}>
                <th style={{ textAlign: 'left', padding: '8px 6px' }}>状态</th>
                <th style={{ textAlign: 'left', padding: '8px 6px' }}>邀请码</th>
                <th style={{ textAlign: 'left', padding: '8px 6px' }}>备注</th>
                <th style={{ textAlign: 'left', padding: '8px 6px' }}>过期时间</th>
                <th style={{ textAlign: 'left', padding: '8px 6px' }}>被谁用了</th>
                <th style={{ textAlign: 'right', padding: '8px 6px' }}>操作</th>
              </tr>
            </thead>
            <tbody>
              {[...active, ...used, ...expired, ...revoked].map((c) => (
                <tr key={c.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '10px 6px' }}><StatusBadge status={c.status} /></td>
                  <td style={{ padding: '10px 6px' }}><code style={CODE_STYLE}>{c.code}</code></td>
                  <td style={{ padding: '10px 6px', color: '#64748b' }}>{c.note ?? '—'}</td>
                  <td style={{ padding: '10px 6px', color: '#64748b', fontSize: 12 }}>
                    {new Date(c.expiresAt).toLocaleString('zh-CN', { dateStyle: 'short', timeStyle: 'short' })}
                  </td>
                  <td style={{ padding: '10px 6px', color: '#64748b', fontSize: 12 }}>
                    {c.usedByUser
                      ? `${c.usedByUser.displayName ?? c.usedByUser.username} (@${c.usedByUser.username})`
                      : '—'}
                  </td>
                  <td style={{ padding: '10px 6px', textAlign: 'right' }}>
                    {c.status === 'active' && (
                      <button
                        onClick={() => handleRevoke(c.id, c.code)}
                        disabled={revokeM.isPending}
                        style={{ padding: '3px 10px', background: '#fff', color: '#b91c1c', border: '1px solid #fecaca', borderRadius: 5, fontSize: 11, cursor: 'pointer', fontFamily: 'inherit' }}
                      >
                        撤销
                      </button>
                    )}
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

function StatBox({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div style={{
      background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: 14, textAlign: 'center',
    }}>
      <div style={{ fontSize: 11, color: '#64748b', marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 700, color }}>{value}</div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, { bg: string; fg: string; label: string }> = {
    active: { bg: '#dcfce7', fg: '#166534', label: '🟢 可用' },
    used: { bg: '#dbeafe', fg: '#1e40af', label: '✓ 已用' },
    expired: { bg: '#f1f5f9', fg: '#64748b', label: '⏰ 过期' },
    revoked: { bg: '#fee2e2', fg: '#b91c1c', label: '🚫 撤销' },
  };
  const s = styles[status] ?? styles.active;
  return (
    <span style={{
      display: 'inline-block', padding: '2px 8px', background: s.bg, color: s.fg,
      borderRadius: 12, fontSize: 11, fontWeight: 600,
    }}>
      {s.label}
    </span>
  );
}
