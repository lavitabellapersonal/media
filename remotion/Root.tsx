import React from 'react';
import { Composition } from 'remotion';
import {
  XhsVideo,
  DEFAULT_VIDEO_PROPS,
  calcDurationInFrames,
  type VideoProps,
} from './XhsVideo';
import { XhsCoverStill, COVER_DEFAULT } from './XhsCoverStill';
// 2026-05-19 v8 · PPT 图解风视频(新 Composition)
import { PPTVideo, DEFAULT_PPT_PROPS, calcPPTDurationInFrames, type PPTScript } from './ppt/PPTVideo';

const FPS = 30;

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {/* tools_list 视频(原 long_video) · 多工具卡片清单 */}
      <Composition
        id="XhsVideo"
        component={XhsVideo as React.ComponentType<Record<string, unknown>>}
        durationInFrames={calcDurationInFrames(DEFAULT_VIDEO_PROPS, FPS)}
        fps={FPS}
        width={1080}
        height={1920}
        defaultProps={DEFAULT_VIDEO_PROPS satisfies VideoProps}
      />
      {/* 静态封面 · 图卡发布封面用 */}
      <Composition
        id="XhsCover"
        component={XhsCoverStill as unknown as React.ComponentType<Record<string, unknown>>}
        durationInFrames={1}
        fps={FPS}
        width={1080}
        height={1440} // 3:4 小红书双列瀑布流标准比例
        defaultProps={COVER_DEFAULT}
      />
      {/* 2026-05-19 v8 新 · PPT 图解风视频 · 5 种 diagram 模板 */}
      <Composition
        id="PPTVideo"
        component={PPTVideo as unknown as React.ComponentType<Record<string, unknown>>}
        durationInFrames={calcPPTDurationInFrames(DEFAULT_PPT_PROPS, FPS)}
        fps={FPS}
        width={1080}
        height={1920}
        defaultProps={DEFAULT_PPT_PROPS satisfies PPTScript}
      />
    </>
  );
};
