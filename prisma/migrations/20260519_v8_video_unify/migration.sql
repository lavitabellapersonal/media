-- 2026-05-19 v8 视频架构重构 · Part 1/2:加 enum 值 + 新 enum + 新列
-- Part 2 在 20260519_v8_video_unify_data/migration.sql 做数据 UPDATE
--
-- 拆两个 migration 是因为 Postgres 限制:
--   ALTER TYPE ... ADD VALUE 新值必须在 transaction commit 之后才能在 UPDATE 中使用
--   单 migration 是单 transaction,所以 ADD VALUE + UPDATE 同 SQL 跑会报 55P04
--
-- 此 part 只做 schema 变更:
--   1. ContentForm enum 加 'video' 值
--   2. 创建 VideoType enum(4 种 videoType)
--   3. Post 加 videoType 列(nullable)

ALTER TYPE "ContentForm" ADD VALUE IF NOT EXISTS 'video';

-- VideoType enum(4 种 videoType)
DO $$ BEGIN
  CREATE TYPE "VideoType" AS ENUM (
    'classic_text_overlay',
    'ppt_diagram',
    'screen_demo',
    'tools_list'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- Post 加 videoType 列(可空 · app layer 校验 contentForm=video 时必填)
ALTER TABLE "Post" ADD COLUMN IF NOT EXISTS "videoType" "VideoType";
