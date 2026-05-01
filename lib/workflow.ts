// 10 步工作流 — 纯派生状态，不动 Prisma schema
// UI 组件（Stepper / Footer）消费这里的计算结果
import { detectBanned, type BannedDict } from './banned-words';

export type WorkflowStepStatus = 'done' | 'current' | 'locked' | 'optional-done';

export interface WorkflowStepMeta {
  id: number;               // 1..10
  key: string;              // stable id for code
  label: string;
  icon: string;
  /** true = 必须完成才能进下一步；false = 可选 */
  critical: boolean;
}

export const WORKFLOW_STEPS: WorkflowStepMeta[] = [
  { id: 1,  key: 'account',       label: '账号',      icon: '👤', critical: true  },
  { id: 2,  key: 'brief',         label: '选题',      icon: '🎯', critical: true  },
  { id: 3,  key: 'generate',      label: 'AI 生成',   icon: '✍️', critical: true  },
  { id: 4,  key: 'banned',        label: '违禁词',    icon: '🛡', critical: true  },
  { id: 5,  key: 'critic',        label: '去 AI 味',  icon: '🧐', critical: false },
  { id: 6,  key: 'cards',         label: '图卡文案',  icon: '🎴', critical: true  },
  { id: 7,  key: 'template',      label: '选模板',    icon: '🎨', critical: true  },
  { id: 8,  key: 'preview',       label: '版式预览',  icon: '📱', critical: true  },
  { id: 9,  key: 'publish',       label: '发布',      icon: '🚀', critical: true  },
  { id: 10, key: 'review',        label: '复盘',      icon: '📊', critical: false },
];

/**
 * 最小化的 post 视图 —— 避免强绑 Prisma 类型，方便从 tRPC 返回值直接喂。
 * 字段对齐 posts.get 的返回 shape。
 */
export interface WorkflowPost {
  id: string;
  status: string;               // PostStatus
  title: string;
  body: string;
  tags: string[];
  theme: string;
  brief: unknown;
  cards: unknown;
  critic: unknown;
  publishedAt: Date | string | null;
  metrics?: {
    impressions?: number | null;
    views?: number | null;
    coverCtr?: number | null;
    likes?: number | null;
    comments?: number | null;
    saves?: number | null;
    follows?: number | null;
    shares?: number | null;
    avgWatchSeconds?: number | null;
  } | null;
}

export interface ComputedWorkflowStep extends WorkflowStepMeta {
  status: WorkflowStepStatus;
  href: string;
  /** 缺什么才能完成这步（current/locked 时用于 tooltip） */
  hint?: string;
}

export interface ComputeOptions {
  hasAccount: boolean;          // cookie currentAccountId 存在 + Account 数 ≥ 1
  dict?: BannedDict | null;     // 违禁词词典；没有则用 lenient 模式（假定 step 4 暂不 gate）
  criticThreshold?: number;     // critic.totalScore 阈值，默认 70
}

