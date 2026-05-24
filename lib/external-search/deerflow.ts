// Smart Search Agent (deerflow) HTTP 客户端
//
// 服务: https://deerflowtest.r2-d2.work
// doc: system-v3/docs/接口使用说明.md
//
// 模型: POST /api/search 创建异步任务 → 拿 taskId
//       GET /api/search/{taskId}/detail 轮询直到 status='completed' 或 'failed'
//       completed 后 platforms[] 含 markdown 文件 URL,直接 fetch 拿内容

const DEFAULT_BASE = 'https://deerflowtest.r2-d2.work';

function getBaseUrl(): string {
  return process.env.DEERFLOW_BASE_URL || DEFAULT_BASE;
}

export type SearchStatus =
  | 'queued'
  | 'planning'
  | 'evaluating'
  | 'discovering'
  | 'hydrating'
  | 'validating_results'
  | 'compiling_wiki'
  | 'completed'
  | 'failed';

export interface SearchTaskCreate {
  taskId: string;
  status: SearchStatus;
  pollUrl: string;
  requestId: string;
}

export interface SearchPlatformFile {
  name: string;
  fileType: string; // 'markdown' 等
  phase: string | null;
  url: string;
}

export interface SearchPlatform {
  platform: string; // 'youtube' / '36kr' / 'github' / ...
  files: SearchPlatformFile[];
}

export interface SearchTaskDetail {
  taskId: string;
  query: string;
  status: SearchStatus;
  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  dataReadyAt: string | null;
  reportStatus: string;
  progress: {
    phase: string;
    discoveryTotal: number;
    discoveryDone: number;
    detailTotal: number;
    detailDone: number;
    itemCount: number;
  };
  activeNode: string | null;
  lastEventAt: string | null;
  itemCount: number;
  errorCount: number;
  platforms: SearchPlatform[];
  requestId: string;
}

export class DeerflowAPIError extends Error {
  constructor(public status: number, public code: string, public detail: string) {
    super(`Deerflow ${status} ${code}: ${detail.slice(0, 200)}`);
    this.name = 'DeerflowAPIError';
  }
}

/** 创建检索任务,立即返回 taskId(202 Accepted) */
export async function createSearchTask(
  query: string,
  requestId?: string,
): Promise<SearchTaskCreate> {
  const url = `${getBaseUrl()}/api/search`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (requestId) headers['X-Request-Id'] = requestId;

  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({ query }),
  });
  const data = (await res.json()) as
    | SearchTaskCreate
    | { code: number; message: string; requestId: string };

  if (!res.ok) {
    const err = data as { code: number; message: string };
    throw new DeerflowAPIError(
      res.status,
      err.message ?? 'UNKNOWN',
      JSON.stringify(err),
    );
  }
  return data as SearchTaskCreate;
}

/** 查询任务详情 */
export async function getSearchTaskDetail(
  taskId: string,
  requestId?: string,
): Promise<SearchTaskDetail> {
  const url = `${getBaseUrl()}/api/search/${encodeURIComponent(taskId)}/detail`;
  const headers: Record<string, string> = {};
  if (requestId) headers['X-Request-Id'] = requestId;

  const res = await fetch(url, { headers });
  const data = (await res.json()) as
    | SearchTaskDetail
    | { code: number; message: string; requestId: string };

  if (!res.ok) {
    const err = data as { code: number; message: string };
    throw new DeerflowAPIError(
      res.status,
      err.message ?? 'UNKNOWN',
      JSON.stringify(err),
    );
  }
  return data as SearchTaskDetail;
}

/**
 * 创建任务后轮询直到完成或超时。
 *
 * @param query - 搜索关键词
 * @param opts.maxWaitMs - 最长等待(默认 300_000 = 5 分钟,跟 plan 决策一致)
 * @param opts.pollIntervalMs - 轮询间隔(默认 3_000)
 * @param opts.requestId - 自定义 trace id
 *
 * 返回时 detail.status 一定是 'completed';否则 throw。
 */
export async function searchAndWait(opts: {
  query: string;
  maxWaitMs?: number;
  pollIntervalMs?: number;
  requestId?: string;
}): Promise<SearchTaskDetail> {
  const maxWaitMs = opts.maxWaitMs ?? 300_000;
  const pollIntervalMs = opts.pollIntervalMs ?? 3_000;
  const requestId = opts.requestId;

  const created = await createSearchTask(opts.query, requestId);
  const taskId = created.taskId;

  const deadline = Date.now() + maxWaitMs;
  let lastDetail: SearchTaskDetail | null = null;
  while (Date.now() < deadline) {
    lastDetail = await getSearchTaskDetail(taskId, requestId);
    if (lastDetail.status === 'completed') return lastDetail;
    if (lastDetail.status === 'failed') {
      throw new DeerflowAPIError(
        500,
        'TASK_FAILED',
        `task ${taskId} 状态 failed,errorCount=${lastDetail.errorCount}`,
      );
    }
    // 等下一轮
    await new Promise((r) => setTimeout(r, pollIntervalMs));
  }
  // 超时
  throw new DeerflowAPIError(
    504,
    'TASK_TIMEOUT',
    `task ${taskId} 等了 ${Math.round(maxWaitMs / 1000)}s 还没 completed(最新 status=${lastDetail?.status ?? '?'})`,
  );
}

/**
 * fetch markdown 文件原文(限制大小避免炸 context)
 *
 * @param maxBytes - 最多返回多少字节,超过截断(默认 8000 字节,大概 2000-3000 中文字)
 * @param skipBytes - 跳过开头多少字节再开始截(默认 800,跳过 markdown 通常的目录/概览/元信息块)
 *
 * 设计:文档开头通常是 `# 标题 / ## 目录 / 概览段`,真正干货(具体视频标题、播放量、
 * 评论金句)在中间。LLM 拿原文做选题信号时,跳开头能拿到更密集的信号。
 * 短文档(< skipBytes + 2000)不跳,直接 slice 前 maxBytes。
 */
export async function fetchMarkdownContent(
  url: string,
  maxBytes = 8000,
  skipBytes = 800,
): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new DeerflowAPIError(
      res.status,
      'FETCH_MARKDOWN_FAIL',
      `cannot fetch ${url}`,
    );
  }
  const text = await res.text();
  // 短文档不跳,直接取前 maxBytes
  if (text.length <= skipBytes + 2000) {
    return text.length <= maxBytes
      ? text
      : text.slice(0, maxBytes) + '\n\n…(已截断,完整内容见原 url)';
  }
  // 长文档跳开头 skipBytes 再取 maxBytes
  const sliced = text.slice(skipBytes, skipBytes + maxBytes);
  const head = `…(已跳过开头 ${skipBytes} 字节目录/元信息,直接看正文)\n\n`;
  const tail =
    text.length > skipBytes + maxBytes ? '\n\n…(已截断,完整内容见原 url)' : '';
  return head + sliced + tail;
}
