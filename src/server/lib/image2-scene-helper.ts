// Stage B · image_ai 路径的共享逻辑
//
// agent tool(generateImage2Scene / regenerateImage2)和 tRPC mutation
// 都调用这里,避免重复实现。

import { promises as fs } from 'fs';
import path from 'path';
import { Prisma, type PrismaClient } from '@prisma/client';
import { generateImage2 } from '@/lib/image2/gigacoder';
import type { ScenePlanItem } from '@/lib/image2/scene-prompts';

export type ImageSize = '1024x1024' | '1024x1536' | '1536x1024';
export type SceneGenMode = 'generate' | 'regenerate';

export interface SceneGenInput {
  prisma: PrismaClient;
  accountId: string;
  postId: string;
  sceneId: string;
  size: ImageSize;
  mode: SceneGenMode;
  /** 仅 regenerate 模式有意义,改 prompt_zh */
  newPromptZh?: string;
}

export interface SceneGenResult {
  ok: true;
  postId: string;
  sceneId: string;
  imageUrl: string;
  ms: number;
  revisedPrompt: string;
  promptChanged: boolean;
}

/**
 * 按 sceneId 生成/重生单张 AI 图,写回 post.scenePlan[i].imageUrl + imageUrls 同步
 */
export async function runImage2SceneGenerate(
  opts: SceneGenInput,
): Promise<SceneGenResult> {
  const { prisma, accountId, postId, sceneId, size, mode, newPromptZh } = opts;

  const post = await prisma.post.findFirst({
    where: { id: postId, accountId },
  });
  if (!post) throw new Error('post 不存在或不属于当前账号');
  if (post.contentForm !== 'image_ai') {
    throw new Error(`post.contentForm=${post.contentForm},不是 image_ai`);
  }

  const scenes = readScenePlan(post.scenePlan);
  const idx = scenes.findIndex((s) => s.id === sceneId);
  if (idx < 0) {
    throw new Error(
      `scenePlan 里找不到 sceneId=${sceneId}(现有: ${scenes.map((s) => s.id).join(',') || '(空)'})`,
    );
  }

  const scene = scenes[idx];
  const usePrompt = newPromptZh ?? scene.prompt_zh;
  if (!usePrompt) {
    throw new Error(`scene ${sceneId} 没有 prompt_zh(也没传 newPromptZh)`);
  }

  // generate 模式且已有图 → 应该用 regenerate
  // 这里宽松:都能跑,但语义上 generate=首次,regenerate=已有图后改 prompt
  const r = await generateImage2({ prompt: usePrompt, size });

  const outDir = path.join(process.cwd(), 'public', 'image2', postId);
  await fs.mkdir(outDir, { recursive: true });
  const filename = `${sceneId}.png`;
  await fs.writeFile(path.join(outDir, filename), Buffer.from(r.base64, 'base64'));
  const imageUrl = `image2/${postId}/${filename}`;

  const updatedScenes = [...scenes];
  updatedScenes[idx] = {
    ...scene,
    prompt_zh: usePrompt, // 若用户改了 prompt,落库
    imageUrl,
    generatedAt: new Date().toISOString(),
    ms: r.ms,
  };

  // 同步 imageUrls(老 UI 也能显示,且 chat preview 顶部图列表用这个)
  const newImageUrls = updatedScenes
    .map((s) => s.imageUrl)
    .filter((u): u is string => !!u);

  await prisma.post.update({
    where: { id: postId },
    data: {
      scenePlan: updatedScenes as unknown as Prisma.InputJsonValue,
      imageUrls: newImageUrls,
      ...(mode === 'generate' && post.status === 'brief' ? { status: 'draft' as const } : {}),
    },
  });

  return {
    ok: true,
    postId,
    sceneId,
    imageUrl,
    ms: r.ms,
    revisedPrompt: r.revisedPrompt,
    promptChanged: !!newPromptZh,
  };
}

function readScenePlan(raw: unknown): ScenePlanItem[] {
  if (!raw || !Array.isArray(raw)) return [];
  return raw as ScenePlanItem[];
}
