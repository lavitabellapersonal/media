'use client';

import type { ChatStep } from '@prisma/client';
import { trpc } from '@/lib/trpc';

const STEPS: { id: ChatStep; label: string; emoji: string }[] = [
  { id: 'brief', label: '选题', emoji: '🎯' },
  { id: 'mediaType', label: '类型', emoji: '🧭' },
  { id: 'generate', label: '生成', emoji: '✨' },
  { id: 'media', label: '媒体', emoji: '🎨' },
  { id: 'publish', label: '发布', emoji: '🚀' },
  { id: 'review', label: '复盘', emoji: '📊' },
];

export function ChatStepBar({
  sessionId,
  style,
}: {
  sessionId: string;
  style?: React.CSSProperties;
}) {
  const utils = trpc.useUtils();
  const sessQ = trpc.agentChat.getSession.useQuery(
    { id: sessionId },
    { refetchInterval: 2000 },
  );
  const transitM = trpc.agentChat.transitionStep.useMutation({
    onSuccess: () => {
      void utils.agentChat.getSession.invalidate({ id: sessionId });
      void utils.agentChat.listSessions.invalidate();
    },
  });

  const current = sessQ.data?.session?.currentStep ?? 'brief';
  const currentIdx = STEPS.findIndex((s) => s.id === current);

  return (
    <header
      style={{
        ...style,
        background: '#ffffff',
        borderBottom: '1px solid #f3f4f6',
        display: 'flex',
        alignItems: 'center',
        padding: '0 16px',
        gap: 2,
      }}
    >
      {STEPS.map((step, idx) => {
        const isActive = step.id === current;
        const isPast = idx < currentIdx;
        return (
          <div
            key={step.id}
            style={{ display: 'flex', alignItems: 'center', gap: 2 }}
          >
            <button
              onClick={() => {
                if (!sessQ.data) return;
                if (step.id === current) return;
                transitM.mutate({ sessionId, step: step.id });
              }}
              disabled={transitM.isPending}
              style={{
                padding: '6px 14px',
                fontSize: 13,
                fontWeight: isActive ? 600 : isPast ? 500 : 400,
                background: isActive
                  ? '#0f172a'
                  : isPast
                  ? '#f3f4f6'
                  : 'transparent',
                color: isActive
                  ? '#ffffff'
                  : isPast
                  ? '#374151'
                  : '#9ca3af',
                border: 'none',
                borderRadius: 999,
                cursor: step.id === current ? 'default' : 'pointer',
                fontFamily: 'inherit',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                transition: 'all 0.15s',
              }}
              onMouseEnter={(e) => {
                if (!isActive) e.currentTarget.style.background = '#f3f4f6';
              }}
              onMouseLeave={(e) => {
                if (!isActive) e.currentTarget.style.background = 'transparent';
              }}
              title={`跳到「${step.label}」`}
            >
              <span style={{ opacity: 0.85 }}>{step.emoji}</span>
              <span>{step.label}</span>
            </button>
            {idx < STEPS.length - 1 && (
              <span
                style={{
                  color: '#e5e7eb',
                  fontSize: 11,
                  margin: '0 2px',
                }}
              >
                ·
              </span>
            )}
          </div>
        );
      })}
    </header>
  );
}
