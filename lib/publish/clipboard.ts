// 跨平台剪贴板写入 · 给"一键复制 title/body/tags"用
//
// 当前优先支持 macOS(pbcopy),Linux 用 xclip,Windows 不支持(用户主用 Mac)
// 实施在 server side:用 child_process.spawn 调原生命令,把内容通过 stdin 传过去
//
// 注意:这是 server-side 操作 — 因为 Next.js dev / prod 都跑在用户本机 macOS,
// pbcopy 直接能用。不能用在云端部署(那里没有 GUI 剪贴板)

import { spawn } from 'child_process';
import { platform } from 'os';

export type ClipboardPlatform = 'darwin' | 'linux' | 'win32' | 'unsupported';

export function getClipboardPlatform(): ClipboardPlatform {
  const p = platform();
  if (p === 'darwin') return 'darwin';
  if (p === 'linux') return 'linux';
  if (p === 'win32') return 'win32';
  return 'unsupported';
}

export interface ClipboardResult {
  ok: boolean;
  platform: ClipboardPlatform;
  bytesWritten: number;
  errorMessage?: string;
}

/**
 * 把字符串写到系统剪贴板
 *
 * macOS: pbcopy(stdin)
 * Linux: xclip -selection clipboard(stdin · 需先 apt install xclip)
 * Windows: 暂不支持
 */
export async function writeToClipboard(text: string): Promise<ClipboardResult> {
  const p = getClipboardPlatform();
  const bytesWritten = Buffer.byteLength(text, 'utf8');

  if (p === 'unsupported') {
    return {
      ok: false,
      platform: p,
      bytesWritten: 0,
      errorMessage: '当前系统不支持剪贴板写入(只支持 macOS / Linux)',
    };
  }

  if (p === 'win32') {
    return {
      ok: false,
      platform: p,
      bytesWritten: 0,
      errorMessage: 'Windows 暂不支持(用户主用 macOS;后续可加 clip.exe 支持)',
    };
  }

  // macOS · pbcopy
  // Linux · xclip -selection clipboard
  const cmd = p === 'darwin' ? 'pbcopy' : 'xclip';
  const args = p === 'darwin' ? [] : ['-selection', 'clipboard'];

  return await new Promise<ClipboardResult>((resolve) => {
    let proc;
    try {
      proc = spawn(cmd, args, { stdio: ['pipe', 'ignore', 'pipe'] });
    } catch (e) {
      resolve({
        ok: false,
        platform: p,
        bytesWritten: 0,
        errorMessage: `spawn ${cmd} 失败: ${e instanceof Error ? e.message : String(e)}`,
      });
      return;
    }

    let stderr = '';
    proc.stderr?.on('data', (c) => {
      stderr += c.toString();
    });
    proc.on('error', (err) => {
      resolve({
        ok: false,
        platform: p,
        bytesWritten: 0,
        errorMessage: `${cmd} 不可用: ${err.message}${p === 'linux' ? ' (Linux 需要 sudo apt install xclip)' : ''}`,
      });
    });
    proc.on('close', (code) => {
      if (code === 0) {
        resolve({ ok: true, platform: p, bytesWritten });
      } else {
        resolve({
          ok: false,
          platform: p,
          bytesWritten: 0,
          errorMessage: `${cmd} exit code ${code}: ${stderr.slice(0, 200)}`,
        });
      }
    });
    proc.stdin?.end(text, 'utf8');
  });
}
