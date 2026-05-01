'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { trpc } from '@/lib/trpc';
import type { Severity, UserDictOverride } from '@/lib/banned-words';
import BannedWordsHint from '@/components/BannedWordsHint';

export default function BannedWordsSettingsPage() {
  const utils = trpc.useUtils();
  const catQ = trpc.bannedWords.categories.useQuery();
  const overrideQ = trpc.bannedWords.getOverride.useQuery();

  const [disabledWords, setDisabledWords] = useState<Set<string>>(new Set());
  const [severityOverrides, setSeverityOverrides] = useState<Record<string, Severity>>({});
  const [customWords, setCustomWords] = useState<UserDictOverride['customWords']>([]);
  const [newCustom, setNewCustom] = useState('');
  const [newCustomSev, setNewCustomSev] = useState<Severity>('warn');
  const [testText, setTestText] = useState('');
  const [openCats, setOpenCats] = useState<Set<string>>(new Set());

  // 初始化 / 同步远端
  useEffect(() => {
    if (overrideQ.data) {
      setDisabledWords(new Set(overrideQ.data.disabledWords));
      setSeverityOverrides(overrideQ.data.severityOverrides);
      setCustomWords(overrideQ.data.customWords);
    }
  }, [overrideQ.data]);

  const saveM = trpc.bannedWords.upsertOverride.useMutation({
    onSuccess: async () => {
      await Promise.all([
        utils.bannedWords.getOverride.invalidate(),
        utils.bannedWords.getDict.invalidate(),
      ]);
    },
  });

  const save = () => {
    saveM.mutate({
      disabledWords: Array.from(disabledWords),
      severityOverrides,
      customWords,
    });
  };

  const toggleDisable = (w: string) => {
    setDisabledWords(s => {
      const n = new Set(s);
      if (n.has(w)) n.delete(w); else n.add(w);
      return n;
    });
  };
  const setSev = (w: string, sev: Severity | null) => {
    setSeverityOverrides(o => {
      const n = { ...o };
      if (sev == null) delete n[w];
      else n[w] = sev;
      return n;
    });
  };
  const toggleCat = (id: string) => {
    setOpenCats(s => {
      const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n;
    });
  };
  const addCustom = () => {
    const w = newCustom.trim();
    if (!w) return;
    if (customWords.find(c => c.word === w)) return;
    setCustomWords([...customWords, { word: w, severity: newCustomSev }]);
    setNewCustom('');
  };
  const removeCustom = (w: string) => setCustomWords(customWords.filter(c => c.word !== w));

  const dirty = useMemo(() => {
    if (!overrideQ.data) return false;
    const orig = overrideQ.data;
    if (disabledWords.size !== orig.disabledWords.length) return true;
    for (const w of orig.disabledWords) if (!disabledWords.has(w)) return true;
    if (JSON.stringify(severityOverrides) !== JSON.stringify(orig.severityOverrides)) return true;
    if (JSON.stringify(customWords) !== JSON.stringify(orig.customWords)) return true;
    return false;
  }, [disabledWords, severityOverrides, customWords, overrideQ.data]);

  if (overrideQ.error) {
    return (
      <main style={{ padding: 40 }}>
        <div style={{ color: '#b91c1c', marginBottom: 12 }}>❌ {overrideQ.error.message}</div>
        <Link href="/" style={{ color: '#2563eb' }}>← 返回首页</Link>
      </main>
    );
  }

  return (
    <main style={{ maxWidth: 960, margin: '24px auto', padding: '0 20px 80px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
        <Link href="/" style={{ fontSize: 13, color: '#64748b', textDecoration: 'none' }}>← 返回</Link>
        <h1 style={{ fontSize: 22, fontWeight: 800, margin: 0 }}>🛡 违禁词设置</h1>
        <div style={{ flex: 1 }} />
        <button
          style={{
            ...btnPrimary,
            opacity: dirty ? 1 : 0.5,
          }}
          onClick={save}
          disabled={!dirty || saveM.isPending}
        >
          {saveM.isPending ? '保存中...' : dirty ? '💾 保存' : '✓ 已保存'}
        </button>
      </div>

      <section style={card}>
        <div style={cardTitle}>🧪 粘贴测试</div>
        <textarea
          value={testText}
          onChange={e => setTestText(e.target.value)}
          placeholder="粘贴一段正文测试你当前设置下会命中哪些词..."
          style={{ ...inputStyle, minHeight: 80 }}
        />
        {testText.trim().length > 0 && (
          <div style={{ marginTop: 8 }}>
            <BannedWordsHint text={testText} />
            {/* 如果没命中，上面组件不渲染，补一条 OK 提示 */}
          </div>
        )}
      </section>

      <section style={card}>
        <div style={cardTitle}>➕ 自定义词</div>
        <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
          <input
            style={{ ...inputStyle, flex: 1 }}
            value={newCustom}
            onChange={e => setNewCustom(e.target.value)}
            placeholder="输入自定义屏蔽词"
            onKeyDown={e => { if (e.key === 'Enter') addCustom(); }}
          />
          <select value={newCustomSev} onChange={e => setNewCustomSev(e.target.value as Severity)} style={selectStyle}>
            <option value="warn">⚠️ warn</option>
            <option value="block">⛔ block</option>
          </select>
          <button style={btnSecondary} onClick={addCustom}>添加</button>
        </div>
        {customWords.length === 0 ? (
          <div style={{ fontSize: 12, color: '#64748b' }}>尚未添加自定义词。</div>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {customWords.map(c => (
              <span key={c.word} style={pill(c.severity)}>
                {c.severity === 'block' ? '⛔' : '⚠️'} {c.word}
                <button
                  onClick={() => removeCustom(c.word)}
                  style={{
                    marginLeft: 6, background: 'transparent', border: 'none',
                    cursor: 'pointer', color: 'inherit', fontSize: 12,
                  }}
                  aria-label="remove"
                >×</button>
              </span>
            ))}
          </div>
        )}
      </section>

      <section style={card}>
        <div style={cardTitle}>📚 默认词库（{catQ.data?.categories.length ?? 0} 分类）</div>
        {catQ.data?.categories.map(cat => {
          const open = openCats.has(cat.id);
          return (
            <div key={cat.id} style={{ borderTop: '1px solid #f1f5f9', padding: '10px 0' }}>
              <button
                onClick={() => toggleCat(cat.id)}
                style={{
                  width: '100%', textAlign: 'left', background: 'transparent',
                  border: 'none', padding: 0, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8,
                }}
              >
                <span style={{ fontSize: 12, color: '#64748b' }}>{open ? '▼' : '▶'}</span>
                <span style={{ fontSize: 14, fontWeight: 700 }}>{cat.label}</span>
                <span style={pill(cat.severity)}>
                  {cat.severity === 'block' ? '⛔ block' : '⚠️ warn'}
                </span>
                <span style={{ fontSize: 11, color: '#94a3b8', marginLeft: 'auto' }}>{cat.words.length} 词</span>
              </button>
              {open && (
                <div style={{ marginTop: 8, paddingLeft: 20 }}>
                  <div style={{ fontSize: 11, color: '#64748b', marginBottom: 6 }}>{cat.description}</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {cat.words.map(w => {
                      const disabled = disabledWords.has(w);
                      const sev = severityOverrides[w] ?? cat.severity;
                      return (
                        <div
                          key={w}
                          style={{
                            display: 'inline-flex', alignItems: 'center', gap: 4,
                            padding: '3px 8px', borderRadius: 6,
                            border: '1px solid #e2e8f0',
                            background: disabled ? '#f1f5f9' : '#fff',
                            textDecoration: disabled ? 'line-through' : 'none',
                            color: disabled ? '#94a3b8' : '#0f172a',
                            fontSize: 12,
                          }}
                        >
                          <span>{w}</span>
                          {!disabled && (
                            <select
                              value={sev}
                              onChange={e => setSev(w, e.target.value as Severity)}
                              style={{ fontSize: 10, border: 'none', background: 'transparent', cursor: 'pointer' }}
                            >
                              <option value="warn">⚠️</option>
                              <option value="block">⛔</option>
                            </select>
                          )}
                          <button
                            onClick={() => toggleDisable(w)}
                            style={{
                              background: 'transparent', border: 'none', cursor: 'pointer',
                              fontSize: 10, color: '#64748b', padding: 0, marginLeft: 2,
                            }}
                            title={disabled ? '重新启用' : '禁用该词'}
                          >
                            {disabled ? '↺' : '×'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </section>
    </main>
  );
}

const card: React.CSSProperties = {
  background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12,
  padding: 16, marginBottom: 16,
};
const cardTitle: React.CSSProperties = {
  fontSize: 14, fontWeight: 700, marginBottom: 10, color: '#334155',
};
const inputStyle: React.CSSProperties = {
  width: '100%', padding: '8px 10px', borderRadius: 8,
  border: '1px solid #e2e8f0', fontSize: 13, fontFamily: 'inherit',
  boxSizing: 'border-box', resize: 'vertical',
};
const selectStyle: React.CSSProperties = {
  padding: '8px 10px', borderRadius: 8, border: '1px solid #e2e8f0',
  fontSize: 13, fontFamily: 'inherit', background: '#fff',
};
const btnPrimary: React.CSSProperties = {
  padding: '8px 16px', borderRadius: 8, border: 'none',
  background: '#0f172a', color: '#fff', fontSize: 13,
  fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
};
const btnSecondary: React.CSSProperties = {
  padding: '8px 14px', borderRadius: 8,
  border: '1px solid #e2e8f0', background: '#fff', color: '#0f172a',
  fontSize: 13, cursor: 'pointer', fontFamily: 'inherit',
};
function pill(sev: Severity): React.CSSProperties {
  const base = sev === 'block'
    ? { bg: '#fef2f2', color: '#b91c1c', border: '#fecaca' }
    : { bg: '#fefce8', color: '#a16207', border: '#fde68a' };
  return {
    display: 'inline-flex', alignItems: 'center', padding: '2px 8px',
    borderRadius: 999, background: base.bg, color: base.color,
    border: `1px solid ${base.border}`, fontSize: 11, fontWeight: 600,
  };
}
