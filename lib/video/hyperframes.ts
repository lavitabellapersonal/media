// Hyperframes CLI wrapper · v3 Stage C
//
// 用 HeyGen 开源的 Hyperframes(HTML+GSAP → MP4)生成短视频
// docs: https://hyperframes.heygen.com/
// repo: https://github.com/heygen-com/hyperframes
//
// 工作流:
//   1. 输入: 短视频脚本(frames[])
//   2. 复制模板项目目录 → 临时工作目录(data/video-renders/{postId}/)
//   3. 占位符替换 index.html.template → index.html
//   4. 调 `npx hyperframes render` 在工作目录
//   5. 拿到 MP4,移到 public/video/{postId}/short.mp4
//
// 前置依赖(用户机器):
//   - ffmpeg(brew install ffmpeg) · 已验证 8.1.1 OK
//   - node >= 22 · 已验证 24.12 OK

import { promises as fs } from 'fs';
import path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

const HYPERFRAMES_VERSION = '0.5.7';
const TEMPLATE_DIR = path.join(
  process.cwd(),
  'public',
  'video-templates',
  'hyperframes-base',
);

/** 2026-05-19 v3 · 短视频内容类型 · 决定时长档 + 帧数 + 节奏弧线
 *  - news: 20s · 4 帧 · 资讯快讯
 *  - guide: 75s · 10 帧 · 干货清单
 *  - story: 90s · 7 帧 · 第一人称故事 / 复盘
 */
export type ShortVideoContentType = 'news' | 'guide' | 'story';

/** 2026-05-19 v8 · screen_demo 用 · 窗口外壳类型 */
export type WindowChromeType = 'mac_browser' | 'mac_ide' | 'mac_terminal' | 'mac_chat' | 'iphone_app';

/** 2026-05-19 v8 · screen_demo 用 · 操作类型 */
export type ActionStepType =
  | 'move_cursor'
  | 'click'
  | 'type'
  | 'scroll'
  | 'switch_tab'
  | 'show'
  | 'hide'
  | 'wait';

/** 2026-05-19 v8 · screen_demo 用 · 单个操作 step */
export interface ActionStep {
  type: ActionStepType;
  /** 从该帧开始的秒数 */
  startSec: number;
  /** 动作持续时间(秒) */
  durationSec: number;
  /** move_cursor 用 · 目标 [x, y] · 单位 px(1080×1920 坐标系) */
  cursorTo?: [number, number];
  /** click 用 · 点击位置 [x, y](自动伴随涟漪) */
  clickAt?: [number, number];
  /** type 用 · 文字内容(支持中文 + 代码) */
  typeText?: string;
  /** type 用 · CSS selector 或 id(以 #/.开头) */
  typeTarget?: string;
  /** scroll 用 · 向下滚动 px */
  scrollDelta?: number;
  /** switch_tab 用 · 切到第 N 个 tab(0-based) */
  switchToTab?: number;
  /** show/hide 用 · CSS selector */
  showTarget?: string;
}

/** 2026-05-19 v8 · screen_demo 用 · 浮动注释(小红书风 callout) */
export interface ScreenOverlay {
  /** 注释文字 · 4-10 字标语 */
  text: string;
  /** 位置 */
  pos: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'center-right';
  /** 样式 */
  style: 'callout' | 'arrow' | 'highlight';
  /** 出现时刻(秒) · 从该帧开始算 */
  showAtSec: number;
  /** 显示时长(秒) */
  durationSec: number;
}

export interface ShortVideoFrame {
  /** 单帧时长(秒)· cap 5-15s(2026-05-19 v8 屏幕演示扩到 15s) */
  duration: number;
  /** 主标题文字(必填) · 5-15 字 · 标语化抓眼 · screen_demo 时可为空 */
  bigText: string;
  /** 副标题(可选) · 10-30 字 · 补充/数字/例子 */
  smallText?: string;
  /** 入场动画 · 默认 fade_scale */
  animation?: 'fade_scale' | 'slide_up' | 'pop';
  /** 2026-05-17 v2 · 帧背景图(gpt-image-2 生)· 相对 /public,如 "/video/post-55/frame-1.png" */
  imageUrl?: string;
  /** 2026-05-17 v2 · 给 gpt-image-2 的 prompt,LLM 在 generateShortScript 出 */
  imagePrompt?: string;
  /** 2026-05-17 v2 · 底部字幕(若不指定,渲染时回退到不显示;短视频文字主轴还是 bigText) */
  caption?: string;
  /** 2026-05-19 v3 · 配音脚本(per frame · LLM 单独出 · generateVoiceForVideo 拼接成总配音)
   *  字数 ≈ duration × 4.5(普通话语速)· 中间用「·」自然过渡 */
  narration?: string;

  // ============================================================
  // 2026-05-19 v8 · screen_demo 专用字段(layout='screen_demo' 时使用)
  // ============================================================

