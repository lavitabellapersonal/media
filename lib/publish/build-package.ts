// 共享的「打发布物料包」逻辑 · 2026-05-13 改造为按 contentForm 分支
// 2026-05-19 v8 改造:short_video/long_video 合并为 video + videoType 分 4 种风格 · 兼容老数据
//
// 之前的 bug:无论 contentForm 是什么,都跑 renderCard(用图卡模板渲染 cards),
//   → image_ai 路径下,把 cards 数据(generatePost 顺手填的冗余)渲染成图卡,
//     真正的 AI 演示图(在 public/image2/{postId}/scene-*.png)被丢掉
//
// 现在按 contentForm 分支:
//   image_cards  → 渲染 cards 模板(puppeteer / renderCard)
//   image_ai     → 复制 public/image2/{postId}/scene-*.png 到 outputDir
//   text         → 没图,只写 title.txt / body.txt / tags.txt
//   video        → 复制 post.videoUrl 指向的 MP4 文件 · 4 种 videoType 共用此分支
//                  (legacy short_video / long_video 也走此分支)

import { promises as fs } from 'fs';
import path from 'path';
import type { CardData } from '@/lib/types';
import { SKELETON_LABELS } from '@/lib/types'; // 2026-06-02 · 骨架英文值翻中文
import { renderCard } from '@/lib/renderer';
import type { ScenePlanItem } from '@/lib/image2/scene-prompts';
import { isVideoContentForm, inferVideoType } from '@/lib/content-form-helpers';
import type { VideoType } from '@prisma/client';

export interface PackagePostInput {
  id: string;
  contentForm: string; // 'text' | 'image_cards' | 'image_ai' | 'video' | 'short_video'(legacy) | 'long_video'(legacy)
  /** 2026-05-19 v8 新 · contentForm=video 时区分 4 种视频风格 · 老 post 用 inferVideoType 推断 */
  videoType?: VideoType | null;
  title: string;
  body: string;
  tags: string[];
  info: string | null;
  skeleton: string | null;
  cards: unknown;
  imageUrls: string[];
  scenePlan: unknown;
  videoUrl: string | null;
  /** 2026-05-17 v2 · 视频路径用 · gpt-image-2 AI 生成的封面图(相对 /public) */
  coverImageUrl: string | null;
  critic: unknown;
  aigcLabeled: boolean;
}

export interface PackageResult {
  outputDir: string;
  files: string[];
  imageFiles: string[]; // 仅图(checklist 引用)
  videoFile: string | null;
  contentForm: string;
}

const PUBLIC_DIR = path.join(process.cwd(), 'public');

function getPackageRoot(): string {
  return (
    process.env.XHS_POSTS_DIR || path.join(process.cwd(), 'data', 'publish-packages')
  );
}

function getBaseUrl(): string {
  // 2026-05-27 hotfix R · fallback 端口动态读 PORT,对齐 PM2 实际监听
  // (prod ecosystem.config.js PORT=3344,dev 默认 3003)
  return (
    process.env.INTERNAL_BASE_URL ||
    `http://localhost:${process.env.PORT || 3003}`
  );
}

/** 重写 outputDir 之前先清干净,避免旧文件残留(比如旧 cards 渲染图) */
async function cleanOutputDir(outputDir: string): Promise<void> {
  try {
    await fs.rm(outputDir, { recursive: true, force: true });
  } catch {
    // 忽略
  }
  await fs.mkdir(outputDir, { recursive: true });
}

/**
 * 主入口 · 按 contentForm 分支打包
 */
