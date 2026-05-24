-- 2026-05-19 v8 视频架构重构 · Part 2/2:老 short_video / long_video post 数据迁移
-- 依赖前一个 migration `20260519_v8_video_unify` 已 commit('video' enum 值 + videoType 列 已就绪)
--
-- 迁移规则:
--   contentForm=short_video → contentForm=video, videoType=classic_text_overlay
--   contentForm=long_video  → contentForm=video, videoType=tools_list

UPDATE "Post"
SET "contentForm" = 'video'::"ContentForm",
    "videoType"   = 'classic_text_overlay'::"VideoType"
WHERE "contentForm" = 'short_video';

UPDATE "Post"
SET "contentForm" = 'video'::"ContentForm",
    "videoType"   = 'tools_list'::"VideoType"
WHERE "contentForm" = 'long_video';
