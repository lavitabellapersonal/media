'use client';

import Link from 'next/link';
import { useState } from 'react';
import { trpc } from '@/lib/trpc';
import { setCurrentAccountIdClient } from '@/lib/account-context';
import { VoiceCloneSection } from '@/components/settings/VoiceCloneSection';

interface FormDraft {
  id?: string;
  name: string;
  slogan: string;
  positioning: string;
  audience: string;
  voice: string;
  niches: string;   // 用 / 分隔
  avoidList: string;
  goals: string;
  isDefault: boolean;
}

const emptyDraft: FormDraft = {
  name: '',
  slogan: '',
  positioning: '',
  audience: '',
  voice: '',
  niches: '',
  avoidList: '',
  goals: '',
  isDefault: false,
};

export default function AccountsSettingsPage() {
  const utils = trpc.useUtils();
  const list = trpc.accounts.list.useQuery();

  const [editing, setEditing] = useState<FormDraft | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const createM = trpc.accounts.create.useMutation({
    onSuccess: async (acc) => {
      setCurrentAccountIdClient(acc.id);
      await utils.accounts.list.invalidate();
      await utils.accounts.getDefault.invalidate();
      setEditing(null);
      setErr(null);
    },
    onError: (e) => setErr(e.message),
  });
  const updateM = trpc.accounts.update.useMutation({
    onSuccess: async () => {
      await utils.accounts.list.invalidate();
      await utils.accounts.getDefault.invalidate();
      setEditing(null);
      setErr(null);
    },
    onError: (e) => setErr(e.message),
  });
  const setDefaultM = trpc.accounts.setDefault.useMutation({
    onSuccess: async (acc) => {
      setCurrentAccountIdClient(acc.id);
      await utils.accounts.list.invalidate();
      await utils.accounts.getDefault.invalidate();
    },
    onError: (e) => setErr(e.message),
  });
  const deleteM = trpc.accounts.delete.useMutation({
    onSuccess: async () => {
      await utils.accounts.list.invalidate();
      await utils.accounts.getDefault.invalidate();
    },
    onError: (e) => setErr(e.message),
  });

  const openCreate = () => {
    setEditing({ ...emptyDraft });
    setErr(null);
  };

  const openEdit = (id: string) => {
    const acc = list.data?.find(a => a.id === id);
    if (!acc) return;
    setEditing({
      id: acc.id,
      name: acc.name,
      slogan: acc.slogan,
      positioning: acc.positioning,
      audience: acc.audience,
      voice: acc.voice,
      niches: acc.niches.join(' / '),
      avoidList: acc.avoidList.join(' / '),
      goals: acc.goals,
      isDefault: acc.isDefault,
    });
    setErr(null);
  };

  const submit = () => {
    if (!editing) return;
    const payload = {
      name: editing.name.trim(),
      slogan: editing.slogan.trim(),
      positioning: editing.positioning.trim(),
      audience: editing.audience.trim(),
      voice: editing.voice.trim(),
      niches: editing.niches.split('/').map(s => s.trim()).filter(Boolean),
      avoidList: editing.avoidList.split('/').map(s => s.trim()).filter(Boolean),
      goals: editing.goals.trim(),
      isDefault: editing.isDefault,
    };
    if (editing.id) {
      updateM.mutate({ id: editing.id, ...payload });
    } else {
      createM.mutate(payload);
    }
  };

  const remove = (id: string, name: string) => {
    if (!confirm(`确定删除账号「${name}」？该账号的所有 posts / metrics / insights 会一并删除。`)) return;
    deleteM.mutate({ id });
  };

  return (
    <main style={{ maxWidth: 900, margin: '40px auto', padding: 24 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <Link href="/" style={backLinkStyle}>← 返回首页</Link>
        <h1 style={{ fontSize: 24, fontWeight: 800, margin: 0, flex: 1 }}>
          👥 账号管理
        </h1>
        <button style={btnPrimaryStyle} onClick={openCreate}>+ 新建账号</button>
      </div>

      {err && (
        <div style={errBox}>⚠️ {err}</div>
      )}

      {list.isLoading && <div style={{ color: '#64748b' }}>loading...</div>}

      {list.data && list.data.length === 0 && !editing && (
        <div style={emptyBox}>
          <div style={{ fontSize: 32 }}>🙋</div>
          <div style={{ fontSize: 16, fontWeight: 700, marginTop: 8 }}>还没有任何账号</div>
          <div style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>
            创建一个以开始
          </div>
          <button style={{ ...btnPrimaryStyle, marginTop: 16 }} onClick={openCreate}>+ 新建账号</button>
        </div>
      )}

      {/* 🎙️ 声音克隆(给当前默认账号) · 2026-05-16 v1 */}
      {list.data && list.data.length > 0 && <VoiceCloneSection />}

      {/* 列表 */}
      {list.data && list.data.length > 0 && (
        <div style={{ display: 'grid', gap: 12 }}>
          {list.data.map(a => (
            <div key={a.id} style={cardStyle}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 18, fontWeight: 700 }}>{a.name}</span>
                    {a.isDefault && <span style={badgeStyle}>⭐ 默认</span>}
                  </div>
                  <div style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>{a.slogan}</div>
                  {a.positioning && (
                    <div style={{ fontSize: 12, color: '#475569', marginTop: 6 }}>
                      <b>定位：</b>{a.positioning}
                    </div>
                  )}
                  {a.niches.length > 0 && (
                    <div style={{ fontSize: 12, color: '#475569', marginTop: 4 }}>
                      <b>主打：</b>{a.niches.join(' · ')}
                    </div>
                  )}
                </div>
                <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                  {!a.isDefault && (
                    <button
                      style={btnStyle}
                      onClick={() => setDefaultM.mutate({ id: a.id })}
                      title="设为默认账号"
                    >
                      设为默认
                    </button>
                  )}
                  <button style={btnStyle} onClick={() => openEdit(a.id)}>编辑</button>
                  <button
                    style={{ ...btnStyle, color: '#dc2626', borderColor: '#fecaca' }}
                    onClick={() => remove(a.id, a.name)}
                  >
                    删除
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 编辑抽屉 */}
      {editing && (
        <div
          style={modalBackdrop}
          onClick={() => setEditing(null)}
        >
          <div
            style={modalBox}
            onClick={e => e.stopPropagation()}
          >
            <h2 style={{ fontSize: 18, fontWeight: 700, margin: '0 0 16px' }}>
              {editing.id ? '编辑账号' : '新建账号'}
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <Field label="账号名 *">
                <input
                  style={inputStyle}
                  value={editing.name}
                  onChange={e => setEditing({ ...editing, name: e.target.value })}
                  placeholder="例：奇哥讲AI"
                />
              </Field>
              <Field label="Slogan">
                <input
                  style={inputStyle}
                  value={editing.slogan}
                  onChange={e => setEditing({ ...editing, slogan: e.target.value })}
                  placeholder="例：帮普通职场人用 AI 每天省 2 小时"
                />
              </Field>
              <Field label="定位（一句话说清账号是做什么的）">
                <textarea
                  style={{ ...inputStyle, minHeight: 52 }}
                  value={editing.positioning}
                  onChange={e => setEditing({ ...editing, positioning: e.target.value })}
                />
              </Field>
              <Field label="目标受众">
                <textarea
                  style={{ ...inputStyle, minHeight: 52 }}
                  value={editing.audience}
                  onChange={e => setEditing({ ...editing, audience: e.target.value })}
                />
              </Field>
              <Field label="调性 / 语气">
                <textarea
                  style={{ ...inputStyle, minHeight: 72 }}
                  value={editing.voice}
                  onChange={e => setEditing({ ...editing, voice: e.target.value })}
                  placeholder="例:同事感 + 口语化 · 重实操不讲原理 · 每篇换不同开头方式(反差吐槽 / 痛点疑问 / 数字钩子 轮流用) · 避免固定套路组合(时间+设备+地点 三件套)"
                />
                <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 4, lineHeight: 1.6 }}>
                  💡 写「多样化开头」和「避免套路组合」能让 AI 生成不重复(2026-05-16 去套路化 v1)
                </div>
              </Field>
              <Field label="主打方向（用 / 分隔）">
                <input
                  style={inputStyle}
                  value={editing.niches}
                  onChange={e => setEditing({ ...editing, niches: e.target.value })}
                  placeholder="AI 提效模板 / Excel 偷懒法 / ..."
                />
              </Field>
              <Field label="雷区 / 不碰的题（用 / 分隔）">
                <input
                  style={inputStyle}
                  value={editing.avoidList}
                  onChange={e => setEditing({ ...editing, avoidList: e.target.value })}
                  placeholder="技术深挖 / 玄学 / ..."
                />
              </Field>
              <Field label="阶段目标">
                <input
                  style={inputStyle}
                  value={editing.goals}
                  onChange={e => setEditing({ ...editing, goals: e.target.value })}
                  placeholder="例：Q2 起号到 1w 粉"
                />
              </Field>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={editing.isDefault}
                  onChange={e => setEditing({ ...editing, isDefault: e.target.checked })}
                />
                设为默认账号
              </label>
            </div>

            <div style={{ display: 'flex', gap: 8, marginTop: 20, justifyContent: 'flex-end' }}>
              <button style={btnStyle} onClick={() => setEditing(null)}>取消</button>
              <button
                style={btnPrimaryStyle}
                onClick={submit}
                disabled={createM.isPending || updateM.isPending || !editing.name.trim()}
              >
                {createM.isPending || updateM.isPending ? '保存中...' : (editing.id ? '保存' : '创建')}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label style={{ display: 'block' }}>
      <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600, marginBottom: 6 }}>{label}</div>
      {children}
    </label>
  );
}

const backLinkStyle: React.CSSProperties = {
  fontSize: 13,
  color: '#64748b',
  textDecoration: 'none',
};

const cardStyle: React.CSSProperties = {
  background: '#fff',
  border: '1px solid #e2e8f0',
  borderRadius: 12,
  padding: 16,
};

const badgeStyle: React.CSSProperties = {
  fontSize: 11,
  padding: '2px 8px',
  borderRadius: 999,
  background: '#fef3c7',
  color: '#92400e',
  fontWeight: 600,
};

const btnStyle: React.CSSProperties = {
  padding: '6px 12px',
  fontSize: 12,
  borderRadius: 8,
  border: '1px solid #e2e8f0',
  background: '#fff',
  cursor: 'pointer',
  fontFamily: 'inherit',
};

const btnPrimaryStyle: React.CSSProperties = {
  ...btnStyle,
  background: '#0f172a',
  color: '#fff',
  borderColor: '#0f172a',
  fontSize: 13,
  padding: '8px 16px',
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '8px 12px',
  borderRadius: 8,
  border: '1px solid #e2e8f0',
  fontSize: 14,
  fontFamily: 'inherit',
  boxSizing: 'border-box',
  resize: 'vertical',
};

const errBox: React.CSSProperties = {
  padding: 12,
  borderRadius: 8,
  background: '#fef2f2',
  border: '1px solid #fecaca',
  color: '#b91c1c',
  fontSize: 13,
  marginBottom: 16,
};

const emptyBox: React.CSSProperties = {
  padding: 40,
  textAlign: 'center',
  border: '2px dashed #e2e8f0',
  borderRadius: 12,
  background: '#f8fafc',
};

const modalBackdrop: React.CSSProperties = {
  position: 'fixed',
  inset: 0,
  background: 'rgba(0,0,0,0.4)',
  zIndex: 1000,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 20,
};

const modalBox: React.CSSProperties = {
  background: '#fff',
  borderRadius: 14,
  padding: 24,
  maxWidth: 600,
  width: '100%',
  maxHeight: '90vh',
  overflowY: 'auto',
};
