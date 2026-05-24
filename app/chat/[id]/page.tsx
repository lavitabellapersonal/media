'use client';

import { use, useState } from 'react';
import { ChatSidebar } from '@/components/chat/ChatSidebar';
import { ChatStream } from '@/components/chat/ChatStream';
import { ChatPreview } from '@/components/chat/ChatPreview';

export default function ChatSessionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  // 默认展开 preview——v3 是创作工具不是聊天工具,作品才是产物
  const [showPreview, setShowPreview] = useState(true);
  // trace 模式:默认关,只显示 user/assistant 对话核心;打开后看 thought/tool_call/tool_result
  const [showTrace, setShowTrace] = useState(false);

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: showPreview ? '260px 1fr 480px' : '260px 1fr',
        // 关键:显式设 rows 为 minmax(0, 1fr) — grid 默认 row 是 auto(content size),
        // 会被内容撑大导致父容器溢出。2026-05-14 修拖动问题。
        gridTemplateRows: 'minmax(0, 1fr)',
        height: '100%',
        minHeight: 0,
        overflow: 'hidden',
        background: '#ffffff',
        position: 'relative',
      }}
    >
      <ChatSidebar activeId={id} />

      {/* 右上角:trace 开关 + preview 开关。直接 absolute 浮在主区右上角,不再独占一行 step bar */}
      <div
        style={{
          position: 'absolute',
          top: 12,
          right: 14,
          display: 'flex',
          gap: 4,
          zIndex: 10,
        }}
      >
        <ToggleBtn
          active={showTrace}
          onClick={() => setShowTrace((v) => !v)}
          title={showTrace ? '隐藏思考过程 / 工具调用' : '显示思考过程 / 工具调用'}
        >
          {showTrace ? '🔍 trace ON' : '🔍 trace'}
        </ToggleBtn>
        <ToggleBtn
          active={showPreview}
          onClick={() => setShowPreview((v) => !v)}
          title={showPreview ? '隐藏作品预览' : '显示作品预览'}
        >
          {showPreview ? '隐藏预览 ▶' : '◀ 预览'}
        </ToggleBtn>
      </div>

      <ChatStream sessionId={id} showTrace={showTrace} />
      {showPreview && <ChatPreview sessionId={id} />}
    </div>
  );
}

function ToggleBtn({
  active,
  onClick,
  title,
  children,
}: {
  active: boolean;
  onClick: () => void;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      style={{
        padding: '4px 10px',
        background: active ? '#ececec' : '#ffffff',
        color: active ? '#0f172a' : '#6b7280',
        border: '1px solid #e5e7eb',
        borderRadius: 6,
        fontSize: 12,
        cursor: 'pointer',
        fontFamily: 'inherit',
        transition: 'background 0.12s',
      }}
      onMouseEnter={(e) => {
        if (!active) e.currentTarget.style.background = '#f3f4f6';
      }}
      onMouseLeave={(e) => {
        if (!active) e.currentTarget.style.background = '#ffffff';
      }}
    >
      {children}
    </button>
  );
}
