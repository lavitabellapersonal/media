/**
 * 2026-05-19 v8 视频架构重构 · contentForm/videoType 辅助函数
 *
 * 历史:
 *   v3.0 - v7 时期:contentForm 有 5 种(text/image_cards/image_ai/short_video/long_video)
 *   v8(2026-05-19):short_video + long_video 合并为 video · 加 videoType 4 种子类型
 *
 * 本文件提供「兼容判断」工具,新代码 + 老 post 数据(数据迁移前后)都能跑。
 */
import type { ContentForm, VideoType } from '@prisma/client';

/**
 * 判断「是视频形式」· 同时认 v8 新值 'video' 和 legacy 'short_video'/'long_video'
 * 用于:渲染分支、打包逻辑、UI 图标显示
 */
export function isVideoContentForm(contentForm: ContentForm | string | null | undefined): boolean {
  return (
    contentForm === 'video' ||
    contentForm === 'short_video' ||
    contentForm === 'long_video'
  );
}

/**
 * 推断 videoType(新 post 直接读 post.videoType · 老 post 按 contentForm legacy 值推断)
 * 用于:渲染管线分支、UI 图标显示
 */
export function inferVideoType(
  contentForm: ContentForm | string | null | undefined,
  videoType: VideoType | null | undefined,
): VideoType | null {
  if (videoType) return videoType;
  // legacy fallback
  if (contentForm === 'short_video') return 'classic_text_overlay';
  if (contentForm === 'long_video') return 'tools_list';
  return null;
}

/**
 * 判断 videoType 用哪个渲染引擎(Hyperframes vs Remotion)
 * - classic_text_overlay / screen_demo → Hyperframes(HTML+GSAP→MP4)
 * - ppt_diagram / tools_list           → Remotion(React→MP4)
 */
export function videoEngine(
  videoType: VideoType | null | undefined,
): 'hyperframes' | 'remotion' | null {
  if (videoType === 'classic_text_overlay' || videoType === 'screen_demo') return 'hyperframes';
  if (videoType === 'ppt_diagram' || videoType === 'tools_list') return 'remotion';
  return null;
}

/** UI 图标 + 标签映射(显示给用户) */
export const VIDEO_TYPE_META: Record<VideoType, { icon: string; label: string; short: string }> = {
  classic_text_overlay: { icon: '📰', label: '经典背景图风(故事/资讯/干货 · v6 三档)', short: '经典' },
  ppt_diagram:          { icon: '📊', label: 'PPT 图解风(干货/方法论 · 5 种 diagram)',  short: 'PPT' },
  screen_demo:          { icon: '💻', label: '系统演示风(教程/工具上手 · 4 种界面)',  short: '演示' },
  tools_list:           { icon: '🛠', label: '工具盘点风(N 个工具/方法 · 卡片清单)',  short: '盘点' },
};

/** contentForm UI 标签(给 ChatPreview/ChatSidebar 用) */
export const CONTENT_FORM_LABEL: Record<string, string> = {
  text:        '📝 纯文字',
  image_cards: '🖼 图卡',
  image_ai:    '🎨 AI 图',
  video:       '🎬 视频',
  // legacy
  short_video: '🎬 短视频(legacy)',
  long_video:  '🎥 长视频(legacy)',
};