  /** 帧布局类型 · 默认 'classic'(背景图+大字)· 'screen_demo' 走系统演示渲染 */
  layout?: 'classic' | 'screen_demo';

  /** screen_demo 用 · 窗口外壳类型 + 元数据 */
  windowChrome?: {
    type: WindowChromeType;
    /** 标题栏文字(IDE 文件名 / 终端标题) */
    title?: string;
    /** 浏览器地址栏 URL */
    url?: string;
    /** 浏览器 tabs · 至少 1 个 */
    tabs?: { name: string }[];
    /** 当前激活 tab(0-based) */
    activeTab?: number;
  };

  /** screen_demo 用 · 屏幕内容(按 chrome 类型不同含义不同) */
  screenContent?: {
    /** mac_browser / mac_chat / iphone_app 用 · 任意 HTML(可含 emoji) */
    pageHtml?: string;
    /** mac_ide 用 · 文件树 */
    files?: { name: string; active?: boolean }[];
    /** mac_ide 用 · 代码内容 */
    code?: string;
    /** mac_ide 用 · 代码语言 · 决定 syntax highlight class */
    codeLanguage?: 'python' | 'javascript' | 'tsx' | 'sh' | 'json' | 'plain';
    /** mac_terminal 用 · prompt 前缀 · 如 '$ ' / 'user@mac %' */
    promptPrefix?: string;
    /** mac_terminal 用 · 已有输出(打字机往这后面追加) */
    outputHistory?: string;
    /** iphone_app 用 · app 名称 */
    appName?: string;
    /** iphone_app 用 · app 内容 HTML */
    appBody?: string;
  };

  /** screen_demo 用 · 操作时序数组(按 startSec 顺序触发) */
  actions?: ActionStep[];

  /** screen_demo 用 · 浮动注释 callout 列表 */
  overlay?: ScreenOverlay[];
}

export interface ShortVideoScript {
  /** 视频标题(给 hyperframes 的元数据,实际不显示) */
  title: string;
  /** 所有帧(默认按 contentType 分:news=4 / guide=10 / story=7) */
  frames: ShortVideoFrame[];
  /** 主背景色 · 2026-05-16 改:默认 INS 清新 #FAFAFA(原来硬写 #FF2442 大红被用户吐槽) */
  bgColor?: string;
  /** 主文字色 · 2026-05-16 新增 · 跟 bgColor 配对(浅背景→深字,反之亦然) */
  textColor?: string;
  /** 强调色 · 2026-05-16 新增 · 数字 / 关键词高亮用 */
  accentColor?: string;
  /** 账号名(显示在视频底部) */
  accountName?: string;
  /** 2026-05-17 v2 · 封面图相对路径(也是 Post.coverImageUrl)· 不参与 hyperframes 渲染,只作 publish 用 */
  coverImageUrl?: string;
  /** 2026-05-19 v3 · 内容类型 · news(20s) / guide(75s) / story(90s) */
  contentType?: ShortVideoContentType;
  /** 2026-05-19 v3 · 总目标时长(秒)· 跟 frames.duration 求和应一致(后端等比缩放校验) */
  totalDurationSec?: number;
  /** 2026-05-19 v8 · 冗余字段 · 跟 post.videoType 一致(给前端 / 类型 narrow 用)
   *  classic_text_overlay → 经典背景图+大字(v6 三档 news/guide/story 共用)
   *  screen_demo          → 系统演示风(Stage 5 新增,共用此 ShortVideoScript 结构) */
  videoType?: 'classic_text_overlay' | 'screen_demo';
}

export interface RenderResult {
  /** 输出 MP4 相对 /public 的路径,如 "video/post-49/short.mp4" */
  videoUrl: string;
  /** 绝对路径(便于 fs 操作) */
  videoPathAbs: string;
  /** 文件大小(byte) */
  sizeBytes: number;
  /** 渲染耗时(ms) */
  ms: number;
  /** 总时长(秒) */
  durationSec: number;
}

/**
 * 把短视频脚本渲染成 MP4
 *
 * @param postId    用于工作目录隔离 + 输出文件命名
 * @param script    脚本(标题 + frames)
 * @param audioPathAbs 2026-05-16 新增 · 可选 · 如果传了就 ffmpeg 合成 MP4+MP3
 */
