// 「一键直达半自动发布」核心 helper · 把 packageZip 输出"暂存"到桌面 + 打开网页
//
// 流程:
//   1. 找 zip / packagedir(packageZip 后的本地路径)
//   2. 解压 / copy 到 ~/Desktop/v3-publish/<postId>/(扁平结构便于拖拽)
//   3. 打开 macOS Finder 显示该目录(用户拖拽图)
//   4. 打开 creator.xiaohongshu.com 发布页(用户在网页粘贴文案 + 上传图)
//   5. 把 title 顺手复制到剪贴板(用户切到网页粘贴第一栏)
//
// 设计:这是 server-side 的"一键操作"。lib/publish/clipboard.ts 配合用。

import { promises as fs } from 'fs';
import path from 'path';
import { homedir, platform } from 'os';
import { spawn } from 'child_process';
import { writeToClipboard } from './clipboard';

export interface StagePublishInput {
  postId: string;
  /** packageZip 写出的本地目录(里面有 5 张 PNG + 4 个 txt) */
  outputDir: string;
  /** 顺手复制到剪贴板的内容(默认 title;调用方传 body / tags 也行) */
  contentToCopy: string;
  /** 要打开的发布网页(默认小红书创作中心) */
  publishUrl?: string;
}

export interface StagePublishResult {
  ok: boolean;
  stagedDir: string;         // 桌面上的目录(用户在这里看到 5 张图)
  clipboard: {
    ok: boolean;
    bytesWritten: number;
    errorMessage?: string;
  };
  finderOpened: boolean;
  publishWebOpened: boolean;
  errorMessages: string[];
}

const DEFAULT_XHS_PUBLISH_URL =
  'https://creator.xiaohongshu.com/publish/publish?source=official';

/**
 * 一键 stage:把发布物料铺到桌面 + 打开网页 + 复制 title
 *
 * 错误处理:每一步独立 try/catch,某步失败不阻塞下一步,最后汇总 errorMessages
 */
export async function stagePublish(
  input: StagePublishInput,
): Promise<StagePublishResult> {
  const errorMessages: string[] = [];
  const url = input.publishUrl ?? DEFAULT_XHS_PUBLISH_URL;

  // 1. 把 packageZip 输出目录复制到 ~/Desktop/v3-publish/<postId>/
  const stagedDir = path.join(
    homedir(),
    'Desktop',
    'v3-publish',
    input.postId,
  );
  try {
    // 先清掉再复制(避免残留旧文件)
    await fs.rm(stagedDir, { recursive: true, force: true });
    await fs.mkdir(stagedDir, { recursive: true });
    // 遍历 outputDir 把文件 copy 过去(扁平结构)
    const entries = await fs.readdir(input.outputDir);
    for (const name of entries) {
      const src = path.join(input.outputDir, name);
      const dst = path.join(stagedDir, name);
      const stat = await fs.stat(src);
      if (stat.isFile()) {
        await fs.copyFile(src, dst);
      }
      // 非文件(子目录)暂时跳过 — 当前 packageZip 输出都是扁平的
    }
  } catch (e) {
    errorMessages.push(
      `复制到桌面失败: ${e instanceof Error ? e.message : String(e)}`,
    );
  }

  // 2. 复制 title(或其他内容)到剪贴板
  const clipboardResult = await writeToClipboard(input.contentToCopy).catch(
    (e): Awaited<ReturnType<typeof writeToClipboard>> => ({
      ok: false,
      platform: 'unsupported',
      bytesWritten: 0,
      errorMessage: e instanceof Error ? e.message : String(e),
    }),
  );
  if (!clipboardResult.ok) {
    errorMessages.push('复制到剪贴板失败: ' + clipboardResult.errorMessage);
  }

  // 3. 打开 Finder(macOS · open .;Linux · xdg-open)
  let finderOpened = false;
  try {
    finderOpened = await openLocalFolder(stagedDir);
    if (!finderOpened) errorMessages.push('打开 Finder 失败(可能非 macOS)');
  } catch (e) {
    errorMessages.push(
      `打开 Finder 异常: ${e instanceof Error ? e.message : String(e)}`,
    );
  }

  // 4. 打开发布网页
  let publishWebOpened = false;
  try {
    publishWebOpened = await openUrl(url);
    if (!publishWebOpened) errorMessages.push('打开网页失败(可能非 macOS)');
  } catch (e) {
    errorMessages.push(
      `打开网页异常: ${e instanceof Error ? e.message : String(e)}`,
    );
  }

  return {
    ok: errorMessages.length === 0,
    stagedDir,
    clipboard: {
      ok: clipboardResult.ok,
      bytesWritten: clipboardResult.bytesWritten,
      errorMessage: clipboardResult.errorMessage,
    },
    finderOpened,
    publishWebOpened,
    errorMessages,
  };
}

/** 打开本地目录(macOS Finder / Linux xdg-open) */
export async function openLocalFolder(absPath: string): Promise<boolean> {
  const p = platform();
  if (p !== 'darwin' && p !== 'linux') return false;
  const cmd = p === 'darwin' ? 'open' : 'xdg-open';
  return await new Promise<boolean>((resolve) => {
    try {
      const proc = spawn(cmd, [absPath], { stdio: 'ignore', detached: true });
      proc.unref();
      proc.on('error', () => resolve(false));
      // 不等 close — open 命令非阻塞返回
      setTimeout(() => resolve(true), 100);
    } catch {
      resolve(false);
    }
  });
}

/** 打开 URL(macOS open / Linux xdg-open) */
export async function openUrl(url: string): Promise<boolean> {
  const p = platform();
  if (p !== 'darwin' && p !== 'linux') return false;
  const cmd = p === 'darwin' ? 'open' : 'xdg-open';
  return await new Promise<boolean>((resolve) => {
    try {
      const proc = spawn(cmd, [url], { stdio: 'ignore', detached: true });
      proc.unref();
      proc.on('error', () => resolve(false));
      setTimeout(() => resolve(true), 100);
    } catch {
      resolve(false);
    }
  });
}
