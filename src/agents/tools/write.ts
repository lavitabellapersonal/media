// Agent tools: 写作 + 修订（5 个）
// 这些 tools 直接复用 v2 的 lib 函数（generateFromTopic / criticDiagnose）
// 不重写业务逻辑，只把它们包成 agent 可调的形态
import { tool } from 'ai';
import { z } from 'zod';
import { Prisma, PostStatus } from '@prisma/client';
import type { AgentCtx } from '../types';
import { ToolError } from '../types';
import { generateFromTopic } from '@/lib/ai';
import type { Skeleton as V01Skeleton, ThemeId } from '@/lib/types';
import { criticDiagnose } from '@/src/server/lib/critic-diagnose';
import { toPrismaSkeleton, toV01Skeleton } from '@/src/server/lib/skeleton-map';
import { nextPostId } from '@/src/server/lib/post-id';
import { detectBanned, getBannedDict } from '@/lib/banned-words';
import { suggestBannedReplacements } from '@/lib/banned-suggest';
import { chatJSON } from '@/lib/llm-chat';
import {
  getAccountTopPosts,
  getAccountBottomPosts,
  formatHistoryAsPrompt,
} from '@/lib/account-history';
import { pickVertical, formatVerticalAsPrompt } from '@/lib/vertical-module';
import { pickSamplesForPrompt, formatSamplesAsFewShot } from '@/lib/human-samples';
import {
  detectOpeningSameness,
  detectAnchorSameness,
  detectEndingSameness,
} from '@/lib/sameness-detector';
import { runQualityScore } from './quality';

const skeletonEnum = z.enum(['hpss-i', 'list', 'anti-tutorial', 'case-study']);