export async function renderShortVideo(
  postId: string,
  script: ShortVideoScript,
  audioPathAbs?: string,
): Promise<RenderResult> {
  if (!script.frames || script.frames.length === 0) {
    throw new Error('script.frames 为空,至少要 1 帧');
  }
  const totalDuration = script.frames.reduce((s, f) => s + f.duration, 0);
  if (totalDuration < 1 || totalDuration > 120) {
    throw new Error(`总时长 ${totalDuration}s 超出 1-120 秒范围`);
  }

  const startMs = Date.now();

  // 1. 工作目录(每个 postId 一个)
  const workDir = path.join(process.cwd(), 'data', 'video-renders', postId);
  await fs.rm(workDir, { recursive: true, force: true });
  await fs.mkdir(workDir, { recursive: true });

  // 2. 复制模板目录到工作目录(浅复制 hyperframes.json + index.html.template)
  const hjJson = await fs.readFile(
    path.join(TEMPLATE_DIR, 'hyperframes.json'),
    'utf8',
  );
  const tplHtml = await fs.readFile(
    path.join(TEMPLATE_DIR, 'index.html.template'),
    'utf8',
  );
  await fs.writeFile(path.join(workDir, 'hyperframes.json'), hjJson, 'utf8');

  // 2026-05-17 v2 · 把 generateVideoImages 出的 frame-*.png 复制到 workDir
  // 让 hyperframes/puppeteer 用相对路径 <img src="frame-1.png"> 找到
  const publicVideoDir = path.join(process.cwd(), 'public', 'video', postId);
  for (const f of script.frames) {
    if (!f.imageUrl) continue;
    const filename = path.basename(f.imageUrl);
    const src = path.join(publicVideoDir, filename);
    try {
      await fs.access(src);
      await fs.copyFile(src, path.join(workDir, filename));
    } catch {
      // 图丢失就清掉 imageUrl,让 buildFramesAndTimeline 退化为纯色帧
      f.imageUrl = undefined;
    }
  }

  // 3. 生成 frames HTML + GSAP timeline JS
  const { framesHtml, timelineJs } = buildFramesAndTimeline(script.frames);

  const indexHtml = tplHtml
    .replaceAll('{{TOTAL_DURATION}}', String(totalDuration))
    .replaceAll('{{FRAMES_HTML}}', framesHtml)
    .replaceAll('{{TIMELINE_JS}}', timelineJs)
    // 2026-05-16 v1:默认改 INS 清新 #FAFAFA(浅灰)· 之前 #FF2442 大红被用户吐槽
    .replaceAll('{{BG_COLOR}}', script.bgColor || '#FAFAFA')
    .replaceAll('{{TEXT_COLOR}}', script.textColor || '#262626')
    .replaceAll('{{ACCENT_COLOR}}', script.accentColor || '#FF6B9D')
    .replaceAll(
      '{{ACCOUNT_NAME}}',
      (script.accountName || '内容运营助理').slice(0, 32),
    );

  await fs.writeFile(path.join(workDir, 'index.html'), indexHtml, 'utf8');
  await fs.writeFile(
    path.join(workDir, 'meta.json'),
    JSON.stringify({ id: postId, name: script.title, createdAt: new Date().toISOString() }, null, 2),
    'utf8',
  );

  // 4. 跑 hyperframes render
  // 用 -y 避免交互
  const cmd = `cd ${JSON.stringify(workDir)} && npx -y hyperframes@${HYPERFRAMES_VERSION} render`;
  let stdout = '';
  let stderr = '';
  try {
    const r = await execAsync(cmd, {
      maxBuffer: 1024 * 1024 * 50, // 50 MB
      timeout: 600_000, // 10 分钟
    });
    stdout = r.stdout;
    stderr = r.stderr;
  } catch (e) {
    const err = e as { stdout?: string; stderr?: string; message?: string };
    throw new Error(
      `hyperframes render 失败:\n${err.stderr?.slice(0, 500) ?? ''}\n${err.message ?? ''}`,
    );
  }

  // 5. 找输出 MP4(hyperframes 输出到 renders/ 下,名字带时间戳)
  const rendersDir = path.join(workDir, 'renders');
  let entries: string[] = [];
  try {
    entries = await fs.readdir(rendersDir);
  } catch {
    throw new Error(
      `渲染完成但 ${rendersDir} 没有输出。stdout 末尾:\n${stdout.slice(-300)}`,
    );
  }
  const mp4 = entries.find((f) => f.endsWith('.mp4'));
  if (!mp4) {
    throw new Error(
      `渲染完成但 renders/ 下没找到 .mp4。entries=${entries.join(',')}`,
    );
  }

  // 6. 移到 public/video/{postId}/short.mp4
  const outDir = path.join(process.cwd(), 'public', 'video', postId);
  await fs.mkdir(outDir, { recursive: true });
  const finalPath = path.join(outDir, 'short.mp4');
  await fs.rename(path.join(rendersDir, mp4), finalPath);

  // 7. 2026-05-16 v1 · 如果有 audioPathAbs(Minimax TTS 配音),ffmpeg 合成 MP4+MP3
  // -c:v copy: 视频流不重编(快)· -c:a aac: 音频转 aac · -shortest: 以短的为准
  if (audioPathAbs) {
    try {
      await fs.access(audioPathAbs);
      const mergedPath = path.join(outDir, 'short-with-audio.mp4');
      const mergeCmd =
        `ffmpeg -i ${JSON.stringify(finalPath)} -i ${JSON.stringify(audioPathAbs)} ` +
        `-c:v copy -c:a aac -shortest -y ${JSON.stringify(mergedPath)}`;
      await execAsync(mergeCmd, {
        maxBuffer: 1024 * 1024 * 10,
        timeout: 120_000,
      });
      // 替换原 mp4
      await fs.rename(mergedPath, finalPath);
      console.log(`[hyperframes] ✅ 已合成 MP4+音轨 (post=${postId})`);
    } catch (mergeErr) {
      // 合成失败不阻塞 — 留 无音 MP4 + 输出 warning
      console.error(`[hyperframes] ⚠️ 音视频合成失败 (post=${postId}):`, mergeErr);
    }
  }

  const stat = await fs.stat(finalPath);
  const ms = Date.now() - startMs;

  // 2026-05-24 v13 P0.1 · 视频成品走 storage adapter(本地仍 public/video/.../short.mp4)
  // ffmpeg 输出在本地 · 然后 storage.upload(读 buf 上传)
  // local 模式:upload 写到同样 public/video/ 路径(等价 · 无副作用)
  // OSS 模式:upload 上传到 OSS · finalPath 本地副本可后续清理
  const videoKey = `video/${postId}/short.mp4`;
  try {
    const { getStorage } = await import('@/lib/storage');
    const driver = getStorage().driver;
    if (driver !== 'local') {
      // 云存储模式:读本地 buf upload(local 模式 upload 跟 finalPath 是同一文件 · 不重写)
      const buf = await fs.readFile(finalPath);
      await getStorage().upload(videoKey, buf, { contentType: 'video/mp4' });
    }
  } catch (uploadErr) {
    // upload 失败不阻塞 · 本地仍有 mp4 · log 警告
    console.warn(`[hyperframes] storage.upload 失败 (post=${postId}):`, uploadErr);
  }

  // 工作目录可以删了(留着也行,占地方)
  // await fs.rm(workDir, { recursive: true, force: true }).catch(() => undefined);

  return {
    videoUrl: videoKey,
    videoPathAbs: finalPath,
    sizeBytes: stat.size,
    ms,
    durationSec: totalDuration,
  };
}

