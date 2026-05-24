'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { trpc } from '@/lib/trpc';

const STEP_LABEL: Record<string, string> = {
  brief: '选题',
  mediaType: '类型',
  generate: '生成',
  media: '媒体',
  publish: '发布',
  review: '复盘',
};

export function ChatSidebar({
  activeId,
  style,
}: {
  activeId: string;
  style?: React.CSSProperties;
}) {
  const router = useRouter();
  const utils = trpc.useUtils();
  const list = trpc.agentChat.listSessions.useQuery({ limit: 100 });
  const createM = trpc.agentChat.createSession.useMutation({
    onSuccess: ({ sessionId }) => {
      void utils.agentChat.listSessions.invalidate();
      router.push(`/chat/${sessionId}`);
    },
  });
  const deleteM = trpc.agentChat.deleteSession.useMutation({
    onSuccess: () => void utils.agentChat.listSessions.invalidate(),
  });

  const items = list.data ?? [];

  return (
    <aside
      style={{
        ...style,
        background: '#f9f9f9',
        display: 'flex',
        flexDirection: 'column',
        minHeight: 0,
      }}
    >
      <div style={{ padding: 12 }}>
        <button
          onClick={() => createM.mutate({})}
          disabled={createM.isPending}
          style={{
            width: '100%',
            padding: '10px 12px',
            background: '#ffffff',
            color: '#0f172a',
            border: '1px solid #e5e7eb',
            borderRadius: 10,
            fontSize: 14,
            fontWeight: 500,
            cursor: createM.isPending ? 'wait' : 'pointer',
            fontFamily: 'inherit',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            transition: 'background 0.15s',
          }}
          onMouseEnter={(e) => {
            if (!createM.isPending) e.currentTarget.style.background = '#f3f4f6';
          }}
          onMouseLeave={(e) => {
            if (!createM.isPending) e.currentTarget.style.background = '#ffffff';
          }}
        >
          <span style={{ fontSize: 16, lineHeight: 1 }}>＋</span>
          <span>{createM.isPending ? '创建中…' : '新建对话'}</span>
        </button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: 8 }}>
        {list.isLoading && (
          <div style={{ padding: 16, fontSize: 12, color: '#94a3b8' }}>
            加载中...
          </div>
        )}
        {!list.isLoading && items.length === 0 && (
          <div
            style={{
              padding: 24,
              fontSize: 12,
              color: '#94a3b8',
              textAlign: 'center',
            }}
          >
            还没有对话。点上方「+ 新建对话」开始第一篇。
          </div>
        )}
        {items.map((s) => {
          const isActive = s.id === activeId;
          const stepLabel = STEP_LABEL[s.currentStep] ?? s.currentStep;
          return (
            <div
              key={s.id}
              style={{
                position: 'relative',
                marginBottom: 2,
                borderRadius: 8,
                background: isActive ? '#ececec' : 'transparent',
                cursor: 'pointer',
                transition: 'background 0.12s',
              }}
              onMouseEnter={(e) => {
                if (!isActive) e.currentTarget.style.background = '#f0f0f0';
              }}
              onMouseLeave={(e) => {
                if (!isActive) e.currentTarget.style.background = 'transparent';
              }}
            >
              <Link
                href={`/chat/${s.id}`}
                style={{
                  display: 'block',
                  textDecoration: 'none',
                  color: 'inherit',
                  padding: '8px 12px',
                  paddingRight: 32,
                }}
              >
                <div
                  style={{
                    fontSize: 14,
                    fontWeight: 400,
                    color: '#0f172a',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    lineHeight: 1.4,
                  }}
                >
                  {s.post?.title || s.title}
                </div>
                <div
                  style={{
                    fontSize: 11,
                    color: '#9ca3af',
                    marginTop: 2,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <span>{stepLabel}</span>
                  {/* 2026-05-19 v8 · video(4 种 videoType)+ legacy short_video/long_video 显示图标 */}
                  {s.post && (s.post.contentForm === 'video' || s.post.contentForm === 'short_video' || s.post.contentForm === 'long_video') && (() => {
                    const vt =
                      s.post.videoType ??
                      (s.post.contentForm === 'short_video' ? 'classic_text_overlay'
                        : s.post.contentForm === 'long_video' ? 'tools_list'
                        : null);
                    const icon = vt === 'classic_text_overlay' ? '📰'
                      : vt === 'ppt_diagram' ? '📊'
                      : vt === 'screen_demo' ? '💻'
                      : vt === 'tools_list' ? '🛠'
                      : '🎬';  // 兜底:contentForm=video 但 videoType 未填(等用户 confirm_video_type)
                    const label = vt === 'classic_text_overlay' ? '经典视频'
                      : vt === 'ppt_diagram' ? 'PPT 图解'
                      : vt === 'screen_demo' ? '系统演示'
                      : vt === 'tools_list' ? '工具盘点'
                      : '视频(未选风格)';
                    return <span title={label}>{icon}</span>;
                  })()}
                  {s.post && s.post.contentForm === 'image_ai' && (
                    <span title="AI 图">🎨</span>
                  )}
                  {s.post && s.post.contentForm === 'text' && (
                    <span title="纯文字">📝</span>
                  )}
                </div>
              </Link>
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (!confirm(`删除会话「${s.post?.title || s.title}」?\nPost 默认保留(在 /next 仍可见)。`)) return;
                  deleteM.mutate({ id: s.id, keepPost: true });
                }}
                title="删除"
                style={{
                  position: 'absolute',
                  top: 8,
                  right: 6,
                  width: 22,
                  height: 22,
                  border: 'none',
                  background: 'transparent',
                  color: '#9ca3af',
                  cursor: 'pointer',
                  fontSize: 16,
                  borderRadius: 4,
                  lineHeight: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = '#e5e7eb';
                  e.currentTarget.style.color = '#374151';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'transparent';
                  e.currentTarget.style.color = '#9ca3af';
                }}
              >
                ×
              </button>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