export function buildWriteTools(ctx: AgentCtx) {
  return {
    /** 创建 brief：用户/agent 拍板选题后调一次，建一个 status='brief' 的空 post */
    createBrief: tool({
      description: '基于已确认的选题，创建一个新 post 占位（status=brief）。**必须先得到用户确认选题**，不要自己拍板。返回 postId 用于后续工具。',
      inputSchema: z.object({
        topic: z.string().min(1).describe('选题标题，如"我把周报1小时压到8分钟"'),
        angle: z.string().default('').describe('切入角度，如"复盘流：用 X 工具配合 Y 方法"'),
        points: z.array(z.string()).default([]).describe('3-5 个核心要点'),
        audience: z.string().default('').describe('目标受众，如"职场人"'),
        skeleton: skeletonEnum.optional().describe('骨架：hpss-i 钩子痛点流 / list 清单流 / anti-tutorial 避坑流 / case-study 复盘流。不指定则 AI 自选'),
        theme: z.string().default('warm-minimal').describe('图卡主题 id'),
        buildsOn: z.string().optional().describe('延续/参考的 post id，比如延续 post-33 的成功因子'),
      }),
      execute: async (input) => {
        // v3 chat 场景:AgentRun.postId 在 createSession 时已绑定一个空 post(post-46 这种)。
        // 必须复用它,否则 createBrief 又建新 post-47,sidebar/preview 显示的还是空 post-46,
        // 用户在 UI 看到空内容,实际数据写在另一个 post——致命的 ghost post bug。
        const briefData = {
          topic: input.topic,
          angle: input.angle,
          points: input.points,
          audience: input.audience,
          skeleton: input.skeleton,
        } as Prisma.InputJsonValue;

        const run = await ctx.prisma.agentRun.findUnique({
          where: { id: ctx.runId },
          select: { postId: true },
        });

        // 路径 1: 复用 AgentRun.postId 关联的空 post(chat 场景常态)
        if (run?.postId) {
          const existing = await ctx.prisma.post.findUnique({
            where: { id: run.postId },
            select: { id: true, status: true, body: true },
          });
          if (
            existing &&
            existing.status === PostStatus.brief &&
            (existing.body ?? '').length === 0
          ) {
            const updated = await ctx.prisma.post.update({
              where: { id: existing.id },
              data: {
                title: input.topic,
                theme: input.theme,
                skeleton: toPrismaSkeleton(input.skeleton ?? null),
                brief: briefData,
                buildsOn: input.buildsOn ?? null,
              },
            });
            return { postId: updated.id, status: 'brief' as const };
          }
        }

        // 路径 2: dev-run-agent 场景,或现有 post 已有内容,建新 post + sync AgentRun.postId
        const id = await nextPostId();
        const post = await ctx.prisma.post.create({
          data: {
            id,
            accountId: ctx.accountId,
            title: input.topic,
            theme: input.theme,
            body: '',
            tags: [],
            info: null,
            status: PostStatus.brief,
            skeleton: toPrismaSkeleton(input.skeleton ?? null),
            cards: [],
            brief: briefData,
            buildsOn: input.buildsOn ?? null,
            aigcLabeled: false,
          },
        });
        // 把新 postId sync 到 AgentRun,让 sidebar/preview 跟上(@unique 约束放心:
        // 旧 postId 释放,新 postId 之前没绑过 AgentRun)
        if (run) {
          await ctx.prisma.agentRun
            .update({
              where: { id: ctx.runId },
              data: { postId: post.id },
            })
            .catch(() => undefined);
        }
        return { postId: post.id, status: 'brief' as const };
      },
    }),

    /**
     * 【2026-05-12 新】给 post 出 3-8 个不同套路的勾人候选标题(基于账号人设 + brief)
     * 用法:createBrief 后调一次,askUserToConfirm(free_form, options=候选标题) 让用户挑,
     *       选中的用 updatePostField({title}) 写回 post.title,再 generatePost 出正文。
     */
    proposeTitles: tool({
      description:
        '基于 post.brief + 账号人设,给 3-8 个**不同套路**的勾人候选标题(供用户挑)。\n' +
        '每个标题带 hookType(数字反差 / 痛点疑问 / 亲身经历 / 工具效果 / 反 SEO 等) + rationale(为啥推这个)。\n' +
        '调用前提:必须先 createBrief(读 brief 内的 topic/angle/points)。\n' +
        '不会直接写 post.title — 你拿到后用 askUserToConfirm(free_form, options=候选) 让用户挑,\n' +
        '用户选中后再 updatePostField({title: 选中的}) 写回。',
      inputSchema: z.object({
        postId: z.string(),
        count: z
          .number()
          .int()
          .min(3)
          .max(8)
          .default(5)
          .describe('要出几个候选,默认 5'),
      }),
      execute: async ({ postId, count }) => {
        const post = await ctx.prisma.post.findFirst({
          where: { id: postId, accountId: ctx.accountId },
        });
        if (!post) throw new ToolError('post 不存在或不属于当前账号');
        const brief = post.brief as Record<string, unknown> | null;
        if (!brief || typeof brief !== 'object' || !('topic' in brief)) {
          throw new ToolError('该 post 没有 brief,先 createBrief');
        }

        // 取账号人设
        const account = await ctx.prisma.account.findUnique({
          where: { id: ctx.accountId },
          select: {
            name: true,
            slogan: true,
            positioning: true,
            audience: true,
            voice: true,
            niches: true,
          },
        });
        if (!account) throw new ToolError('account 不存在');

        // 2026-05-20 v9 P1.9 · Top 10 / Bottom 10 反灌(用 PostMetrics.cesScore 排序)
        const [topPosts, bottomPosts] = await Promise.all([
          getAccountTopPosts(ctx.prisma, ctx.accountId, 10),
          getAccountBottomPosts(ctx.prisma, ctx.accountId, 5),
        ]);
        const topTitles = topPosts.map((p) => p.title);
        const historyPromptBlock = formatHistoryAsPrompt({
          topPosts,
          bottomPosts,
          includeBody: false,
        });

        // 2026-05-20 v9 P1.10 · 赛道化 prompt(看 account.niches 路由)
        const vertical = pickVertical(account.niches);
        const verticalPromptBlock = formatVerticalAsPrompt(vertical);

        const topic = String(brief.topic ?? post.title ?? '');
        const angle = String(brief.angle ?? '');
        const points = Array.isArray(brief.points) ? brief.points.map(String) : [];
        const audience = String(brief.audience ?? account.audience ?? '');

        const llmPrompt = `你是小红书内容编辑,帮职业账号出**特别勾人**的笔记标题。

【账号人设】
名字: ${account.name}
slogan: ${account.slogan}
定位: ${account.positioning}
受众: ${account.audience}
调性: ${account.voice}
niches: ${(account.niches ?? []).join(' / ')}

【本次选题】
topic: ${topic}
角度: ${angle}
要点: ${points.length > 0 ? points.join(' / ') : '(无)'}
本笔记受众: ${audience}

${historyPromptBlock || '(账号还没有发布过笔记,从零起步)'}

${verticalPromptBlock}

任务:输出 ${count} 个**不同套路**的候选标题,让用户挑。
特别注意:必须照搬上面「赛道差异化模块」的**标题偏好**和**赛道死亡词**(死亡词命中=重出)。

⚡ 标题写作规则(2026-05-20 v9 P0.1 升级 · 调研验证过):

【硬约束(违反 = 重出)】
1. **字数 9-15 字**(< 9 没信息量 · > 20 几乎跑不出来 · 中间是甜蜜区)
2. **必含 1 个数字 或 1 个反差词**(数字如「3 招」「-2kg」「8 分钟」 · 反差词如「差点 / 居然 / 没想到 / 别再 / 反而 / 竟然 / 错了」)
3. **不准用违禁词**:最强/最佳/绝对/100%/包/根治/独家/永久(广告法+平台禁)
4. **不准用死亡词**:点赞/关注/私信/微信/扣1
5. **不准纯名词列表**:"AI 工具大盘点" / "Excel 必备" / "工具评测" 这种空话
6. **emoji ≤ 2**,不堆感叹号(? 算 emoji)

【5 候选 differentiate 要求(必须覆盖,缺失会重出)】
第 1 候选 → **数字结果型** · 例:"我把周报从 1 小时压到 8 分钟"
第 2 候选 → **反差对比型** · 例:"之前简历没人理,这样改后 +3 倍面试"
第 3 候选 → **避坑否定型** · 例:"别再用 ChatGPT 写周报了"
第 4 候选 → **痛点提问/悬念型** · 例:"你是不是也被周报逼到崩溃?"
第 5 候选 → **清单数字型** · 例:"8 个让老板以为你开挂的 AI 动作"

【6 种钩子结构(对应上面 5 候选必填的类型)】
- **数字结果型**:数字 + 结果 + 方法
- **反差对比型**:之前 X,现在 Y / 错的 X,对的 Y
- **痛点提问型**:你是不是也 + 痛点
- **悬念冲突型**:我做了 X,结果 Y
- **避坑否定型**:别再 X 了,Y 才是真相
- **清单数字型**:N 个 XX,照抄就行

【predicted_CTR 自评规则(1-10 分)】
- 9-10:有数字 + 反差 + 具体痛点 + 9-15 字(三件套都打中)
- 7-8:有数字 或 反差,9-15 字
- 5-6:钩子模糊但合规
- ≤ 4:工具名罗列 / 大白话 / 空话(应该被重写)

⚠️ 输出严格 JSON(不要 markdown 包裹):
{
  "titles": [
    {
      "text": "标题文本 9-15 字",
      "hookType": "数字结果型|反差对比型|避坑否定型|痛点提问型|悬念冲突型|清单数字型 中的一种",
      "rationale": "为啥推这个,20-40 字",
      "predicted_CTR": 7
    },
    ...${count} 个
  ]
}

⚠️ 5 个候选的 hookType **必须全部不同**(否则用户没得选 · 必须重出)`;

        const result = await chatJSON<{
          titles: Array<{ text: string; hookType: string; rationale: string; predicted_CTR?: number }>;
        }>({
          system:
            '你是小红书内容编辑,精通钩子标题写作。输出严格 JSON,不要 markdown 代码块。' +
            '钩子优先,SEO 套路化标题(N 个/盘点)绝对不要。',
          user: llmPrompt,
          maxTokens: 2500,
        });

        const titles = (result.titles ?? [])
          .filter((t) => t && typeof t === 'object' && typeof t.text === 'string')
          .slice(0, count)
          .map((t) => ({
            text: String(t.text).slice(0, 60),
            hookType: String(t.hookType ?? '').slice(0, 30),
            rationale: String(t.rationale ?? '').slice(0, 100),
            predicted_CTR: typeof t.predicted_CTR === 'number' ? Math.max(1, Math.min(10, Math.round(t.predicted_CTR))) : null,
          }));

        if (titles.length < 3) {
          throw new ToolError(`LLM 只给了 ${titles.length} 个候选,期望 ${count}`);
        }

        // 2026-05-20 v9 P0.1 · 后端 lint(给前端 warning · 不强制重出 LLM · 不阻断)
        // 字数 / 反差词或数字 / hookType 差异化 / 死亡词命中
        // 2026-05-20 v9 P1.10 · 加赛道死亡词
        const { VERTICAL_MODULES } = await import('@/lib/vertical-module');
        const verticalDeathWords = VERTICAL_MODULES[vertical]?.deathWords ?? [];
        const DEATH_WORDS = [
          '最强', '最佳', '绝对', '100%', '独家', '永久', '第一', '点赞', '关注', '私信', '微信', '扣1', '一键三连',
          ...verticalDeathWords,
        ];
        const NUMBER_RE = /[0-9]|[一二三四五六七八九十百千万]/;
        const CONTRAST_WORDS = ['差点', '居然', '没想到', '别再', '反而', '竟然', '错了', '之前', '现在', '原来', '反差', '居然', '却', '反倒'];

        const titleLints = titles.map((t) => {
          const charLen = [...t.text].length; // 用 Array.from 取得字符数(emoji 算 1)
          const charLenOK = charLen >= 9 && charLen <= 15;
          const hasNumberOrContrast = NUMBER_RE.test(t.text) || CONTRAST_WORDS.some((w) => t.text.includes(w));
          const deathHits = DEATH_WORDS.filter((w) => t.text.includes(w));
          return {
            text: t.text,
            charLen,
            charLenOK,
            hasNumberOrContrast,
            deathHits,
            issues: [
              !charLenOK ? `字数 ${charLen}(应 9-15)` : null,
              !hasNumberOrContrast ? '缺数字或反差词' : null,
              deathHits.length > 0 ? `死亡词:${deathHits.join('/')}` : null,
            ].filter(Boolean) as string[],
          };
        });
        const hookTypeSet = new Set(titles.map((t) => t.hookType));
        const differentiated = hookTypeSet.size >= Math.min(5, titles.length);
        const titlesWithIssues = titleLints.filter((t) => t.issues.length > 0).length;

        return {
          ok: true as const,
          postId,
          count: titles.length,
          titles,
          // 2026-05-20 v9 P0.1 · 标题质量自检结果(给 LLM 看 · 不强阻断 · 让 agent 决定是否重出)
          lints: {
            titleCount: titles.length,
            titlesWithIssues,
            hookTypeDifferentiated: differentiated,
            hookTypeCount: hookTypeSet.size,
            details: titleLints,
            recommendation:
              titlesWithIssues > 0 || !differentiated
                ? `⚠️ ${titlesWithIssues} 条标题有问题 / hookType 差异化=${differentiated}(${hookTypeSet.size}种)· 可考虑重跑 proposeTitles 让 LLM 优化(若用户已挑好可不重出)`
                : '✅ 5 条标题全合规 · hookType 差异化达标',
          },
          basedOnTopCount: topTitles.length,
          accountName: account.name,
        };
      },
    }),

    /** 生成正文 + 图卡 + 标签（核心工具，~30-60s） */
    generatePost: tool({
      description: '基于 post 的 brief，调 AI 生成完整正文 + 图卡文案 + 标签。会自动跑 critic 并尝试 1-2 次重写。post 必须已存在且有 brief（用 createBrief）。生成后 status 自动从 brief → draft。**单次耗时 30-90 秒**。',
      inputSchema: z.object({
        postId: z.string(),
        cardCount: z.number().int().min(3).max(10).default(5).describe('图卡数量（含封面），默认 5'),
      }),
      execute: async ({ postId, cardCount }) => {
        const post = await ctx.prisma.post.findFirst({
          where: { id: postId, accountId: ctx.accountId },
        });
        if (!post) throw new ToolError('post 不存在或不属于当前账号');

        const brief = post.brief as Record<string, unknown> | null;
        if (!brief || typeof brief !== 'object' || !('topic' in brief)) {
          throw new ToolError('该 post 没有 brief，先 createBrief');
        }

        const topic = String(brief.topic ?? post.title ?? '');
        const angle = String(brief.angle ?? '');
        const pointsRaw = brief.points;
        const points = Array.isArray(pointsRaw) ? pointsRaw.map(String) : [];
        const audience = String(brief.audience ?? '');
        const richTopic = [
          topic,
          angle ? `角度：${angle}` : '',
          points.length ? `要点：\n${points.map(p => `- ${p}`).join('\n')}` : '',
          audience ? `受众：${audience}` : '',
        ].filter(Boolean).join('\n\n');

        const skeletonV01 = toV01Skeleton(post.skeleton);
        const theme = post.theme as ThemeId;

        // 2026-05-16 去套路化 v1:查近 5 篇 published 的 body 前 100 字
        // 注入 prompt 让 LLM 主动避免复用旧套路开头
        const recentPosts = await ctx.prisma.post.findMany({
          where: { accountId: ctx.accountId, status: 'published' },
          orderBy: { publishedAt: 'desc' },
          take: 5,
          select: { body: true },
        });
        const recentOpenings = recentPosts
          .map((p) => (p.body ?? '').slice(0, 100))
          .filter((s) => s.length > 0);

        // 2026-05-20 v10 P0.1 · 真实样本 few-shot 注入
        // 按 vertical 路由(复用 P1.10 的 pickVertical)· 挑 2 篇 manualVerified=true 的样本
        const accountForGen = await ctx.prisma.account.findUnique({
          where: { id: ctx.accountId },
          select: { niches: true },
        });
        const verticalForSample = pickVertical(accountForGen?.niches ?? []);
        const humanSamples = await pickSamplesForPrompt({
          prisma: ctx.prisma,
          accountId: ctx.accountId,
          vertical: verticalForSample,
          skeleton: (skeletonV01 as string) ?? undefined,
          count: 2,
        });
        const humanSamplesBlock = formatSamplesAsFewShot(humanSamples);

        // 2026-05-22 v11 P0.B · Top5/Bottom5 反灌 + 完整 vertical block 注入 generatePost
        // 之前只 proposeTitles 用 · generatePost 不用 → 标题学历史 / 正文不学的断层
        // 改造:跟 proposeTitles 对齐 · 让正文生成也看自家成功/失败 + 赛道差异化
        const [topPostsForGen, bottomPostsForGen] = await Promise.all([
          getAccountTopPosts(ctx.prisma, ctx.accountId, 5),
          getAccountBottomPosts(ctx.prisma, ctx.accountId, 5),
        ]);
        const historyPromptBlock = formatHistoryAsPrompt({
          topPosts: topPostsForGen,
          bottomPosts: bottomPostsForGen,
          includeBody: true, // 正文阶段需要 body preview · 不只标题
        });
        const verticalPromptBlock = formatVerticalAsPrompt(verticalForSample);
        // eslint-disable-next-line no-console
        console.log(
          `[generatePost prompt] vertical=${verticalForSample} · ` +
            `top=${topPostsForGen.length} · bottom=${bottomPostsForGen.length} · ` +
            `samples=${humanSamples.length} · post=${postId}`,
        );

        const result = await generateFromTopic(
          richTopic,
          theme,
          cardCount,
          (skeletonV01 as V01Skeleton | undefined) ?? undefined,
          recentOpenings,
          humanSamplesBlock || undefined,
          historyPromptBlock || undefined, // 🆕 v11 P0.B
          verticalPromptBlock || undefined, // 🆕 v11 P0.B
        );

        const updated = await ctx.prisma.post.update({
          where: { id: postId },
          data: {
            title: result.title,
            body: result.body,
            tags: result.tags,
            cards: result.cards as unknown as Prisma.InputJsonValue,
            skeleton: toPrismaSkeleton((result.skeleton as string | undefined) ?? skeletonV01),
            selfCheck: result.selfCheck
              ? (result.selfCheck as unknown as Prisma.InputJsonValue)
              : Prisma.JsonNull,
            critic: result.critic
              ? (result.critic as unknown as Prisma.InputJsonValue)
              : Prisma.JsonNull,
            status: PostStatus.draft,
            aigcLabeled: true,
          },
        });
        // 2026-05-20 v10 softer 后端 lint(5 维度 + 自然钩子 + 骨架使用)
        // 跟 v9 比改:阈值从「< 4 报 issue」改成「< 3 报 issue」· 钩子加 natural 类型 · 注释从 5 锚点改 5 维度
        const sc = result.selfCheck;
        const fiveAnchors = {
          timeAnchor: !!sc?.timeAnchor,
          numberAnchor: !!sc?.numberAnchor,
          brandAnchor: !!sc?.brandAnchor,
          selfMock: !!sc?.selfMock,
          casualWord: !!sc?.casualWord,
        };
        const fiveAnchorsHit = Object.values(fiveAnchors).filter(Boolean).length;
        // v10 softer:endingHookType 加 natural · 没指定也不强制报 issue
        const endingHookOK = !!sc?.endingHookType;
        // 死亡词:结尾不能含「希望对你有帮助/希望能帮到你/记得点赞/欢迎评论」等
        const ENDING_DEATH_WORDS = ['希望对你有帮助', '希望能帮到你', '记得点赞', '记得收藏', '欢迎评论', '总而言之', '综上所述', '希望大家'];
        const endingTail = (updated.body || '').slice(-80);
        const endingDeathHits = ENDING_DEATH_WORDS.filter((w) => endingTail.includes(w));
        // 骨架命中:看 result.skeleton 是否落入 4 选 1
        const VALID_SKELETONS = ['hpss-i', 'list', 'anti-tutorial', 'case-study'];
        const skeletonOK = !!result.skeleton && VALID_SKELETONS.includes(result.skeleton);

        const lintIssues: string[] = [];
        // v10 softer:< 3 个细节才报 issue(从 v9 的 < 4 放宽 · 给样本节奏留发挥空间)
        if (fiveAnchorsHit < 3) {
          const missing = Object.entries(fiveAnchors)
            .filter(([, v]) => !v)
            .map(([k]) => k);
          lintIssues.push(`真实感细节只命中 ${fiveAnchorsHit}/5 · 缺:${missing.join('/')}(v10 softer:有 3 个即可)`);
        }
        // 结尾死亡词命中仍要报(v10 仍保留)
        if (endingDeathHits.length > 0) lintIssues.push(`结尾死亡词命中:${endingDeathHits.join('/')}`);
        if (!skeletonOK) lintIssues.push(`骨架未落入 4 选 1(当前=${result.skeleton ?? 'undefined'})`);

        // 2026-05-20 v10 P0.2 · 样板感检测(开头 / 锚点 / 结尾 跟近 3-5 篇比对)
        // 取近 5 篇 published body 作 recentBodies(已经在上面查过 recentPosts)
        const recentBodiesFull = recentPosts.map((p) => p.body ?? '').filter(Boolean);
        const openingSameness = detectOpeningSameness(updated.body, recentBodiesFull);
        const anchorSameness = detectAnchorSameness(updated.body, recentBodiesFull);
        const endingSameness = detectEndingSameness(updated.body, recentBodiesFull);
        const maxSamenessScore = Math.max(
          openingSameness.score,
          anchorSameness.score,
          endingSameness.score,
        );
        if (maxSamenessScore >= 0.6) {
          // 命中阈值 · 报 issue 给 agent 看 · 但不强制重出
          const worst = [openingSameness, anchorSameness, endingSameness]
            .filter((s) => s.score >= 0.5)
            .sort((a, b) => b.score - a.score)[0];
          lintIssues.push(`样板感重(${(maxSamenessScore * 100).toFixed(0)}%):${worst.details}`);
        }

        // 2026-05-22 v11 P0.C · 生成完毕后内嵌跑 9 维度评分器 + 重写循环
        // 规则:
        //   - 总分 < 60:全文重写 1 轮(再跑 generateFromTopic + 加 topIssues 提示)
        //   - 60 ≤ total < 70:不强制重写 · 让 agent 看到分数后决定(黄牌)
        //   - ≥ 70:静默通过
        // 2 轮后仍 < 60 标 needsUserReview · 不阻断 return(由 markPublished 60 硬门兜底)
        let finalQuality;
        try {
          finalQuality = await runQualityScore({
            prisma: ctx.prisma,
            accountId: ctx.accountId,
            postId: updated.id,
          });
        } catch (err) {
          // 评分失败不阻断生成 · 标记为 null(后续 markPublished 会兜底再评)
          // eslint-disable-next-line no-console
          console.error('[generatePost] runQualityScore 首轮失败:', err);
          finalQuality = null;
        }

        let qualityRewriteCount = 0;
        if (finalQuality && finalQuality.total < 60) {
          // 重写 1 轮 · 把 topIssues + topSuggestions 作为 hint 加到 prompt
          qualityRewriteCount = 1;
          try {
            const rewriteHint =
              `[v11 重写提示] 上一轮 9 维度评分 ${finalQuality.total}/100(F 级)· ` +
              `主要问题:${finalQuality.topIssues.join('; ')}\n` +
              `建议:${finalQuality.topSuggestions.join('; ')}\n` +
              `重写时**针对性修复**上述问题 · 不要换主题 · 还是「${topic}」`;
            // eslint-disable-next-line no-console
            console.log(
              `[generatePost rewrite] post=${updated.id} · 首轮 ${finalQuality.total} < 60 · 触发重写`,
            );
            const retryResult = await generateFromTopic(
              richTopic + '\n\n' + rewriteHint,
              theme,
              cardCount,
              (skeletonV01 as V01Skeleton | undefined) ?? undefined,
              recentOpenings,
              humanSamplesBlock || undefined,
              historyPromptBlock || undefined,
              verticalPromptBlock || undefined,
            );
            await ctx.prisma.post.update({
              where: { id: postId },
              data: {
                title: retryResult.title,
                body: retryResult.body,
                tags: retryResult.tags,
                cards: retryResult.cards as unknown as Prisma.InputJsonValue,
                skeleton: toPrismaSkeleton(
                  (retryResult.skeleton as string | undefined) ?? skeletonV01,
                ),
                selfCheck: retryResult.selfCheck
                  ? (retryResult.selfCheck as unknown as Prisma.InputJsonValue)
                  : Prisma.JsonNull,
                critic: retryResult.critic
                  ? (retryResult.critic as unknown as Prisma.InputJsonValue)
                  : Prisma.JsonNull,
              },
            });
            // 第 2 轮评分
            finalQuality = await runQualityScore({
              prisma: ctx.prisma,
              accountId: ctx.accountId,
              postId: updated.id,
            });
            // eslint-disable-next-line no-console
            console.log(
              `[generatePost rewrite] post=${updated.id} · 重写后 ${finalQuality.total}` +
                (finalQuality.total < 60 ? ' · 仍 < 60 · 标 needsUserReview' : ' · 通过'),
            );
          } catch (err) {
            // eslint-disable-next-line no-console
            console.error('[generatePost] 重写或第 2 轮评分失败:', err);
          }
        }

        // 最终查一次 db(可能已被重写更新)
        const finalPost = await ctx.prisma.post.findUnique({
          where: { id: updated.id },
        });

        return {
          postId: finalPost?.id ?? updated.id,
          status: finalPost?.status ?? updated.status,
          title: finalPost?.title ?? updated.title,
          bodyLength: (finalPost?.body ?? updated.body).length,
          tagCount: (finalPost?.tags ?? updated.tags).length,
          cardCount: Array.isArray(finalPost?.cards ?? updated.cards)
            ? (finalPost?.cards as unknown[] ?? updated.cards).length
            : 0,
          criticScore: (result.critic as { totalScore?: number } | undefined)?.totalScore,
          retries: result.retries,
          // 2026-05-22 v11 P0.C · 质量评分结果(放最前 · agent 第一眼看到)
          quality: finalQuality
            ? {
                total: finalQuality.total,
                grade: finalQuality.grade,
                topIssues: finalQuality.topIssues,
                topSuggestions: finalQuality.topSuggestions,
                rewriteCount: qualityRewriteCount,
                needsUserReview: finalQuality.total < 60,
                recommendation:
                  finalQuality.total < 60
                    ? `🚫 总分 ${finalQuality.total}/100 (F 级) · 重写 ${qualityRewriteCount} 轮后仍 < 60 · markPublished 会被阻断 · 建议先 critic-diagnose 或调整 brief`
                    : finalQuality.total < 70
                      ? `⚠️ 总分 ${finalQuality.total}/100 (C 级) · 黄牌警告 · 跟用户讲清「${finalQuality.topIssues[0] ?? '主要扣分点'}」后再决定`
                      : finalQuality.total < 85
                        ? `✅ 总分 ${finalQuality.total}/100 (B 级) · 可以发`
                        : `✨ 总分 ${finalQuality.total}/100 (A 级) · 高质量`,
              }
            : null,
          // 后端 lint 结果(给 agent 决定要不要重出)
          // v9: skeleton/fiveAnchors/endingHook/death/issues · v10 加 sameness · v11 加 quality(在外层)
          lints: {
            skeletonUsed: result.skeleton,
            skeletonOK,
            fiveAnchorsHit,
            fiveAnchors,
            endingHookType: sc?.endingHookType,
            endingHookOK,
            endingDeathHits,
            // 2026-05-20 v10 P0.2 · 样板感检测结果(开头/锚点/结尾 vs 近 5 篇)
            sameness: {
              opening: openingSameness,
              anchor: anchorSameness,
              ending: endingSameness,
              maxScore: maxSamenessScore,
            },
            issues: lintIssues,
            overallOK: lintIssues.length === 0,
            recommendation:
              lintIssues.length > 0
                ? `⚠️ 正文质量有 ${lintIssues.length} 个问题(${lintIssues[0]} 等)· 可考虑跑 critic / 重出 generatePost`
                : '✅ 5 锚点 + 4 类钩子 + 骨架全合规',
          },
        };
      },
    }),

    /** Stage A · text 路径专属:生成纯文字笔记(不出图卡/不出 AI 图/不出视频) */
    generatePostText: tool({
      description:
        '基于 post 的 brief 生成**纯文字**笔记(title + body + tags)。' +
        '适用于 contentForm=text 的笔记(只发纯文字内容,UI 不显示图卡)。\n' +
        '内部跟 generatePost 调同一个 LLM,但语义上告诉系统"这是纯文字形式"。' +
        '生成完 post.cards 字段会被写入(数据冗余),但 UI 在 contentForm=text 时不渲染它。\n' +
        '⚠️ 调用前提:post.contentForm 必须是 text(用 setSessionMeta 先切)。' +
        '如果当前是 image_cards/image_ai/video,应该调对应路径的 tool 而不是这个。',
      inputSchema: z.object({
        postId: z.string(),
      }),
      execute: async ({ postId }) => {
        const post = await ctx.prisma.post.findFirst({
          where: { id: postId, accountId: ctx.accountId },
        });
        if (!post) throw new ToolError('post 不存在或不属于当前账号');
        if (post.contentForm !== 'text') {
          throw new ToolError(
            `post.contentForm=${post.contentForm},不是 text。先 setSessionMeta({contentForm:'text'}) 切到纯文字`,
          );
        }

        const brief = post.brief as Record<string, unknown> | null;
        if (!brief || typeof brief !== 'object' || !('topic' in brief)) {
          throw new ToolError('该 post 没有 brief,先 createBrief');
        }

        const topic = String(brief.topic ?? post.title ?? '');
        const angle = String(brief.angle ?? '');
        const pointsRaw = brief.points;
        const points = Array.isArray(pointsRaw) ? pointsRaw.map(String) : [];
        const audience = String(brief.audience ?? '');
        const richTopic = [
          topic,
          angle ? `角度:${angle}` : '',
          points.length ? `要点:\n${points.map(p => `- ${p}`).join('\n')}` : '',
          audience ? `受众:${audience}` : '',
          '【输出形式:纯文字笔记,不需要图卡分页,正文应该作为一个完整段落组合可读】',
        ].filter(Boolean).join('\n\n');

        const skeletonV01 = toV01Skeleton(post.skeleton);
        const theme = post.theme as ThemeId;

        // 复用 generateFromTopic(虽然会顺手生 cards,但 text 模式 UI 不渲染)
        // 2026-05-16:同样注入近期开头让 text 路径也去套路化
        const recentPostsText = await ctx.prisma.post.findMany({
          where: { accountId: ctx.accountId, status: 'published' },
          orderBy: { publishedAt: 'desc' },
          take: 5,
          select: { body: true },
        });
        const recentOpeningsText = recentPostsText
          .map((p) => (p.body ?? '').slice(0, 100))
          .filter((s) => s.length > 0);

        const result = await generateFromTopic(
          richTopic,
          theme,
          5, // cardCount 固定 5,反正不渲染
          (skeletonV01 as V01Skeleton | undefined) ?? undefined,
          recentOpeningsText,
        );

        const updated = await ctx.prisma.post.update({
          where: { id: postId },
          data: {
            title: result.title,
            body: result.body,
            tags: result.tags,
            cards: result.cards as unknown as Prisma.InputJsonValue, // 冗余写入,UI 不显示
            skeleton: toPrismaSkeleton((result.skeleton as string | undefined) ?? skeletonV01),
            selfCheck: result.selfCheck
              ? (result.selfCheck as unknown as Prisma.InputJsonValue)
              : Prisma.JsonNull,
            critic: result.critic
              ? (result.critic as unknown as Prisma.InputJsonValue)
              : Prisma.JsonNull,
            status: PostStatus.draft,
            aigcLabeled: true,
          },
        });
        return {
          postId: updated.id,
          status: updated.status,
          title: updated.title,
          bodyLength: updated.body.length,
          tagCount: updated.tags.length,
          contentForm: updated.contentForm,
          criticScore: (result.critic as { totalScore?: number } | undefined)?.totalScore,
        };
      },
    }),

    /** 跑 critic 诊断（不写库，只返回建议）*/
    runCritic: tool({
      description: '对 post 跑去 AI 味诊断，返回 totalScore + diffSuggestions[]（具体的 before→after 改写建议）。不直接改正文（agent 用 applyCriticDiff 决定哪些 diff 接受）。',
      inputSchema: z.object({
        postId: z.string(),
      }),
      execute: async ({ postId }) => {
        const post = await ctx.prisma.post.findFirst({
          where: { id: postId, accountId: ctx.accountId },
        });
        if (!post) throw new ToolError('post 不存在或不属于当前账号');

        // 2026-05-16 v1:拉近 5 篇 published body 前 150 字,让 critic 评多样性
        const recentPostsForCritic = await ctx.prisma.post.findMany({
          where: {
            accountId: ctx.accountId,
            status: 'published',
            id: { not: postId },  // 排除自己
          },
          orderBy: { publishedAt: 'desc' },
          take: 5,
          select: { body: true },
        });
        const recentOpenings = recentPostsForCritic
          .map((p) => (p.body ?? '').slice(0, 150))
          .filter((s) => s.length > 0);

        const result = await criticDiagnose({
          title: post.title,
          body: post.body,
          tags: post.tags,
          recentOpenings,
        });
        return {
          totalScore: result.totalScore,
          diffSuggestions: result.diffSuggestions ?? [],
        };
      },
    }),

    /**
     * 【Stage 1.2 新】扫描 post 的 title + body,返回违禁词命中列表(含 LLM 出的替换建议)
     * 一般在 generatePost 之后、askUserToConfirm(confirm_body) 之前调一次。
     * UI 上 BodyQualityPanel 直接读 trpc.agentChat.getBodyQualityHits(它内部也会调到底层 detectBanned)。
     */
    detectBannedInPost: tool({
      description:
        '扫描 post 的 title + body 是否有平台违禁词(当前小红书词典)。返回命中列表:\n' +
        '  [{ word, severity (block|warn), anchor (title|body), suggestedReplacement }]\n' +
        '建议在 generatePost 后立即调一次,把结果一起在 askUserToConfirm(confirm_body) 给用户看。\n' +
        'block 级违禁词必须改完才能进下一步(askUserToConfirm 的 OK 按钮会被 UI 置灰)。',
      inputSchema: z.object({
        postId: z.string(),
      }),
      execute: async ({ postId }) => {
        const post = await ctx.prisma.post.findFirst({
          where: { id: postId, accountId: ctx.accountId },
          select: { title: true, body: true },
        });
        if (!post) throw new ToolError('post 不存在或不属于当前账号');

        const dict = await getBannedDict();
        const titleHits = detectBanned(post.title || '', dict).map((h) => ({
          ...h,
          anchor: 'title' as const,
        }));
        const bodyHits = detectBanned(post.body || '', dict).map((h) => ({
          ...h,
          anchor: 'body' as const,
        }));
        const allHits = [...titleHits, ...bodyHits];

        if (allHits.length === 0) {
          return {
            ok: true as const,
            postId,
            totalHits: 0,
            blockCount: 0,
            warnCount: 0,
            hits: [],
          };
        }

        // 让 LLM 给每个命中词生成"替换建议"(更地道、保留语义、避开词典词)
        // 一次出全部,避免 N+1 LLM 调用
        const suggestions = await suggestBannedReplacements(
          allHits.map((h) => h.word),
          post.title,
          post.body,
        );

        const hitsWithReplacement = allHits.map((h, i) => ({
          word: h.word,
          severity: h.severity,
          anchor: h.anchor,
          category: h.category,
          index: h.index,
          suggestedReplacement: suggestions[h.word] || '',
        }));

        return {
          ok: true as const,
          postId,
          totalHits: allHits.length,
          blockCount: allHits.filter((h) => h.severity === 'block').length,
          warnCount: allHits.filter((h) => h.severity === 'warn').length,
          hits: hitsWithReplacement,
        };
      },
    }),

    /**
     * 【Stage 1.3 新】把某个违禁词的 before 替换成 after,只改一次(replace-first)
     * 跟 applyCriticDiff 设计一样,语义上专门给"违禁词替换"用,trace 更清晰。
     */
    applyBannedReplace: tool({
      description:
        '把 post 里某个违禁词替换成更合规的表达(replace-first,跟 applyCriticDiff 同样模式)。' +
        '通常用户在 BodyQualityPanel 勾选要应用的违禁词替换后,把列表注入 user message,' +
        'agent 看到后循环调本工具。\n' +
        '⚠️ before 必须能在当前 post 的 anchor 字段里找到才能替换,否则报错。',
      inputSchema: z.object({
        postId: z.string(),
        anchor: z.enum(['title', 'body']).describe('在哪一段替换'),
        before: z.string().min(1).describe('要被替换的违禁词原文'),
        after: z.string().describe('替换后的合规表达'),
      }),
      execute: async ({ postId, anchor, before, after }) => {
        const post = await ctx.prisma.post.findFirst({
          where: { id: postId, accountId: ctx.accountId },
        });
        if (!post) throw new ToolError('post 不存在或不属于当前账号');
        const current = post[anchor] as string;
        if (!current.includes(before)) {
          throw new ToolError(
            `${anchor} 里找不到 "${before.slice(0, 30)}",可能已被其他改动覆盖`,
          );
        }
        const next = current.replace(before, after);
        const updated = await ctx.prisma.post.update({
          where: { id: postId },
          data: {
            [anchor]: next,
            status: 'polishing' as const,
          },
        });
        return {
          ok: true as const,
          postId: updated.id,
          anchor,
          replaced: { before, after },
          newLength: next.length,
          status: updated.status,
        };
      },
    }),

    /** 应用 critic 给的某条 diff 到 post 正文（before→after replace-first）*/
    applyCriticDiff: tool({
      description: '应用 runCritic 返回的某一条 diff 到 post 的 title 或 body 上。before 串必须能在当前 post 里找到才能替换。建议：先读 critic.diffSuggestions[]，挑高 severity 的接受。',
      inputSchema: z.object({
        postId: z.string(),
        anchor: z.enum(['title', 'body']).default('body'),
        before: z.string().min(1).describe('要被替换的旧文本'),
        after: z.string().describe('替换后的新文本'),
      }),
      execute: async ({ postId, anchor, before, after }) => {
        const post = await ctx.prisma.post.findFirst({
          where: { id: postId, accountId: ctx.accountId },
        });
        if (!post) throw new ToolError('post 不存在或不属于当前账号');
        const current = post[anchor] as string;
        if (!current.includes(before)) {
          throw new ToolError(`${anchor} 里找不到 "${before.slice(0, 30)}"，可能已被其他改动覆盖`);
        }
        const next = current.replace(before, after);
        const updated = await ctx.prisma.post.update({
          where: { id: postId },
          data: {
            [anchor]: next,
            status: 'polishing' as const,
          },
        });
        return {
          postId: updated.id,
          anchor,
          newLength: next.length,
          status: updated.status,
        };
      },
    }),

    /** 直接修改 post 字段（agent 微调用，不会改 status 为 published）*/
    updatePostField: tool({
      description: '直接修改 post 的某个字段。可改：title / body / tags / theme / aigcLabeled。**不能改 status 为 published**（必须用 markPublished + user confirm）。',
      inputSchema: z.object({
        postId: z.string(),
        title: z.string().optional(),
        body: z.string().optional(),
        tags: z.array(z.string()).optional(),
        theme: z.string().optional(),
        aigcLabeled: z.boolean().optional(),
      }),
      execute: async (input) => {
        const post = await ctx.prisma.post.findFirst({
          where: { id: input.postId, accountId: ctx.accountId },
        });
        if (!post) throw new ToolError('post 不存在或不属于当前账号');

        const data: Prisma.PostUpdateInput = {};
        if (input.title !== undefined) data.title = input.title;
        if (input.body !== undefined) data.body = input.body;
        if (input.tags !== undefined) data.tags = input.tags;
        if (input.theme !== undefined) data.theme = input.theme;
        if (input.aigcLabeled !== undefined) data.aigcLabeled = input.aigcLabeled;

        if (Object.keys(data).length === 0) {
          throw new ToolError('updatePostField 至少要传一个字段');
        }

        const updated = await ctx.prisma.post.update({
          where: { id: input.postId },
          data,
        });
        return {
          postId: updated.id,
          updated: Object.keys(data),
          status: updated.status,
        };
      },
    }),
  };
}