/**
 * 把 frames 数组转成 HTML + GSAP timeline JS
 *
 * 2026-05-17 v2 升级 · 每帧产出最多 4 个元素:
 *   - .clip-bg(img · 背景图 · 可选 · 有 frame.imageUrl 才出)
 *   - .clip-overlay(渐变蒙层 · 仅在有图时出 · 提升文字可读性)
 *   - .clip(原文字层 · 必出 · 加 has-bg/no-bg class 区分配色)
 *   - .caption(底部字幕 · 可选 · 仅在 frame.caption 有值时出)
 *
 * Timeline 加 Ken Burns:背景图整帧期间 scale 1.0→1.15 + x ±30 缓慢平移
 */
function buildFramesAndTimeline(frames: ShortVideoFrame[]): {
  framesHtml: string;
  timelineJs: string;
} {
  const htmlParts: string[] = [];
  const tlParts: string[] = [];
  let cursor = 0; // 累积起始时间(秒)

  for (let i = 0; i < frames.length; i++) {
    const f = frames[i];

    // 2026-05-19 v8 · screen_demo 分支(系统演示风)
    if (f.layout === 'screen_demo') {
      const { html, tl } = buildScreenDemoFrame(f, i, cursor);
      htmlParts.push(html);
      tlParts.push(tl);
      cursor += f.duration;
      continue;
    }

    // 现有 classic 逻辑
    const clipId = `frame-${i + 1}`;
    const bgId = `bg-${i + 1}`;
    const overlayId = `overlay-${i + 1}`;
    const capId = `cap-${i + 1}`;
    const dur = f.duration;
    const animation = f.animation || 'fade_scale';
    const hasBg = !!f.imageUrl;
    const bgFilename = hasBg ? path.basename(f.imageUrl as string) : '';
    const captionText = f.caption || ''; // 默认不显示 caption,LLM 指定 caption 才出
    const hasCaption = !!captionText;

    // ============ HTML ============
    const bgImgHtml = hasBg
      ? `        <img id="${bgId}" class="clip-bg" src="${escapeHtml(bgFilename)}" alt="" />\n`
      : '';
    const overlayHtml = hasBg
      ? `        <div id="${overlayId}" class="clip-overlay"></div>\n`
      : '';
    const big = escapeHtml(f.bigText);
    const small = f.smallText
      ? `<div class="small">${escapeHtml(f.smallText)}</div>`
      : '';
    const clipClass = hasBg ? 'clip has-bg' : 'clip no-bg';
    const captionHtml = hasCaption
      ? `        <div id="${capId}" class="caption">${escapeHtml(captionText)}</div>\n`
      : '';

    // 给 hyperframes 看的 data-* 在外层 wrapper(每帧整体一个 track)
    // 顺序:bg(底)→ overlay → clip 文字 → caption(顶)
    htmlParts.push(
      `      <div id="${clipId}-wrap" data-start="${cursor}" data-duration="${dur}" data-track-index="${i + 1}" style="position:absolute;top:0;left:0;width:100%;height:100%;">
${bgImgHtml}${overlayHtml}        <div id="${clipId}" class="${clipClass}">
          <div class="big">${big}</div>
          ${small}
        </div>
${captionHtml}      </div>`,
    );

    // ============ GSAP Timeline ============
    const fadeIn = Math.min(0.5, dur * 0.25);
    const fadeOut = Math.min(0.4, dur * 0.2);
    const fadeOutStart = cursor + dur - fadeOut;

    // 1) 背景图 fade in/out + Ken Burns(整帧缓慢平移 + 放大)
    if (hasBg) {
      // 入场 fade in
      tlParts.push(
        `      tl.fromTo("#${bgId}", { opacity: 0 }, { opacity: 1, duration: ${fadeIn}, ease: "power1.out" }, ${cursor});`,
      );
      // Ken Burns:整个帧时长内 scale + x 慢动
      const xDir = i % 2 === 0 ? 30 : -30; // 奇偶交替方向,视觉更动
      tlParts.push(
        `      tl.fromTo("#${bgId}", { scale: 1.0, x: ${-xDir} }, { scale: 1.15, x: ${xDir}, duration: ${dur}, ease: "none" }, ${cursor});`,
      );
      // 出场 fade out
      tlParts.push(
        `      tl.to("#${bgId}", { opacity: 0, duration: ${fadeOut}, ease: "power1.in" }, ${fadeOutStart});`,
      );

      // 2) 蒙层同步
      tlParts.push(
        `      tl.fromTo("#${overlayId}", { opacity: 0 }, { opacity: 1, duration: ${fadeIn}, ease: "power1.out" }, ${cursor});`,
      );
      tlParts.push(
        `      tl.to("#${overlayId}", { opacity: 0, duration: ${fadeOut}, ease: "power1.in" }, ${fadeOutStart});`,
      );
    }

    // 3) 文字层动画(老的 3 种动画沿用)
    if (animation === 'slide_up') {
      tlParts.push(
        `      tl.from("#${clipId}", { opacity: 0, y: 100, duration: ${fadeIn}, ease: "power2.out" }, ${cursor});`,
      );
      tlParts.push(
        `      tl.to("#${clipId}", { opacity: 1, duration: 0 }, ${cursor + fadeIn});`,
      );
      tlParts.push(
        `      tl.to("#${clipId}", { opacity: 0, y: -60, duration: ${fadeOut}, ease: "power2.in" }, ${fadeOutStart});`,
      );
    } else if (animation === 'pop') {
      tlParts.push(
        `      tl.from("#${clipId}", { opacity: 0, scale: 0.4, duration: ${fadeIn}, ease: "back.out(1.7)" }, ${cursor});`,
      );
      tlParts.push(
        `      tl.to("#${clipId}", { opacity: 1, duration: 0 }, ${cursor + fadeIn});`,
      );
      tlParts.push(
        `      tl.to("#${clipId}", { opacity: 0, scale: 1.3, duration: ${fadeOut}, ease: "power2.in" }, ${fadeOutStart});`,
      );
    } else {
      // fade_scale (default)
      tlParts.push(
        `      tl.from("#${clipId}", { opacity: 0, scale: 0.7, duration: ${fadeIn}, ease: "power2.out" }, ${cursor});`,
      );
      tlParts.push(
        `      tl.to("#${clipId}", { opacity: 1, duration: 0 }, ${cursor + fadeIn});`,
      );
      tlParts.push(
        `      tl.to("#${clipId}", { opacity: 0, scale: 1.15, duration: ${fadeOut}, ease: "power2.in" }, ${fadeOutStart});`,
      );
    }

    // 4) 字幕 fade in/out(比文字略晚出现,略早消失)
    if (hasCaption) {
      const capIn = cursor + Math.min(0.5, fadeIn + 0.2);
      const capOut = cursor + dur - Math.min(0.4, fadeOut + 0.1);
      tlParts.push(
        `      tl.fromTo("#${capId}", { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "power1.out" }, ${capIn});`,
      );
      tlParts.push(
        `      tl.to("#${capId}", { opacity: 0, duration: 0.3, ease: "power1.in" }, ${capOut});`,
      );
    }

    cursor += dur;
  }

  return {
    framesHtml: htmlParts.join('\n'),
    timelineJs: tlParts.join('\n'),
  };
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** 2026-05-19 v8 · escape JS 字符串(给 GSAP TextPlugin 的 text 字段用) */
function escapeJs(s: string): string {
  return s
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/'/g, "\\'")
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\t/g, '\\t');
}

