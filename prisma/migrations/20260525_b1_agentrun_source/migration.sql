-- 2026-05-25 v3 Phase B 件套 ② P0 · AgentRun 加 source 字段
-- 入口追溯: 'chat' (主对话) | 'admin_debug' (admin 调试页) | 'api' (未来 API token 入口)
-- 旧数据保持 NULL，前端展示「未知入口」

ALTER TABLE "AgentRun" ADD COLUMN "source" TEXT;

-- 复合索引: 按 source 过滤 + 时间排序（trace viewer admin 列表用）
CREATE INDEX "AgentRun_source_createdAt_idx" ON "AgentRun"("source", "createdAt");
