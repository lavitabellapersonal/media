'use client';

import Link from 'next/link';
import { trpc } from '@/lib/trpc';
import { adjacentSteps, type WorkflowPost } from '@/lib/workflow';

export interface WorkflowFooterProps {
  postId?: string | null;
  post?: WorkflowPost | null;
}

export function WorkflowFooter({ postId, post: postProp }: WorkflowFooterProps) {
  const dictQ = trpc.bannedWords.getDict.useQuery(undefined, {
    staleTime: 5 * 60 * 1000,
  });
  const defaultAccQ = trpc.accounts.getDefault.useQuery();

  const postQ = trpc.posts.get.useQuery(
    { id: postId ?? '' },
    { enabled: !postProp && !!postId, staleTime: 2000 },
  );

  const post: WorkflowPost | null = postProp ?? (postQ.data as WorkflowPost | undefined) ?? null;

  const { prev, curr, next } = adjacentSteps(post, {
    hasAccount: !!defaultAccQ.data,
    dict: dictQ.data?.dict ?? null,
  });

  // 没有 current（全部完成）时：prev 左上一步、next 为 null → 显示"全部完成"
  const allDone = !curr;

  return (
    <nav
      style={{
        position: 'sticky',
        bottom: 12,
        marginTop: 24,
        padding: 10,
        background: '#0f172a',
        color: '#fff',
        borderRadius: 12,
        boxShadow: '0 8px 24px rgba(15,23,42,0.15)',
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        fontSize: 13,
      }}
    >
      <FooterButton
        side="left"
        enabled={!!prev}
        href={prev?.href}
        label={prev ? `← ${prev.id}. ${prev.label}` : '← 上一步'}
      />

      <div style={{ flex: 1, textAlign: 'center', fontSize: 12, opacity: 0.85 }}>
        {allDone ? (
          <span>🎉 10 步全部完成！</span>
        ) : curr ? (
          <span>
            当前：<b style={{ color: '#60a5fa' }}>{curr.id}. {curr.icon} {curr.label}</b>
            {curr.hint && <> · <span style={{ opacity: 0.8 }}>{curr.hint}</span></>}
          </span>
        ) : null}
      </div>

      <FooterButton
        side="right"
        enabled={!!next}
        href={next?.href}
        label={next ? `${next.id}. ${next.label} →` : '下一步 →'}
        /** next 存在 ≠ 能走 —— 下一步要求 current 已 done 才可点 */
        locked={curr ? !(curr.status === 'done' || curr.status === 'optional-done') : false}
        lockedHint={curr?.hint}
      />
    </nav>
  );
}

function FooterButton({
  side, enabled, href, label, locked, lockedHint,
}: {
  side: 'left' | 'right';
  enabled: boolean;
  href?: string;
  label: string;
  locked?: boolean;
  lockedHint?: string;
}) {
  const style: React.CSSProperties = {
    padding: '8px 14px',
    borderRadius: 8,
    background: enabled && !locked ? '#1e293b' : '#334155',
    color: enabled && !locked ? '#fff' : '#94a3b8',
    fontWeight: 600,
    textDecoration: 'none',
    whiteSpace: 'nowrap',
    minWidth: 0,
    cursor: enabled && !locked ? 'pointer' : 'not-allowed',
    textAlign: side === 'left' ? 'left' : 'right',
    border: 'none',
    fontFamily: 'inherit',
    fontSize: 13,
  };

  if (!enabled || locked || !href) {
    return (
      <button type="button" disabled style={style} title={locked ? lockedHint : undefined}>
        {label}
      </button>
    );
  }
  return (
    <Link href={href} style={style}>
      {label}
    </Link>
  );
}