/** 各 step 的 "done" 判定 —— 纯函数，易测 */
function isStepDone(
  step: WorkflowStepMeta,
  post: WorkflowPost | null,
  opts: ComputeOptions,
): { done: boolean; hint?: string } {
  const { hasAccount, dict, criticThreshold = 70 } = opts;

  switch (step.key) {
    case 'account':
      return hasAccount
        ? { done: true }
        : { done: false, hint: '请先在 /settings/accounts 建一个账号' };

    case 'brief':
      if (!post) return { done: false, hint: '还没开始选题' };
      return post.brief
        ? { done: true }
        : { done: false, hint: '到 /topic 跟 AI 聊并确认选题' };

    case 'generate':
      if (!post) return { done: false };
      if (post.body.length < 100) return { done: false, hint: '正文还太短（< 100 字），跑一次 AI 生成' };
      if (post.tags.length === 0) return { done: false, hint: '还没有标签，跑一次 AI 生成' };
      return { done: true };

    case 'banned': {
      if (!post) return { done: false };
      if (!dict) return { done: true };   // 词典未加载时宽容通过
      const joined = `${post.title}\n${post.body}\n${post.tags.join(' ')}`;
      const hits = detectBanned(joined, dict);
      const blockHits = hits.filter(h => h.severity === 'block');
      if (blockHits.length > 0) {
        return {
          done: false,
          hint: `命中 ${blockHits.length} 个违禁词：${blockHits.slice(0, 3).map(h => h.word).join('、')}${blockHits.length > 3 ? '…' : ''}`,
        };
      }
      return { done: true };
    }

    case 'critic': {
      if (!post) return { done: false };
      const c = post.critic as { totalScore?: number } | null;
      if (!c || typeof c.totalScore !== 'number') {
        return { done: false, hint: '点 CriticAdvisor 跑一次诊断（可选步骤）' };
      }
      return c.totalScore >= criticThreshold
        ? { done: true }
        : { done: false, hint: `去 AI 味分 ${c.totalScore} < ${criticThreshold}，建议再改` };
    }

    case 'cards': {
      if (!post) return { done: false };
      const cards = Array.isArray(post.cards) ? post.cards : [];
      return cards.length >= 5
        ? { done: true }
        : { done: false, hint: `图卡只有 ${cards.length} 张，少于 5` };
    }

    case 'template':
      if (!post) return { done: false };
      return post.theme
        ? { done: true }
        : { done: false, hint: '还没选图卡模板（主题）' };

    case 'preview':
      if (!post) return { done: false };
      return post.status === 'ready' || post.status === 'published' || post.status === 'archived'
        ? { done: true }
        : { done: false, hint: '到 /preview 点「🚀 确认上线」' };

    case 'publish':
      if (!post) return { done: false };
      return post.status === 'published' || post.status === 'archived'
        ? { done: true }
        : { done: false, hint: '/publish 下载物料 → 手工发完后点「✅ 我已发布」' };

    case 'review': {
      if (!post) return { done: false };
      const hasMetrics = post.metrics && (
        post.metrics.impressions != null ||
        post.metrics.likes != null ||
        post.metrics.saves != null
      );
      return hasMetrics
        ? { done: true }
        : { done: false, hint: '/next 上传 Excel/OCR → 回到 /review 查看复盘' };
    }
  }
  return { done: false };
}

export function stepHref(stepKey: string, postId: string | null | undefined): string {
  switch (stepKey) {
    case 'account':  return '/settings/accounts';
    case 'brief':    return postId ? `/topic?postId=${postId}` : '/topic';
    case 'generate':
    case 'banned':
    case 'critic':
    case 'cards':
    case 'template':
      return postId ? `/editor/${postId}` : '/topic';
    case 'preview':  return postId ? `/preview/${postId}` : '/topic';
    case 'publish':  return postId ? `/publish/${postId}` : '/topic';
    case 'review':   return postId ? `/review/${postId}`  : '/next';
  }
  return '/';
}

/** 计算 10 步完整状态 */
export function computeWorkflowSteps(
  post: WorkflowPost | null,
  opts: ComputeOptions,
): ComputedWorkflowStep[] {
  // 先算每步 done
  const doneFlags = WORKFLOW_STEPS.map(s => isStepDone(s, post, opts));

  // current = 第一个 critical 且未 done 的；如果所有 critical 都 done，则为第一个非 critical 且未 done
  let currentIdx = doneFlags.findIndex((d, i) => WORKFLOW_STEPS[i].critical && !d.done);
  if (currentIdx < 0) {
    currentIdx = doneFlags.findIndex(d => !d.done);
  }

  return WORKFLOW_STEPS.map((meta, i) => {
    const d = doneFlags[i];
    let status: WorkflowStepStatus;
    if (d.done) {
      status = meta.critical ? 'done' : 'optional-done';
    } else if (i === currentIdx) {
      status = 'current';
    } else if (i < currentIdx) {
      // 走到这里说明是可选的、未完成的、且在 current 前 —— 显示为 optional 未完成，用 current 色系但淡一点
      status = 'current';
    } else {
      status = 'locked';
    }
    return {
      ...meta,
      status,
      href: stepHref(meta.key, post?.id),
      hint: d.hint,
    };
  });
}

/** 相邻 step：当前 step 的前一个/后一个 */
export function adjacentSteps(
  post: WorkflowPost | null,
  opts: ComputeOptions,
): { prev: ComputedWorkflowStep | null; curr: ComputedWorkflowStep | null; next: ComputedWorkflowStep | null } {
  const steps = computeWorkflowSteps(post, opts);
  const idx = steps.findIndex(s => s.status === 'current');
  return {
    prev: idx > 0 ? steps[idx - 1] : null,
    curr: idx >= 0 ? steps[idx] : null,
    next: idx >= 0 && idx < steps.length - 1 ? steps[idx + 1] : null,
  };
}
