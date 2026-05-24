'use client';

// /chat 入口:redirect 到最近的 session,如果一个都没有就建一个
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { trpc } from '@/lib/trpc';

export default function ChatIndexPage() {
  const router = useRouter();
  const list = trpc.agentChat.listSessions.useQuery({ limit: 1 });
  const createM = trpc.agentChat.createSession.useMutation({
    onSuccess: ({ sessionId }) => router.replace(`/chat/${sessionId}`),
  });

  useEffect(() => {
    if (list.isLoading) return;
    if (list.data && list.data.length > 0) {
      router.replace(`/chat/${list.data[0].id}`);
      return;
    }
    if (!createM.isPending && !createM.isSuccess) {
      createM.mutate({});
    }
  }, [list.data, list.isLoading, createM, router]);

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100%',
        color: '#94a3b8',
        fontSize: 13,
      }}
    >
      {list.isLoading ? '加载中...' : '正在准备对话...'}
    </div>
  );
}