/**
 * 2026-05-24 v13 · screen_demo 布局自适应(方案 D)
 *
 * 根据帧内容 detect 出最合适的 layoutVariant · CSS 用 [data-layout="x"] 选择器微调
 *
 * 8 种 variant:
 *   - classic-three:title + subtitle + window(默认 · 三件套)
 *   - title-window:只 title + window(subtitle 空)
 *   - subtitle-window:只 subtitle + window(title 空)
 *   - window-fullscreen:只 window(标题 + 小字都空)· 窗口几乎全屏
 *   - title-only-cover:只 title 没 window · 居中大字封面帧
 *   - text-emphasis:title + subtitle 居中 · 无 window
 *   - long-title:title > 18 字 · 缩字给标题更多空间
 *   - long-subtitle:subtitle > 50 字 · 缩字给说明更多空间
 *
 * 引导原则:
 *   - LLM prompt 不动 · 内容是什么样就什么布局
 *   - 服务端规则 · LLM 不操心
 *   - 永远不压字 · 永远给屏幕窗口足够空间
 */
export type ScreenDemoLayoutVariant =
  | 'classic-three'
  | 'title-window'
  | 'subtitle-window'
  | 'window-fullscreen'
  | 'title-only-cover'
  | 'text-emphasis'
  | 'long-title'
  | 'long-subtitle';

