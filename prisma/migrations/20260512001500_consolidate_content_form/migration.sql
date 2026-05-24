-- 2026-05-12 大重构:5 种自媒体形式合并字段
-- 把 Post.mediaType (image|video) + Post.imageMode (cards|image2) 2×2 表达
-- 合并成 Post.contentForm 单字段(text / image_cards / image_ai / short_video / long_video)
--
-- 数据迁移规则(39 条数据):
--   image + cards   → image_cards   (35 条)
--   image + null    → image_cards   (兜底)
--   image + image2  → image_ai      (1 条)
--   video + *       → short_video   (3 条,默认归短视频,后续用户可改成 long_video)
--
-- 备份:/tmp/xhs-v3-backups/xhs_v2_pre_contentform_*.sql

-- 1) 新 enum
CREATE TYPE "ContentForm" AS ENUM ('text', 'image_cards', 'image_ai', 'short_video', 'long_video');

-- 2) Post 加新字段(允许 null,等数据迁移完再 set NOT NULL)
ALTER TABLE "Post" ADD COLUMN "contentForm" "ContentForm";
ALTER TABLE "Post" ADD COLUMN "scenePlan" JSONB;

-- 3) 数据迁移:39 条按规则填 contentForm
UPDATE "Post"
SET "contentForm" = CASE
    WHEN "mediaType" = 'video'                                              THEN 'short_video'::"ContentForm"
    WHEN "mediaType" = 'image' AND "imageMode" = 'image2'                   THEN 'image_ai'::"ContentForm"
    WHEN "mediaType" = 'image' AND ("imageMode" = 'cards' OR "imageMode" IS NULL) THEN 'image_cards'::"ContentForm"
    ELSE 'image_cards'::"ContentForm"
END;

-- 4) 兜底:确保所有行都填了
UPDATE "Post" SET "contentForm" = 'image_cards' WHERE "contentForm" IS NULL;

-- 5) set NOT NULL + 默认
ALTER TABLE "Post" ALTER COLUMN "contentForm" SET NOT NULL;
ALTER TABLE "Post" ALTER COLUMN "contentForm" SET DEFAULT 'image_cards';

-- 6) 删旧字段 + 旧索引 + 旧 enum
DROP INDEX IF EXISTS "Post_accountId_mediaType_status_idx";
ALTER TABLE "Post" DROP COLUMN "mediaType";
ALTER TABLE "Post" DROP COLUMN "imageMode";
DROP TYPE IF EXISTS "MediaType";

-- 7) 新索引(给选题阶段按 form 过滤用)
CREATE INDEX "Post_accountId_contentForm_status_idx"
  ON "Post"("accountId", "contentForm", "status");
