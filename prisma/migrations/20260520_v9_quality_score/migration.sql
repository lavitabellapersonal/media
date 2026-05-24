-- 2026-05-20 v9 P0.6 · 发布前 9 维度评分器
-- 加 Post.qualityScore JSON 字段:存评分总分 / 9 维度明细 / 扣分原因 / 改写建议

ALTER TABLE "Post" ADD COLUMN IF NOT EXISTS "qualityScore" JSONB;
