'use client';

import Link from 'next/link';
import { trpc } from '@/lib/trpc';
import {
  computeWorkflowSteps,
  type WorkflowPost,
  type ComputedWorkflowStep,
} from '@/lib/workflow';

export interface WorkflowStepperProps {
  postId?: string | null;
  /** 如果父组件已拿到 post（避免重复 fetch），可直接传入 */
  post?: WorkflowPost | null;
}

export function WorkflowStepper({ postId, post: postProp }: WorkflowStepperProps) {
  // 取 dict（违禁词 gate 用）
  const dictQ = trpc.bannedWords.getDict.useQuery(undefined, {
    staleTime: 5 * 60 * 1000,
  });
  const defaultAccQ = trpc.accounts.getDefault.useQuery();

  // 如果 prop 没传 post，而 postId 存在，就自己拉
  const postQ = trpc.posts.get.useQuery(
    { id: postId ?? '' },
    { enabled: !postProp && !!postId, staleTime: 2000 },
  );

  const post: WorkflowPost | null = postProp ?? (postQ.data as WorkflowPost | undefined) ?? null;
  const hasAccount = !!defaultAccQ.data;

  const steps = computeWorkflowSteps(post, {
    hasAccount,
    dict: dictQ.data?.dict ?? null,
  });

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 4,
        padding: '10px 14px',
        background: '#fff',
        border: '1px solid #e2e8f0',
        borderRadius: 12,
        overflowX: 'auto',
        marginBottom: 14,
        fontSize: 12,
      }}
    >
      {steps.map((s, i) => (
        <StepPill key={s.id} step={s} isLast={i === steps.length - 1} />
      ))}
    </div>
  );
}

function StepPill({ step, isLast }: { step: ComputedWorkflowStep; isLast: boolean }) {
  const colors = stepColors(step.status);
  const clickable = step.status !== 'locked';
  const content = (
    <span
      title={step.hint ?? (clickable ? `${step.id}. ${step.label}` : '前置步骤未完成')}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        padding: '4px 10px',
        borderRadius: 999,
        border: `1px solid ${colors.border}`,
        background: colors.bg,
        color: colors.fg,
        fontWeight: step.status === 'current' ? 700 : 500,
        whiteSpace: 'nowrap',
        opacity: step.status === 'locked' ? 0.55 : 1,
        cursor: clickable ? 'pointer' : 'not-allowed',
      }}
    >
      <span style={{ fontSize: 11, fontWeight: 700 }}>{step.id}</span>
      <span>{step.icon}</span>
      <span style={{ display: 'inline' }}>{step.label}</span>
      {step.status === 'done' && <span>✓</span>}
      {step.status === 'optional-done' && <span>✓</span>}
    </span>
  );

  return (
    <>
      {clickable ? (
        <Link href={step.href} style={{ textDecoration: 'none' }}>
          {content}
        </Link>
      ) : (
        content
      )}
      {!isLast && (
        <span style={{ color: '#cbd5e1', padding: '0 2px', flexShrink: 0 }}>→</span>
      )}
    </>
  );
}

function stepColors(status: ComputedWorkflowStep['status']): {
  bg: string; fg: string; border: string;
} {
  switch (status) {
    case 'done':          return { bg: '#ecfdf5', fg: '#166534', border: '#86efac' };
    case 'optional-done': return { bg: '#fefce8', fg: '#854d0e', border: '#fde68a' };
    case 'current':       return { bg: '#eff6ff', fg: '#1d4ed8', border: '#60a5fa' };
    case 'locked':        return { bg: '#f8fafc', fg: '#94a3b8', border: '#e2e8f0' };
  }
}
