// Agent tools: 外部检索(2 个)
//
// 把用户自建的 Smart Search Agent 服务(deerflow)包装成 agent tool,
// 让 v3 选题阶段可以根据外部社交媒体热点出选题。
//
// 调用模型: tool 内部硬等到完成或 5 分钟超时(用户决策——宁可卡 agent loop 也要拿结果)。
// 注意:需要在 .env 设 AGENT_MAX_MS=420000(7 分钟),否则 runner 累计时长 check 会拦。

import { tool } from 'ai';
import { z } from 'zod';
import type { AgentCtx } from '../types';
import { ToolError } from '../types';
import {
  searchAndWait,
  getSearchTaskDetail,
  fetchMarkdownContent,
  DeerflowAPIError,
  type SearchTaskDetail,
  type SearchPlatform,
} from '@/lib/external-search/deerflow';

/** 选每个平台最多 1 个 markdown 文件(避免 fetch 太多 + token 爆)
 *
 * 2026-05-11 调整:maxCount 2 → 4
 * 原因:用户实测发现 deerflow 信号 LLM 没用上,改到 4 个平台给更多素材覆盖,
 * 跟 system-prompt 规则 F"候选必须显式引用 📎 外部信号"配套。
 */
function pickPromisingMarkdowns(
  platforms: SearchPlatform[],
  maxCount = 4,
): Array<{ platform: string; fileName: string; url: string }> {
  const out: Array<{ platform: string; fileName: string; url: string }> = [];
  for (const p of platforms) {
    for (const f of p.files) {
      if (f.fileType !== 'markdown') continue;
      if (f.phase) continue; // 跳过中间阶段产物,只要资料正文
      out.push({ platform: p.platform, fileName: f.name, url: f.url });
      break; // 每个平台只挑第一个
    }
    if (out.length >= maxCount) break;
  }
  return out;
}

/** 把 detail 转成给 agent 的精简结构(去掉时间戳/lastEventAt 等噪声字段)
 *
 * 2026-05-11 新增 allTitles 字段:
 * 所有 platform.files 里 markdown 类型(且不是中间 phase 产物)的 name 扁平化成一个数组。
 * 文件名通常就是"标题"(如《AI 简历改写工具 5 个实测》),标题本身就是热度信号 ——
 * LLM 看 fileNames 列表能 spot 出哪些方向被多个平台同时讨论,作为信号源。
 */
function shapeDetailForAgent(detail: SearchTaskDetail) {
  const allTitles: Array<{ platform: string; title: string }> = [];
  for (const p of detail.platforms) {
    for (const f of p.files) {
      if (f.fileType !== 'markdown' || f.phase) continue;
      allTitles.push({ platform: p.platform, title: f.name });
    }
  }
  return {
    taskId: detail.taskId,
    query: detail.query,
    status: detail.status,
    itemCount: detail.itemCount,
    errorCount: detail.errorCount,
    progress: detail.progress,
    allTitles, // ★ 扁平标题列表 — LLM 当"热点信号源"用,挑出多平台同热的方向
    platforms: detail.platforms.map((p) => ({
      platform: p.platform,
      fileCount: p.files.length,
      files: p.files.map((f) => ({ name: f.name, url: f.url, fileType: f.fileType })),
    })),
  };
}

