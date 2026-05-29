// Agent 运行时的上下文 + 公共类型
import type { PrismaClient } from '@prisma/client';

/**
 * AgentCtx — 每个 agent run 都拿这个上下文
 *
 * 设计理由：tools 不能直接依赖 tRPC ctx（它跟 HTTP 请求绑），
 * 所以从 tRPC ctx 派生出一个独立的 ctx 给 agent runtime / tool registry。
 */
export interface AgentCtx {
  prisma: PrismaClient;
  userId: string;
  accountId: string;          // 当前选中的小红书账号
  runId: string;              // AgentRun.id，所有 step 关联到这里

  /// 当前 step 的 index（runner 维护，递增）
  currentStepIndex: () => number;

  /// 读最近 5 步内是否有 user_input.intent='confirm'（safety gate 用）
  hasRecentUserConfirm?: () => Promise<boolean>;

  /// 标志当前 run 是否被打断 / 暂停 / cancel（由 UI 设置）
  isCancelled?: () => boolean;
}

/// LLM 模型选择
export interface ModelConfig {
  model: string;              // 'gpt-5.5'
  maxSteps: number;           // 默认 18(rev1:8→18 · video 路径 9+ 必停点不再半路截断;停顿点天然 break 不会真跑满)
  maxTokens: number;          // 默认 30000
  maxMs: number;              // 默认 180000
  maxCostUsd: number;         // 默认 0.5
}

export const DEFAULT_MODEL_CONFIG: ModelConfig = {
  model: process.env.AGENT_LLM_MODEL || 'gpt-5.5',
  maxSteps: Number(process.env.AGENT_MAX_STEPS || 18),
  maxTokens: Number(process.env.AGENT_MAX_TOKENS || 30000),
  maxMs: Number(process.env.AGENT_MAX_MS || 180000),
  maxCostUsd: Number(process.env.AGENT_MAX_COST_USD || 0.5),
};

/// Tool 执行错误（agent 可看到，但不致命）
export class ToolError extends Error {
  constructor(message: string, public details?: unknown) {
    super(message);
    this.name = 'ToolError';
  }
}

/// 高危动作未确认（agent 必须先 askUserToConfirm 才能继续）
export class HighRiskActionRequiresConfirm extends Error {
  constructor(public toolName: string) {
    super(`High-risk action ${toolName} requires recent user confirmation`);
    this.name = 'HighRiskActionRequiresConfirm';
  }
}

/// 资源限制超出
export class CostLimitExceeded extends Error {
  constructor(public limit: keyof ModelConfig, public actual: number, public allowed: number) {
    super(`${limit} exceeded: ${actual} > ${allowed}`);
    this.name = 'CostLimitExceeded';
  }
}
