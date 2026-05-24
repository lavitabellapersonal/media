-- 2026-05-24 v11 · 让 XhsTrendSnapshot.accountId 可空(支持全局 Top 20 热点)
-- 1. accountId 改 nullable
ALTER TABLE "XhsTrendSnapshot" ALTER COLUMN "accountId" DROP NOT NULL;
-- 2. 加 source + capturedAt 复合索引(让 cron / agent 查 global daily 更快)
CREATE INDEX "XhsTrendSnapshot_source_capturedAt_idx" ON "XhsTrendSnapshot"("source", "capturedAt");
