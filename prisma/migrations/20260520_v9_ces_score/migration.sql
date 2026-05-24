-- 2026-05-20 v9 P1.7 · CES 综合分
-- 公式: 点赞×1 + 收藏×1 + 评论×4 + 转发×4 + 关注×8

ALTER TABLE "PostMetrics" ADD COLUMN IF NOT EXISTS "cesScore" DOUBLE PRECISION;

-- 初始化:为所有已有 metrics 计算 cesScore
UPDATE "PostMetrics"
SET "cesScore" =
    COALESCE("likes", 0) * 1
  + COALESCE("saves", 0) * 1
  + COALESCE("comments", 0) * 4
  + COALESCE("shares", 0) * 4
  + COALESCE("follows", 0) * 8;
