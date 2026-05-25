// 启动一次 agent run
// 接收：{ goal: string }
// 返回：SSE 流（trace events）
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/src/server/db';
import { readSessionCookie, verifySession } from '@/src/server/lib/auth';
import { runAgent, type AgentProgressEvent } from '@/src/agents/runner';
import { ORCHESTRATOR_SYSTEM_PROMPT } from '@/src/agents/system-prompts';
import type { AgentCtx } from '@/src/agents/types';

export const runtime = 'nodejs';
export const maxDuration = 300; // 5 分钟（vercel timeout 上限）

async function authCtx(req: NextRequest): Promise<{ userId: string; accountId: string } | null> {
  const cookieHeader = req.headers.get('cookie') ?? '';
  const sessionToken = readSessionCookie(cookieHeader);
  const session = verifySession(sessionToken);
  if (!session?.uid) return null;

  const acctMatch = cookieHeader.match(/(?:^|;\s*)currentAccountId=([^;]+)/);
  const currentAccountId = acctMatch ? decodeURIComponent(acctMatch[1]) : null;
  if (!currentAccountId) return null;

  // 校验 account 归属
  const acc = await prisma.account.findFirst({
    where: { id: currentAccountId, userId: session.uid },
    select: { id: true },
  });
  if (!acc) return null;

  return { userId: session.uid, accountId: acc.id };
}

export async function POST(req: NextRequest) {
  const auth = await authCtx(req);
  if (!auth) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const goal: string = (body?.goal ?? '').trim();
  if (!goal) {
    return NextResponse.json({ error: 'goal is required' }, { status: 400 });
  }

  // 建 AgentRun
  const run = await prisma.agentRun.create({
    data: {
      userId: auth.userId,
      accountId: auth.accountId,
      goal,
      kind: 'orchestrator',
      systemMsg: ORCHESTRATOR_SYSTEM_PROMPT,
      status: 'running',
      source: 'admin_debug', // 2026-05-25 v3 Phase B · 这条入口是 /admin/agent-debug 用 SSE 跑的
    },
  });

  // SSE stream
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: AgentProgressEvent | { type: 'run_started'; runId: string }) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
      };

      // 第一条：告诉前端 runId
      send({ type: 'run_started', runId: run.id });

      const ctx: AgentCtx = {
        prisma,
        userId: auth.userId,
        accountId: auth.accountId,
        runId: run.id,
        currentStepIndex: () => 0,
      };

      try {
        await runAgent({
          ctx,
          systemPrompt: ORCHESTRATOR_SYSTEM_PROMPT,
          userMessage: goal,
          onProgress: send,
        });
      } catch (e) {
        send({
          type: 'error',
          error: e instanceof Error ? e.message : String(e),
        });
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
