// Remotion 渲染管线 · v2 内同进程版本
// 设计要点:
//   1. bundle() 第一次跑后整个 process 复用(模块级 promise)
//   2. mutation 立即返回,渲染在后台跑;前端 1.5s 轮询 getRenderStatus
//   3. 进度落 jobs Map(进程内,dev 热重载会丢);最终状态落 DB
//   4. ffmpeg 由 @remotion/renderer 自带,无须外部安装
//   5. 首次渲染会下载 Chrome Headless Shell(~150MB),后续走缓存

import path from 'path';
import { promises as fs } from 'fs';
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
// 注意:从 ./types 而不是 ./XhsVideo 引入 —— XhsVideo.tsx 会触发 'remotion' runtime,
// 在 Next.js server-side(RSC / route)上下文里直接 evaluation 会炸 React.createContext
import type { VideoProps } from '@/remotion/types';
import { calcDurationInFrames } from '@/remotion/types';
import { prisma } from '@/src/server/db';

export type JobState = {
  progress: number;       // 0..1
  startedAt: number;
  step: 'bundling' | 'selecting' | 'rendering';
};

const jobs = new Map<string, JobState>();
export const getJobState = (postId: string): JobState | null =>
  jobs.get(postId) ?? null;

let bundlePromise: Promise<string> | null = null;
/** 模块级 bundle 缓存,被 startRender + renderCoverStill 共用,避免重复 webpack */
export function getBundle(): Promise<string> {
  if (!bundlePromise) {
    bundlePromise = bundle({
      entryPoint: path.join(process.cwd(), 'remotion', 'index.ts'),
      // 内置 webpack 默认配置就够;后续要 Tailwind / 字体再加 webpackOverride
    }).catch((err) => {
      // 失败时清掉 promise 让下次重试
      bundlePromise = null;
      throw err;
    });
  }
  return bundlePromise;
}

export const VIDEO_OUTPUT_DIR = path.join(
  process.cwd(),
  'data',
  'video-renders',
);

/**
 * 启动渲染(后台 fire-and-forget)。
 * 调用方应:先在 DB 里把 status 设为 queued,然后 void startRender(...).catch(...)
 *
 * 2026-05-19 v8 · 支持 compositionId + 自定义 durationInFrames(给 PPT 视频用)
 */
export async function startRender(
  postId: string,
  inputProps: Record<string, unknown>,
  options?: {
    /** Composition id · 默认 'XhsVideo'(tools_list)· PPT 用 'PPTVideo' */
    compositionId?: string;
    /** 自定义总帧数 · 不传则按 XhsVideo 的 calcDurationInFrames 算(tools_list 默认) */
    durationInFrames?: number;
  },
): Promise<string> {
  jobs.set(postId, { progress: 0, startedAt: Date.now(), step: 'bundling' });
  await prisma.post.update({
    where: { id: postId },
    data: { videoRenderStatus: 'rendering', videoRenderError: null },
  });

  try {
    const serveUrl = await getBundle();

    const job = jobs.get(postId);
    if (job) job.step = 'selecting';

    const compositionId = options?.compositionId ?? 'XhsVideo';
    // 兜底:老 caller 没传 durationInFrames 时按 VideoProps 算(tools_list 行为)
    const durationInFrames =
      options?.durationInFrames ??
      calcDurationInFrames(inputProps as unknown as VideoProps, 30);

    const remotionPort = 38000 + Math.floor(Math.random() * 1000);
    const composition = await selectComposition({
      serveUrl,
      id: compositionId,
      inputProps,
      port: remotionPort,
    });

    if (job) job.step = 'rendering';

    await fs.mkdir(VIDEO_OUTPUT_DIR, { recursive: true });
    const outPath = path.join(VIDEO_OUTPUT_DIR, `${postId}.mp4`);

    await renderMedia({
      composition: { ...composition, durationInFrames },
      serveUrl,
      codec: 'h264',
      outputLocation: outPath,
      inputProps,
      onProgress: ({ progress }) => {
        const j = jobs.get(postId);
        if (j) j.progress = progress;
      },
      // 复用 v2 已下载的 Chrome for Testing,避免再下 Chrome Headless Shell
      browserExecutable: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
      chromiumOptions: { headless: true },
      port: remotionPort + 1,
    });

    const durationSec = durationInFrames / 30;
    await prisma.post.update({
      where: { id: postId },
      data: {
        videoRenderStatus: 'done',
        videoUrl: `video-renders/${postId}.mp4`,
        videoDurationSec: durationSec,
        videoRenderedAt: new Date(),
      },
    });

    jobs.delete(postId);
    return outPath;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    await prisma.post.update({
      where: { id: postId },
      data: { videoRenderStatus: 'failed', videoRenderError: msg.slice(0, 500) },
    });
    jobs.delete(postId);
    throw err;
  }
}