export function buildExternalSearchTools(ctx: AgentCtx) {
  // 用 runId 当 X-Request-Id,便于跟踪
  const buildReqId = () => `v3-run-${ctx.runId.slice(0, 12)}`;

  return {
    searchExternalHotTopics: tool({
      description:
        '调用 Smart Search 外部服务,搜索某主题在主流新媒体(youtube/36kr/github/知乎/B站等)' +
        '的最新内容,LLM 汇总成 markdown 报告。**慢任务,通常 90-300 秒**——tool 内部硬等' +
        '直到完成或 5 分钟超时。期间 agent loop 会停在这一步。\n' +
        '**仅在用户明确说"热点 / 调研 / 趋势 / 行业最新 / 别人都在写啥 / 最近什么火"等时调**。' +
        '不要默认调,不要 niche 饱和就主动调,不要每次选题都调。\n' +
        '返回:taskId + platforms[](按平台分组的资料文件列表) + allTitles[](扁平标题列表,标题本身就是热度信号) ' +
        '+ summaries[](最多 4 个文件的精炼内容,跳过开头目录后取约 8000 字节)。\n' +
        '⚠️ 你拿到结果后,在 askUserToConfirm 的候选输出里**必须显式**为每条候选标注「📎 外部信号: <平台>《<标题>》」' +
        '——否则视为没用本 tool,违反选题硬规则 F。allTitles 和 summaries 给的就是用来填这个引用的素材。',
      inputSchema: z.object({
        query: z
          .string()
          .min(2)
          .max(200)
          .describe(
            '搜索关键词或完整问题,如"AI 视频生成工具最近有什么新动向" / "GitHub 上 AI 简历改写最近有啥火的库"',
          ),
      }),
      execute: async ({ query }) => {
        // 关键设计:整个 tool 全包 try/catch,任何错误都**return** 不 throw。
        // 原因:ai SDK streamText 对 tool throw 处理不一致,onStepFinish 不一定收到 toolResults,
        // 导致 step 表没 tool_result 记录,LLM 下一步会 hallucinate "超时了" 之类乱描述。
        // 改成 return {ok: false, error: '...'} 后 LLM 能正确看到错误内容,trace 也能落库。
        const startedAt = Date.now();
        try {
          const detail = await searchAndWait({
            query,
            maxWaitMs: 300_000, // 5 分钟硬等
            pollIntervalMs: 3_000,
            requestId: buildReqId(),
          });

          // 抓最多 4 个平台的 markdown,每个跳开头 800 字节(目录/概览)再取 8000 字节
          const picked = pickPromisingMarkdowns(detail.platforms, 4);
          const summaries: Array<{
            platform: string;
            fileName: string;
            url: string;
            contentHead: string;
          }> = [];
          for (const f of picked) {
            try {
              const content = await fetchMarkdownContent(f.url, 8000, 800);
              summaries.push({
                platform: f.platform,
                fileName: f.fileName,
                url: f.url,
                contentHead: content,
              });
            } catch (e) {
              summaries.push({
                platform: f.platform,
                fileName: f.fileName,
                url: f.url,
                contentHead:
                  '(抓取失败: ' +
                  (e instanceof Error ? e.message.slice(0, 100) : String(e)) +
                  ')',
              });
            }
          }

          return {
            ok: true as const,
            ...shapeDetailForAgent(detail),
            summaries,
            elapsedMs: Date.now() - startedAt,
          };
        } catch (e) {
          // 真实错误打到 dev log,trace 落 ok:false 给 agent 看
          const elapsedMs = Date.now() - startedAt;
          // eslint-disable-next-line no-console
          console.error(
            `[searchExternalHotTopics] FAILED after ${elapsedMs}ms ·`,
            'query =', query,
            '·  error =',
            e,
          );
          if (e instanceof DeerflowAPIError) {
            return {
              ok: false as const,
              errorKind: e.code,
              errorMessage: `外部检索失败: HTTP ${e.status} ${e.code} — ${e.detail.slice(0, 200)}`,
              elapsedMs,
              hint:
                e.code === 'TASK_TIMEOUT'
                  ? '任务排队/搜索超过 5 分钟没完成,可以告诉用户"外部检索这次没成,我用账号内数据给你看候选"'
                  : '外部检索服务可能临时不可用,降级用账号内数据出候选',
            };
          }
          const errMsg = e instanceof Error ? e.message : String(e);
          return {
            ok: false as const,
            errorKind: 'UNKNOWN',
            errorMessage: `外部检索失败: ${errMsg.slice(0, 200)}`,
            elapsedMs,
            hint: '可能是网络/服务异常,降级用账号内数据出候选',
          };
        }
      },
    }),

    peekSearchTask: tool({
      description:
        '查 searchExternalHotTopics 创建过的某个 task 的最新状态(供调试或恢复)。' +
        '正常流程不需要调——主 tool 会硬等到完成。如果你之前调 searchExternalHotTopics 超时了,' +
        '用这个查最新进度;或者用户问"我的检索跑到哪了"时调。',
      inputSchema: z.object({
        taskId: z.string().describe('searchExternalHotTopics 返回的 taskId'),
      }),
      execute: async ({ taskId }) => {
        // 跟 searchExternalHotTopics 同样的设计:不 throw,return 失败结构
        try {
          const detail = await getSearchTaskDetail(taskId, buildReqId());
          return {
            ok: true as const,
            ...shapeDetailForAgent(detail),
          };
        } catch (e) {
          // eslint-disable-next-line no-console
          console.error('[peekSearchTask] FAILED · taskId =', taskId, '· error =', e);
          if (e instanceof DeerflowAPIError) {
            return {
              ok: false as const,
              errorKind: e.code,
              errorMessage: `查询 task 失败: HTTP ${e.status} ${e.code} — ${e.detail.slice(0, 200)}`,
            };
          }
          const errMsg = e instanceof Error ? e.message : String(e);
          return {
            ok: false as const,
            errorKind: 'UNKNOWN',
            errorMessage: `查询 task 失败: ${errMsg.slice(0, 200)}`,
          };
        }
      },
    }),
  };
}