export function detectScreenDemoLayout(f: ShortVideoFrame): ScreenDemoLayoutVariant {
  const hasTitle = !!f.bigText?.trim();
  const hasSubtitle = !!f.smallText?.trim();
  const hasWindow = !!f.windowChrome;
  const titleLen = (f.bigText ?? '').length;
  const subtitleLen = (f.smallText ?? '').length;

  // 无窗口 · 退回纯文字布局
  if (!hasWindow) {
    if (hasTitle && hasSubtitle) return 'text-emphasis';
    if (hasTitle) return 'title-only-cover';
    return 'text-emphasis'; // 兜底:啥都没有 · 走 text-emphasis 不至于全空白
  }

  // 有窗口 · 决定文字怎么搭
  if (!hasTitle && !hasSubtitle) return 'window-fullscreen';
  if (hasTitle && !hasSubtitle) return 'title-window';
  if (!hasTitle && hasSubtitle) return 'subtitle-window';

  // 三件套 · 看长度决定是否激进
  // 阈值经验值:
  //   titleLen > 18 字:88px 字号 wrap > 2 行 · 启 long-title variant(缩 56px · 给 3 行)
  //   subtitleLen > 40 字:36px wrap > 2 行 · 启 long-subtitle variant(缩 32px · 给 4 行)
  if (titleLen > 18) return 'long-title';
  if (subtitleLen > 40) return 'long-subtitle';
  return 'classic-three';
}

/**
 * 2026-05-19 v8 · 构建 screen_demo 帧的 HTML + GSAP timeline
 * 共用 .mac-window 外壳 + 按 chrome 类型加 .browser-bar / .ide-window / .terminal-window / .chat-window / .iphone-frame
 *
 * 2026-05-24 v13 · wrapper div 加 data-layout · CSS 各 variant 微调
 */
