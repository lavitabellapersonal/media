'use client';

// Stage B image_ai 路径的核心 UI 组件
// 显示 post.scenePlan 数组(3-5 个画面要点),让用户:
//   - 看每个 scene 的 type / purpose / prompt_zh
//   - 看已生成的图(若有)
//   - 编辑 prompt(textarea)
//   - 点 "生成" / "重生" 单张

import { useState, useEffect } from 'react';
import { trpc } from '@/lib/trpc';
import type { ScenePlanItem, SceneType } from '@/lib/image2/scene-prompts';
import { SCENE_TYPE_LABEL, SCENE_TYPE_BG } from '@/lib/image2/scene-prompts';

export function ScenePlanner({
  postId,
  scenes,
  onChange,
}: {
  postId: string;
  scenes: ScenePlanItem[];
  /** 父组件传一个回调,生成完后刷新 ChatPreview */
  onChange: () => void;
}) {
  if (scenes.length === 0) {
    return (
      <div
        style={{
          padding: '14px 12px',
          background: '#fffbeb',
          border: '1px solid #fde68a',
          borderRadius: 8,
          fontSize: 12,
          color: '#92400e',
        }}
      >
        还没列分镜 — 在对话里跟 agent 说 "用 AI 配图(planVisualScenes)"
        触发,它会列 3-5 个画面让你确认。
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {scenes.map((scene, idx) => (
        <SceneCard
          key={scene.id}
          postId={postId}
          scene={scene}
          index={idx + 1}
          onChange={onChange}
        />
      ))}
      <div style={{ fontSize: 11, color: '#9ca3af', textAlign: 'center', marginTop: 4 }}>
        每张 ~55s · 串行生成 · 改 prompt 后点重生
      </div>
    </div>
  );
}

function SceneCard({
  postId,
  scene,
  index,
  onChange,
}: {
  postId: string;
  scene: ScenePlanItem;
  index: number;
  onChange: () => void;
}) {
  const [editingPrompt, setEditingPrompt] = useState<string | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const hasImage = !!scene.imageUrl;

  // Esc 关闭放大
  useEffect(() => {
    if (!zoomed) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomed(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoomed]);

  const genM = trpc.agentChat.generateImage2Scene.useMutation({
    onSuccess: () => {
      setEditingPrompt(null);
      onChange();
    },
    onError: (e) => alert('生成失败: ' + e.message),
  });
  const regenM = trpc.agentChat.regenerateImage2.useMutation({
    onSuccess: () => {
      setEditingPrompt(null);
      onChange();
    },
    onError: (e) => alert('重生失败: ' + e.message),
  });

  const isPending = genM.isPending || regenM.isPending;

  return (
    <div
      style={{
        border: '1px solid #e5e7eb',
        borderRadius: 10,
        overflow: 'hidden',
        background: '#fff',
      }}
    >
      {/* 头:type chip + 序号 + 操作按钮 */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 10px',
          background: '#fafafa',
          borderBottom: '1px solid #f3f4f6',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span
            style={{
              fontSize: 11,
              fontWeight: 600,
              padding: '3px 8px',
              borderRadius: 999,
              background: SCENE_TYPE_BG[scene.type],
              color: '#374151',
            }}
          >
            {SCENE_TYPE_LABEL[scene.type]}
          </span>
          <span style={{ fontSize: 12, color: '#9ca3af' }}>#{index} · {scene.id}</span>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          {!hasImage && (
            <button
              onClick={() => genM.mutate({ postId, sceneId: scene.id })}
              disabled={isPending}
              style={primaryBtn(isPending)}
            >
              {genM.isPending ? '⏳ ~55s' : '✨ 生成'}
            </button>
          )}
          {hasImage && (
            <button
              onClick={() =>
                regenM.mutate({
                  postId,
                  sceneId: scene.id,
                  newPromptZh: editingPrompt ?? undefined,
                })
              }
              disabled={isPending}
              style={secondaryBtn(isPending)}
            >
              {regenM.isPending ? '⏳ 重生中' : '🔄 重生'}
            </button>
          )}
        </div>
      </div>

      {/* 图片 / 占位 — 点击 → ZoomModal(同页面放大,不开新 tab) */}
      {hasImage ? (
        <div
          onClick={() => setZoomed(true)}
          title="点击放大 · Esc 或点空白处关闭"
          style={{ display: 'block', cursor: 'zoom-in' }}
        >
          <img
            src={`/${scene.imageUrl}`}
            alt={scene.purpose}
            style={{
              width: '100%',
              aspectRatio: '1 / 1',
              objectFit: 'cover',
              background: '#f8fafc',
              display: 'block',
            }}
          />
        </div>
      ) : (
        <div
          style={{
            aspectRatio: '1 / 1',
            background: '#f8fafc',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#cbd5e1',
            fontSize: 13,
            fontStyle: 'italic',
          }}
        >
          {genM.isPending ? '生成中…' : '未生成'}
        </div>
      )}

      {/* purpose */}
      <div
        style={{
          padding: '8px 12px 6px',
          fontSize: 12,
          color: '#374151',
          lineHeight: 1.5,
        }}
      >
        <span style={{ color: '#9ca3af', marginRight: 6 }}>用途</span>
        {scene.purpose || '(未填)'}
      </div>

      {/* prompt 显示 + 可编辑 */}
      <div style={{ padding: '0 12px 10px' }}>
        <div
          style={{
            fontSize: 11,
            color: '#9ca3af',
            marginBottom: 4,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span>prompt_zh(给 gpt-image-2)</span>
          {editingPrompt === null ? (
            <button
              onClick={() => setEditingPrompt(scene.prompt_zh)}
              style={tinyBtn}
            >
              编辑
            </button>
          ) : (
            <button onClick={() => setEditingPrompt(null)} style={tinyBtn}>
              取消
            </button>
          )}
        </div>
        {editingPrompt === null ? (
          <div
            style={{
              fontSize: 12,
              color: '#475569',
              background: '#f8fafc',
              padding: '8px 10px',
              borderRadius: 6,
              maxHeight: 96,
              overflow: 'auto',
              whiteSpace: 'pre-wrap',
              lineHeight: 1.5,
            }}
          >
            {scene.prompt_zh}
          </div>
        ) : (
          <textarea
            value={editingPrompt}
            onChange={(e) => setEditingPrompt(e.target.value)}
            disabled={isPending}
            placeholder="改 prompt(改完点上面重生)"
            style={{
              width: '100%',
              boxSizing: 'border-box',
              padding: 8,
              fontSize: 12,
              fontFamily: 'inherit',
              border: '1px solid #3b82f6',
              borderRadius: 6,
              minHeight: 80,
              resize: 'vertical',
              lineHeight: 1.5,
            }}
          />
        )}
      </div>

      {/* 生成时间元信息(已生成时) */}
      {hasImage && scene.generatedAt && (
        <div
          style={{
            fontSize: 10,
            color: '#cbd5e1',
            padding: '0 12px 8px',
          }}
        >
          生成于 {new Date(scene.generatedAt).toLocaleTimeString('zh-CN')} ·{' '}
          {scene.ms ? `${(scene.ms / 1000).toFixed(1)}s` : ''}
        </div>
      )}

      {/* ZoomModal · 全屏放大 · 点空白 / Esc / × 关闭 */}
      {zoomed && hasImage && (
        <div
          onClick={() => setZoomed(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15,23,42,0.85)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
            cursor: 'zoom-out',
          }}
          role="button"
          aria-label="点击或按 Esc 关闭"
        >
          {/* 关闭按钮(始终可见,避免万一无法点空白) */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              setZoomed(false);
            }}
            title="关闭(Esc)"
            style={{
              position: 'fixed',
              top: 20,
              right: 24,
              width: 40,
              height: 40,
              border: 'none',
              background: '#fff',
              borderRadius: '50%',
              fontSize: 20,
              fontWeight: 700,
              cursor: 'pointer',
              color: '#374151',
              zIndex: 1001,
              boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
            }}
          >
            ×
          </button>
          <img
            src={`/${scene.imageUrl}`}
            alt={scene.purpose}
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: '92vw',
              maxHeight: '88vh',
              objectFit: 'contain',
              borderRadius: 8,
              boxShadow: '0 4px 24px rgba(0,0,0,0.4)',
              cursor: 'default',
            }}
          />
          <div
            style={{
              position: 'fixed',
              bottom: 24,
              left: 0,
              right: 0,
              textAlign: 'center',
              color: '#cbd5e1',
              fontSize: 12,
            }}
          >
            点空白 · Esc · 右上 × 都能关闭
          </div>
        </div>
      )}
    </div>
  );
}

function primaryBtn(isPending: boolean): React.CSSProperties {
  return {
    padding: '4px 12px',
    fontSize: 12,
    fontWeight: 600,
    background: isPending ? '#cbd5e1' : '#0f172a',
    color: '#fff',
    border: 'none',
    borderRadius: 6,
    cursor: isPending ? 'wait' : 'pointer',
    fontFamily: 'inherit',
  };
}
function secondaryBtn(isPending: boolean): React.CSSProperties {
  return {
    padding: '4px 12px',
    fontSize: 12,
    background: '#fff',
    color: '#374151',
    border: '1px solid #e5e7eb',
    borderRadius: 6,
    cursor: isPending ? 'wait' : 'pointer',
    fontFamily: 'inherit',
  };
}
const tinyBtn: React.CSSProperties = {
  fontSize: 11,
  background: 'transparent',
  color: '#3b82f6',
  border: 'none',
  cursor: 'pointer',
  padding: 0,
  fontFamily: 'inherit',
};
