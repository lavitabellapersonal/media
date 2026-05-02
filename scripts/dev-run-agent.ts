// CLI 开发脚本：跑一次 ContentAgent，console 显示 trace
// 用法：
//   npm run agent:dev "看看我最近表现，建议下一篇笔记"
//   或不传参用默认指令
import { PrismaClient } from '@prisma/client';
import { runAgent } from '../src/agents/runner';
import { ORCHESTRATOR_SYSTEM_PROMPT } from '../src/agents/system-prompts';
import type { AgentCtx } from '../src/agents/types';

const prisma = new PrismaClient();

async function main() {
  const userInput = process.argv.slice(2).join(' ').trim()
    || '看看我最近 5 篇笔记表现，给我推荐 3 个下一期选题（不要真的写稿，只到选题确认就停）';

  // 拿 weiqi 用户的 default account（demo 用）
  const user = await prisma.user.findUnique({ where: { username: 'weiqi' } });
  if (!user) throw new Error('user weiqi 不存在');

  const acc = await prisma.account.findFirst({
    where: { userId: user.id, isDefault: true },
  });
  if (!acc) throw new Error('weiqi 没 default account');

  console.log(`\n👤 user=${user.username} account=${acc.name}`);
  console.log(`💬 user input: ${userInput}\n`);

  // 建 AgentRun
  const run = await prisma.agentRun.create({
    data: {
      userId: user.id,
      accountId: acc.id,
      goal: userInput,
      kind: 'orchestrator',
      systemMsg: ORCHESTRATOR_SYSTEM_PROMPT,
      status: 'running',
    },
  });
  console.log(`📝 AgentRun.id = ${run.id}\n`);

  let _stepCounter = 0;
  const ctx: AgentCtx = {
    prisma,
    userId: user.id,
    accountId: acc.id,
    runId: run.id,
    currentStepIndex: () => _stepCounter,
  };

  const result = await runAgent({
    ctx,
    systemPrompt: ORCHESTRATOR_SYSTEM_PROMPT,
    userMessage: userInput,
    onProgress: (e) => {
      switch (e.type) {
        case 'thought':
          console.log(`💭 thought: ${e.text.slice(0, 200)}${e.text.length > 200 ? '...' : ''}`);
          break;
        case 'tool_call':
          console.log(`🔧 tool_call: ${e.toolName}(${JSON.stringify(e.args).slice(0, 150)}${JSON.stringify(e.args).length > 150 ? '...' : ''})`);
          break;
        case 'tool_result':
          console.log(`✅ tool_result: ${e.toolName} → ${JSON.stringify(e.result).slice(0, 200)}${JSON.stringify(e.result).length > 200 ? '...' : ''}`);
          break;
        case 'tool_error':
          console.log(`❌ tool_error: ${e.toolName} ${e.error}`);
          break;
        case 'paused_for_user':
          console.log(`⏸  paused_for_user: ${JSON.stringify(e.question, null, 2)}`);
          break;
        case 'done':
          console.log(`🏁 done (finishReason=${e.finishReason})`);
          break;
        case 'error':
          console.log(`💥 error: ${e.error}`);
          break;
      }
    },
  });

  console.log(`\n${'='.repeat(60)}`);
  console.log(`status:    ${result.status}`);
  console.log(`tokens:    ${result.totalTokens}`);
  console.log(`time:      ${result.totalMs}ms`);
  if (result.finalText) {
    console.log(`\n--- agent final text ---\n${result.finalText}`);
  }
  if (result.pausedQuestion) {
    console.log(`\n--- paused question ---`);
    console.log(JSON.stringify(result.pausedQuestion, null, 2));
  }
  if (result.errorMsg) {
    console.log(`\n--- error ---\n${result.errorMsg}`);
  }

  await prisma.$disconnect();
}

main().catch(async e => {
  console.error('❌ fatal:', e);
  await prisma.$disconnect();
  process.exit(1);
});
