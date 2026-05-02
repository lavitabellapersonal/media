// 恢复一个 paused_for_user 的 AgentRun
// 接收：{ runId: string, userReply: string }
// 流程：
//   1. 写一条 AgentStep(type='user_input', output={text: userReply})
//   2. 把 AgentRun.status 改回 'running'
//   3. 重建消息历史（system + 历次 thought/tool_calls/tool_results 顺序拼）
//   4. 调 runAgent 继续
//   5. SSE 推 trace
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/src/server/db';
import { readSessionCookie, verifySession } from '@/src/server/lib/auth';
import { runAgent, type AgentProgressEvent } from '@/src/agents/runner';
import { ORCHESTRATOR_SYSTEM_PROMPT } from '@/src/agents/system-prompts';
import type { AgentCtx } from '@/src/agents/types';
import type { ModelMessage } from 'ai';

export const runtime = 'nodejs';
export const maxDuration = 300;

export async function POST(req: NextRequest) {
  const cookieHeader = req.headers.get('cookie') ?? '';
  const sessionToken = readSessionCookie(cookieHeader);
  const session = verifySession(sessionToken);
  if (!session?.uid) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const runId: string = body?.runId ?? '';
  const userReply: string = (body?.userReply ?? '').trim();
  if (!runId || !userReply) {
    return NextResponse.json({ error: 'runId + userReply required' }, { status: 400 });
  }

  const run = await prisma.agentRun.findFirst({
    where: { id: runId, userId: session.uid },
  });
  if (!run) return NextResponse.json({ error: 'run not found' }, { status: 404 });
  if (run.status !== 'paused_for_user') {
    return NextResponse.json({ error: `run not paused (status=${run.status})` }, { status: 409 });
  }
  if (!run.accountId) return NextResponse.json({ error: 'run missing account' }, { status: 500 });

  // 1. 写 user_input step
  const lastStep = await prisma.agentStep.findFirst({
    where: { runId },
    orderBy: { index: 'desc' },
    select: { index: true },
  });
  await prisma.agentStep.create({
    data: {
      runId,
      index: (lastStep?.index ?? -1) + 1,
      type: 'user_input',
      output: { text: userReply } as object,
    },
  });

  // 2. 改 status
  await prisma.agentRun.update({
    where: { id: runId },
    data: { status: 'running', pausedQuestion: undefined },
  });

  // 3. 重建消息历史（最简版本：用 originalGoal + paused question + userReply 作为新 turn）
  // 注意：完整的"重发整段对话历史"会让 token 爆炸，用 summarized 的方式
  const priorMessages: ModelMessage[] = [
    { role: 'user', content: run.goal },
    {
      role: 'assistant',
      content: `[上次已暂停，等你回应。我之前问你：${
        (run.pausedQuestion as { question?: string } | null)?.question ?? '（已忘）'
      }]`,
    },
  ];

  // SSE
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: AgentProgressEvent | { type: 'run_resumed'; runId: string }) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
      };
      send({ type: 'run_resumed', runId });

      const ctx: AgentCtx = {
        prisma,
        userId: session.uid,
        accountId: run.accountId!,
        runId,
        currentStepIndex: () => 0,
      };

      try {
        await runAgent({
          ctx,
          systemPrompt: run.systemMsg ?? ORCHESTRATOR_SYSTEM_PROMPT,
          priorMessages,
          userMessage: userReply,
          onProgress: send,
        });
      } catch (e) {
        send({ type: 'error', error: e instanceof Error ? e.message : String(e) });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