export async function buildPackage(
  post: PackagePostInput,
): Promise<PackageResult> {
  const outputDir = path.join(getPackageRoot(), post.id);
  await cleanOutputDir(outputDir);

  const files: string[] = [];
  const imageFiles: string[] = [];
  let videoFile: string | null = null;

  // 2026-06-02 · bom=true 给"纯阅读"文档(publish.md / publish-checklist.txt)前置 UTF-8 BOM,
  //   保证任意编辑器正确识别编码、中文不乱码;粘贴源(body-with-tags.txt)/机器读文件(title/tags.txt)
  //   不加 BOM,避免给剪贴板内容混入 BOM 字符
  const writeText = async (name: string, content: string, bom = false) => {
    await fs.writeFile(path.join(outputDir, name), (bom ? String.fromCharCode(0xfeff) : '') + content, 'utf-8');
    files.push(name);
  };

  // ============ 按 contentForm 分支处理图/视频 ============

  if (post.contentForm === 'image_cards') {
    // 走 puppeteer 渲染 cards 模板
    const cards = Array.isArray(post.cards) ? (post.cards as CardData[]) : [];
    const baseUrl = getBaseUrl();
    for (let i = 0; i < cards.length; i++) {
      const buf = await renderCard(baseUrl, post.id, i);
      const filename = i === 0 ? 'cover.png' : `page-${i}.png`;
      await fs.writeFile(path.join(outputDir, filename), buf);
      files.push(filename);
      imageFiles.push(filename);
    }
  } else if (post.contentForm === 'image_ai') {
    // 复制 public/image2/{postId}/scene-*.png 到 outputDir
    // 优先用 scenePlan(有 id + imageUrl),fallback 用 post.imageUrls
    const scenes = Array.isArray(post.scenePlan)
      ? (post.scenePlan as ScenePlanItem[])
      : [];
    const fromScenes = scenes
      .filter((s) => s.imageUrl)
      .map((s, idx) => ({
        srcRel: s.imageUrl as string, // "image2/post-50/scene-1.png"
        dstFilename: idx === 0 ? 'cover.png' : `page-${idx}.png`,
        sceneId: s.id,
      }));
    const fromImageUrls = (post.imageUrls ?? []).map((u, idx) => ({
      srcRel: u,
      dstFilename: idx === 0 ? 'cover.png' : `page-${idx}.png`,
      sceneId: `image-${idx + 1}`,
    }));
    const list = fromScenes.length > 0 ? fromScenes : fromImageUrls;

    for (const { srcRel, dstFilename } of list) {
      const srcAbs = path.join(PUBLIC_DIR, srcRel);
      try {
        await fs.access(srcAbs);
      } catch {
        // 文件丢了跳过,不阻塞其他 scene
        // eslint-disable-next-line no-console
        console.warn(`[buildPackage] scene image 不存在: ${srcAbs} (跳过)`);
        continue;
      }
      const dst = path.join(outputDir, dstFilename);
      await fs.copyFile(srcAbs, dst);
      files.push(dstFilename);
      imageFiles.push(dstFilename);
    }
  } else if (isVideoContentForm(post.contentForm)) {
    // 2026-05-19 v8 · 4 种 videoType 共用此分支(classic_text_overlay / ppt_diagram / screen_demo / tools_list)
    // 老 short_video / long_video legacy 通过 isVideoContentForm 兼容
    const vt = inferVideoType(post.contentForm, post.videoType);

    // 2026-05-17 v2 · 先复制封面图(如果有 · gpt-image-2 出的 · 主要 classic/screen_demo 用)
    if (post.coverImageUrl) {
      const coverSrc = path.join(
        PUBLIC_DIR,
        post.coverImageUrl.replace(/^\//, ''),
      );
      try {
        await fs.access(coverSrc);
        const coverDst = path.join(outputDir, 'cover.png');
        await fs.copyFile(coverSrc, coverDst);
        files.push('cover.png');
        imageFiles.push('cover.png');
      } catch {
        // eslint-disable-next-line no-console
        console.warn(`[buildPackage] 封面图不存在: ${coverSrc} (跳过)`);
      }
    }

    // 复制 public/video/{postId}/*.mp4
    const videoUrl = post.videoUrl;
    if (videoUrl) {
      const srcAbs = path.join(PUBLIC_DIR, videoUrl);
      try {
        await fs.access(srcAbs);
        // 按 videoType 命名输出 MP4:short.mp4 / ppt.mp4 / demo.mp4 / long.mp4
        // 兜底用 video.mp4(无 videoType 或 unknown)
        let dstFilename = 'video.mp4';
        if (vt === 'classic_text_overlay') dstFilename = 'short.mp4';
        else if (vt === 'ppt_diagram') dstFilename = 'ppt.mp4';
        else if (vt === 'screen_demo') dstFilename = 'demo.mp4';
        else if (vt === 'tools_list') dstFilename = 'long.mp4';
        const dst = path.join(outputDir, dstFilename);
        await fs.copyFile(srcAbs, dst);
        files.push(dstFilename);
        videoFile = dstFilename;
      } catch {
        // eslint-disable-next-line no-console
        console.warn(`[buildPackage] 视频文件不存在: ${srcAbs}`);
      }
    }
  } else if (post.contentForm === 'text') {
    // 纯文字 — 不需要图/视频
  }

  // ============ 写文本文件(所有形式都写) ============
  // 老格式兼容(给现有脚本/插件用)
  if (post.title) await writeText('title.txt', post.title);
  if (post.body) await writeText('body.txt', post.body);
  if (post.tags.length) await writeText('tags.txt', post.tags.join(' '));
  if (post.info) await writeText('info.txt', post.info);

  // 2026-05-17 v2 · 一键发布包整合:publish.md(3 段清晰)+ body-with-tags.txt(粘正文用)
  const tagsLine =
    post.tags.length > 0
      ? post.tags
          .map((t) => (t.startsWith('#') ? t : `#${t}`))
          .join(' ')
      : '';
  const publishMdParts: string[] = [
    `# ${post.title || '(未命名)'}`,
    '',
    '---',
    '## 标题(粘贴到小红书"标题"框)',
    '',
    post.title || '(无)',
    '',
    '---',
    '## 正文 + 话题(粘贴到"正文"框 · 已合并 · 一次完成)',
    '',
    post.body || '(无)',
  ];
  if (tagsLine) {
    publishMdParts.push('', tagsLine);
  }
  publishMdParts.push('', '---', '## 话题清单(若小红书不识别合并版,逐个点选)', '');
  if (post.tags.length > 0) {
    publishMdParts.push(
      ...post.tags.map((t) => `- #${t.replace(/^#/, '')}`),
    );
  } else {
    publishMdParts.push('(无)');
  }
  if (post.info) {
    publishMdParts.push('', '---', '## 备注', '', post.info);
  }
  await writeText('publish.md', publishMdParts.join('\n'), true); // bom · 纯阅读文档

  // body-with-tags.txt:正文 + 话题一体,直接粘小红书正文框
  const bodyWithTags =
    (post.body || '') + (tagsLine ? `\n\n${tagsLine}` : '');
  if (bodyWithTags.trim().length > 0) {
    await writeText('body-with-tags.txt', bodyWithTags);
  }

  // ============ 发布清单(checklist) ============
  await writeText(
    'publish-checklist.txt',
    buildChecklist({
      postId: post.id,
      title: post.title,
      contentForm: post.contentForm,
      imageFiles,
      videoFile,
      hasCover: !!post.coverImageUrl,
      skeleton: post.skeleton,
      critic: post.critic,
      aigcLabeled: post.aigcLabeled,
    }),
    true, // bom · 纯阅读文档
  );

  return { outputDir, files, imageFiles, videoFile, contentForm: post.contentForm };
}

/** 生成发布清单文字 · 按 contentForm 给不同操作指引
 * 2026-05-17 v2:推荐 publish.md / body-with-tags.txt 一键粘贴流程 */
function buildChecklist(opts: {
  postId: string;
  title: string;
  contentForm: string;
  imageFiles: string[];
  videoFile: string | null;
  hasCover: boolean;
  skeleton: string | null;
  critic: unknown;
  aigcLabeled: boolean;
}): string {
  const aigc = opts.aigcLabeled
    ? '✅ 本稿件已勾选 AIGC 合成标识,发布页再次确认'
    : '⚠️ 本稿件未勾选 AIGC 标识 —— 发布时务必开启「内容含 AI 生成/合成」';
  const criticScore =
    opts.critic && typeof opts.critic === 'object' && 'totalScore' in opts.critic
      ? (opts.critic as { totalScore?: number }).totalScore
      : null;

  // 按 contentForm 给上传指引
  let uploadHint = '';
  if (opts.contentForm === 'image_cards') {
    uploadHint = `2. 上传 ${opts.imageFiles.length} 张图卡(cover.png + page-*.png)`;
  } else if (opts.contentForm === 'image_ai') {
    uploadHint = `2. 上传 ${opts.imageFiles.length} 张 AI 演示图(cover.png + page-*.png)`;
  } else if (isVideoContentForm(opts.contentForm)) {
    // 2026-05-17 v2 · 视频路径加封面引导(2026-05-19 v8 · 兼容 video 4 种 videoType + legacy)
    const coverHint = opts.hasCover
      ? '先上传 cover.png 作封面,再上传视频'
      : '⚠️ 封面未生成 → 用视频第一帧截图当封面(或重跑 generateVideoImages)';
    uploadHint = `2. ${coverHint}\n   视频:${opts.videoFile ?? '(未渲染)'}`;
  } else if (opts.contentForm === 'text') {
    uploadHint = '2. 纯文字笔记 · 不需要上传图片';
  }

  return [
    `发布清单(${opts.postId} · ${opts.title})`,
    `形式: ${opts.contentForm}`,
    '='.repeat(60),
    '',
    aigc,
    '',
    '【🚀 一键发布建议(2026-05-17 新)】',
    '✨ 推荐用 publish.md 和 body-with-tags.txt(本目录下,新增):',
    '   - publish.md  · 3 段格式,扫一眼看清「标题 / 正文+话题 / 话题列表」',
    '   - body-with-tags.txt · 正文末尾已带 #话题,直接整段粘到正文框',
    '',
    '【操作指引】',
    '1. 打开 https://creator.xiaohongshu.com/publish/publish?source=official',
    uploadHint,
    '3. 标题 ← 从 publish.md 「标题」段(或 title.txt)复制粘贴',
    '4. 正文 + 话题 ← 复制 body-with-tags.txt 全文,**一次粘贴**到正文框(已含 #话题)',
    '   ⚠️ 小红书若不识别 #话题 → 删掉末尾话题,再逐个从 tags.txt 点选',
    '5. 勾选「内容含 AI 生成/合成」',
    '6. 检查 → 点发布',
    '',
    '【发布后 0-30 分钟】用主号/小号问 1-2 个真问题引出对话(不要"沙发")',
    '【发布后 0-2 小时】所有评论必须回复,回评尽量带 1 个反问',
    '【建议发布时段】中午 12:00-13:30 或 晚 20:00-23:00',
    '',
    '【Meta】',
    `  骨架: ${opts.skeleton ? ((SKELETON_LABELS as Record<string, string>)[opts.skeleton] ?? opts.skeleton) : '(未指定)'}`,
    criticScore != null
      ? `  去 AI 味评分: ${criticScore}/100`
      : '  去 AI 味评分: (未诊断)',
  ].join('\n');
}

export { getPackageRoot };
