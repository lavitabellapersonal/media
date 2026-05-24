'use client';

// /settings/display · 显示设置
//
// 目前只有「字体大小」一项。后续可加 主题色 / 紧凑模式 等。

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  type FontScale,
  FONT_SCALE_LABELS,
  FONT_SCALE_VALUES,
  readFontScale,
  writeFontScale,
} from '@/components/FontScaleProvider';

const SCALES: FontScale[] = ['small', 'normal', 'large', 'xl'];

export default function DisplaySettingsPage() {
  const [scale, setScale] = useState<FontScale>('large');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setScale(readFontScale());
    setMounted(true);
  }, []);

  const handlePick = (s: FontScale) => {
    setScale(s);
    writeFontScale(s);
  };

  return (
    <div
      style={{
        maxWidth: 800,
        margin: '0 auto',
        padding: '32px 24px 80px',
        color: '#0f172a',
        fontSize: 14,
      }}
    >
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 28,
          paddingBottom: 18,
          borderBottom: '1px solid #e2e8f0',
        }}
      >
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 6 }}>
            🔤 显示设置
          </h1>
          <div style={{ color: '#64748b', fontSize: 13 }}>
            字体大小 · 调整后全局生效(包括 chat / 设置 / 导入页)
          </div>
        </div>
        <Link
          href="/chat"
          style={{
            padding: '8px 14px',
            border: '1px solid #cbd5e1',
            borderRadius: 6,
            background: '#fff',
            color: '#0f172a',
            textDecoration: 'none',
            fontSize: 13,
          }}
        >
          ← 返回 chat
        </Link>
      </header>

      <section style={{ marginBottom: 24 }}>
        <h2
          style={{
            fontSize: 16,
            fontWeight: 600,
            marginBottom: 12,
          }}
        >
          字体大小
        </h2>
        <div style={{ color: '#64748b', fontSize: 12, marginBottom: 14, lineHeight: 1.7 }}>
          按 Claude / GPT 网页端的可读字号设计 ·{' '}
          调整后保存到本地浏览器(localStorage),不同浏览器需要分别设置。
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 1fr)',
            gap: 12,
          }}
        >
          {SCALES.map((s) => {
            const active = mounted && scale === s;
            return (
              <button
                key={s}
                onClick={() => handlePick(s)}
                style={{
                  padding: '16px 18px',
                  borderRadius: 10,
                  border: active ? '2px solid #2563eb' : '1px solid #e2e8f0',
                  background: active ? '#eff6ff' : '#fff',
                  color: '#0f172a',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.12s',
                  fontFamily: 'inherit',
                }}
              >
                <div
                  style={{
                    fontSize: 15,
                    fontWeight: 600,
                    marginBottom: 6,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <span>{FONT_SCALE_LABELS[s]}</span>
                  {active && <span style={{ color: '#2563eb', fontSize: 13 }}>✓</span>}
                </div>
                <div
                  style={{
                    fontSize: 12,
                    color: '#64748b',
                    marginBottom: 6,
                  }}
                >
                  缩放因子 {Math.round(FONT_SCALE_VALUES[s] * 100)}%
                </div>
                <div
                  style={{
                    // 用 transform 在卡片里给个相对预览(纯视觉,不真的 zoom 这块)
                    fontSize: 13 * FONT_SCALE_VALUES[s],
                    lineHeight: 1.55,
                    color: '#475569',
                    padding: '8px 10px',
                    background: '#f8fafc',
                    borderRadius: 6,
                  }}
                >
                  Preview: 我用 AI 做了一份周报,主管秒回 ok
                </div>
              </button>
            );
          })}
        </div>

        <div
          style={{
            marginTop: 18,
            padding: 12,
            background: '#fef3c7',
            border: '1px solid #fde68a',
            borderRadius: 6,
            fontSize: 12,
            color: '#78350f',
            lineHeight: 1.7,
          }}
        >
          💡 <strong>实现说明 + 推荐做法</strong>
          <div style={{ marginTop: 6 }}>
            本设置用 CSS <code style={{ background: '#fff', padding: '0 4px', borderRadius: 3 }}>zoom</code>{' '}
            做全局缩放。系统默认 <strong>正常 · 100%</strong>(已修复:之前默认 large 在 100% 浏览器缩放下会让 chat 出现纵向滚动条)。
          </div>
          <div style={{ marginTop: 6 }}>
            如果觉得字小,<strong>更推荐用浏览器原生缩放</strong>(<code style={{ background: '#fff', padding: '0 4px', borderRadius: 3 }}>⌘ +</code> /
            <code style={{ background: '#fff', padding: '0 4px', borderRadius: 3 }}>Ctrl +</code>),它跟 layout 完全兼容,且会被浏览器记住。
          </div>
          <div style={{ marginTop: 6 }}>
            本设置适合 <strong>“紧凑显示”</strong>(选 small 把全系统缩到 90%,塞更多内容到一屏)的场景。
          </div>
        </div>
      </section>
    </div>
  );
}