function buildScreenDemoFrame(
  f: ShortVideoFrame,
  idx: number,
  cursor: number,
): { html: string; tl: string } {
  const wrapId = `sd-${idx + 1}`;
  const windowId = `sd-window-${idx + 1}`;
  const cursorId = `sd-cursor-${idx + 1}`;
  const rippleId = `sd-ripple-${idx + 1}`;
  const titleId = `sd-title-${idx + 1}`;
  const subtitleId = `sd-subtitle-${idx + 1}`;
  const dur = f.duration;
  const fadeIn = Math.min(0.4, dur * 0.15);
  const fadeOutStart = cursor + dur - 0.4;

  const chromeType = f.windowChrome?.type ?? 'mac_browser';
  const contentHtml = buildChromeContent(f, idx);

  // 整帧外层 wrapper(给 hyperframes 看的 data-* track)
  // 内部:title + subtitle(可选)+ mac_window(主画面)+ 鼠标光标 + 涟漪 + overlay callouts
  const titleHtml = f.bigText
    ? `        <div id="${titleId}" class="screen-demo-title">${escapeHtml(f.bigText)}</div>\n`
    : '';
  const subtitleHtml = f.smallText
    ? `        <div id="${subtitleId}" class="screen-demo-subtitle">${escapeHtml(f.smallText)}</div>\n`
    : '';

  // 浮动 callout 列表
  const overlays = f.overlay ?? [];
  const overlayHtml = overlays
    .map((ov, j) => {
      const ovId = `sd-ov-${idx + 1}-${j + 1}`;
      return `        <div id="${ovId}" class="overlay-callout pos-${ov.pos}">${escapeHtml(ov.text)}</div>`;
    })
    .join('\n');

  // mac_window 主体(按 chrome 类型分)
  const windowClass = `mac-window ${
    chromeType === 'mac_ide' ? 'ide-window'
      : chromeType === 'mac_terminal' ? 'terminal-window'
      : chromeType === 'mac_chat' ? 'chat-window'
      : chromeType === 'iphone_app' ? 'iphone-frame'
      : ''
  }`;
  const windowHtml = chromeType === 'iphone_app'
    ? `        <div id="${windowId}" class="iphone-frame"><div class="screen">${contentHtml}</div></div>`
    : `        <div id="${windowId}" class="${windowClass}">
          <div class="titlebar">
            <div class="traffic-light red"></div>
            <div class="traffic-light yellow"></div>
            <div class="traffic-light green"></div>
            <div class="titlebar-text">${escapeHtml(f.windowChrome?.title ?? '')}</div>
          </div>
          ${contentHtml}
        </div>`;

  // 鼠标光标(SVG inline · Mac 风格箭头)
  const cursorSvg = `<svg viewBox="0 0 32 36" xmlns="http://www.w3.org/2000/svg">
    <path d="M0 0 L0 26 L7 20 L11 32 L15 30 L11 18 L20 18 Z" fill="white" stroke="#1a1a1a" stroke-width="1.5"/>
  </svg>`;
  const cursorHtml = `        <div id="${cursorId}" class="cursor-pointer" style="transform: translate(100px, 800px);">${cursorSvg}</div>`;
  const rippleHtml = `        <div id="${rippleId}" class="click-ripple"></div>`;

  // 2026-05-24 v13 · 自适应布局 · 注入 data-layout 给 CSS variant 选择器用
  const layoutVariant = detectScreenDemoLayout(f);

  const html = `      <div id="${wrapId}" data-start="${cursor}" data-duration="${dur}" data-track-index="${idx + 1}" data-layout="${layoutVariant}" class="screen-demo-frame" style="position:absolute;top:0;left:0;width:100%;height:100%;">
${titleHtml}${subtitleHtml}${windowHtml}
${cursorHtml}
${rippleHtml}
${overlayHtml}
      </div>`;

  // ============ GSAP timeline ============
  const tlList: string[] = [];

  // 标题 fade in/out
  if (f.bigText) {
    tlList.push(
      `      tl.fromTo("#${titleId}", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: ${fadeIn}, ease: "power2.out" }, ${cursor});`,
    );
    tlList.push(
      `      tl.to("#${titleId}", { opacity: 0, duration: 0.3, ease: "power1.in" }, ${fadeOutStart});`,
    );
  }
  if (f.smallText) {
    tlList.push(
      `      tl.fromTo("#${subtitleId}", { opacity: 0, y: 20 }, { opacity: 0.85, y: 0, duration: ${fadeIn}, ease: "power2.out" }, ${cursor + 0.15});`,
    );
    tlList.push(
      `      tl.to("#${subtitleId}", { opacity: 0, duration: 0.3, ease: "power1.in" }, ${fadeOutStart});`,
    );
  }

  // mac_window 整体 fade in/out
  tlList.push(
    `      tl.fromTo("#${windowId}", { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: ${fadeIn}, ease: "power2.out" }, ${cursor + 0.1});`,
  );
  tlList.push(
    `      tl.to("#${windowId}", { opacity: 0, duration: 0.3, ease: "power1.in" }, ${fadeOutStart});`,
  );

  // 光标 fade in
  tlList.push(
    `      tl.to("#${cursorId}", { opacity: 1, duration: 0.2 }, ${cursor + 0.3});`,
  );

  // 操作时序(actions → GSAP)
  if (f.actions && f.actions.length > 0) {
    for (const a of f.actions) {
      const t = cursor + a.startSec;
      const sel = (s: string) => (s.startsWith('#') || s.startsWith('.') ? s : `#${s}`);
      switch (a.type) {
        case 'move_cursor':
          if (a.cursorTo) {
            tlList.push(
              `      tl.to("#${cursorId}", { x: ${a.cursorTo[0]}, y: ${a.cursorTo[1]}, duration: ${a.durationSec}, ease: "power2.inOut" }, ${t});`,
            );
          }
          break;
        case 'click':
          if (a.clickAt) {
            // 鼠标移到位 + 涟漪扩散
            tlList.push(
              `      tl.to("#${cursorId}", { x: ${a.clickAt[0]}, y: ${a.clickAt[1]}, duration: 0.2 }, ${t});`,
            );
            tlList.push(
              `      tl.set("#${rippleId}", { x: ${a.clickAt[0]}, y: ${a.clickAt[1]} }, ${t + 0.2});`,
            );
            tlList.push(
              `      tl.fromTo("#${rippleId}", { scale: 0.3, opacity: 1 }, { scale: 1.8, opacity: 0, duration: 0.5, ease: "power2.out" }, ${t + 0.2});`,
            );
          }
          break;
        case 'type':
          if (a.typeText && a.typeTarget) {
            tlList.push(
              `      tl.to("${sel(a.typeTarget)}", { text: "${escapeJs(a.typeText)}", duration: ${a.durationSec}, ease: "none" }, ${t});`,
            );
          }
          break;
        case 'scroll':
          if (a.scrollDelta && a.showTarget) {
            tlList.push(
              `      tl.to("${sel(a.showTarget)}", { scrollTop: ${a.scrollDelta}, duration: ${a.durationSec}, ease: "power1.inOut" }, ${t});`,
            );
          }
          break;
        case 'show':
          if (a.showTarget) {
            tlList.push(
              `      tl.fromTo("${sel(a.showTarget)}", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.4, ease: "power2.out" }, ${t});`,
            );
          }
          break;
        case 'hide':
          if (a.showTarget) {
            tlList.push(
              `      tl.to("${sel(a.showTarget)}", { opacity: 0, duration: 0.3 }, ${t});`,
            );
          }
          break;
        case 'switch_tab':
          // 浏览器 tab 切换:fade tabs + 切换 active class(简化 · 让所有 .browser-tab opacity 闪一下)
          tlList.push(
            `      tl.to(".browser-tab", { opacity: 0.6, duration: 0.2 }, ${t});`,
          );
          tlList.push(
            `      tl.to(".browser-tab", { opacity: 1, duration: 0.2 }, ${t + 0.2});`,
          );
          break;
        case 'wait':
          // 占位 · 无动画
          break;
      }
    }
  }

  // overlay callouts 时序
  for (let j = 0; j < overlays.length; j++) {
    const ov = overlays[j];
    const ovId = `sd-ov-${idx + 1}-${j + 1}`;
    const showAt = cursor + ov.showAtSec;
    const hideAt = showAt + ov.durationSec;
    tlList.push(
      `      tl.fromTo("#${ovId}", { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: 0.3, ease: "back.out(1.7)" }, ${showAt});`,
    );
    tlList.push(
      `      tl.to("#${ovId}", { opacity: 0, scale: 0.9, duration: 0.3, ease: "power1.in" }, ${hideAt});`,
    );
  }

  return { html, tl: tlList.join('\n') };
}

/** 根据 chrome 类型生成 mac_window 内部内容 HTML */
function buildChromeContent(f: ShortVideoFrame, idx: number): string {
  const ct = f.windowChrome?.type ?? 'mac_browser';
  const sc = f.screenContent ?? {};

  if (ct === 'mac_browser') {
    const url = f.windowChrome?.url ?? '';
    const tabsHtml = (f.windowChrome?.tabs ?? []).map((t, i) =>
      `<div class="browser-tab${i === (f.windowChrome?.activeTab ?? 0) ? ' active' : ''}" data-index="${i}">${escapeHtml(t.name)}</div>`,
    ).join('');
    const tabBarHtml = tabsHtml ? `<div class="browser-tabs">${tabsHtml}</div>` : '';
    // url 给一个固定 id(允许 actions 打字机往里写)
    return `${tabBarHtml}
          <div class="browser-bar">
            <div class="url-box" id="sd-url-${idx + 1}">${escapeHtml(url)}</div>
          </div>
          <div class="page-content" id="sd-page-${idx + 1}">${sc.pageHtml ?? ''}</div>`;
  }

  if (ct === 'mac_ide') {
    const files = (sc.files ?? []).map((file) =>
      `<div class="file${file.active ? ' active' : ''}">${escapeHtml(file.name)}</div>`,
    ).join('');
    // code 直接放(LLM 可能给 HTML 含 <span class="keyword">)
    return `<div class="sidebar">${files}</div>
          <div class="editor" id="sd-editor-${idx + 1}">${sc.code ?? ''}</div>`;
  }

  if (ct === 'mac_terminal') {
    const prefix = sc.promptPrefix ?? '$ ';
    const history = sc.outputHistory ? `${escapeHtml(sc.outputHistory)}\n` : '';
    return `<div class="terminal-body" id="sd-terminal-${idx + 1}">${history}<span class="prompt-prefix">${escapeHtml(prefix)}</span><span id="sd-cmd-${idx + 1}"></span><span class="typing-cursor"></span></div>`;
  }

  if (ct === 'mac_chat') {
    return `<div class="chat-body" id="sd-chat-${idx + 1}">${sc.pageHtml ?? ''}</div>`;
  }

  if (ct === 'iphone_app') {
    return sc.appBody ?? '';
  }

  return '';
}
