-- CreateEnum
CREATE TYPE "ChatStep" AS ENUM ('brief', 'mediaType', 'generate', 'media', 'publish', 'review');

-- CreateEnum
CREATE TYPE "ChatMsgType" AS ENUM ('user', 'assistant', 'thought', 'tool_call', 'tool_result', 'step_change');

-- CreateEnum
CREATE TYPE "ChatSessionStatus" AS ENUM ('active', 'done', 'abandoned');

-- CreateEnum
CREATE TYPE "ContentForm" AS ENUM ('text', 'image_cards', 'image_ai', 'video', 'short_video', 'long_video');

-- CreateEnum
CREATE TYPE "VideoType" AS ENUM ('classic_text_overlay', 'ppt_diagram', 'screen_demo', 'tools_list');

-- CreateEnum
CREATE TYPE "VideoRenderStatus" AS ENUM ('idle', 'queued', 'rendering', 'done', 'failed');

-- DropForeignKey
ALTER TABLE "PostMaterial" DROP CONSTRAINT "PostMaterial_postId_fkey";

-- DropForeignKey
ALTER TABLE "TopicSession" DROP CONSTRAINT "TopicSession_accountId_fkey";

-- AlterTable
ALTER TABLE "Account" DROP COLUMN "ctaFooter",
DROP COLUMN "footer",
DROP COLUMN "handle",
ADD COLUMN     "minimaxVoiceClonedAt" TIMESTAMP(3),
ADD COLUMN     "minimaxVoiceId" TEXT,
ADD COLUMN     "minimaxVoiceLabel" TEXT,
ADD COLUMN     "nicheKeywords" JSONB,
ADD COLUMN     "nicheKeywordsUpdatedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Post" DROP COLUMN "articleMode",
DROP COLUMN "imageStory",
DROP COLUMN "topicChatCompletedAt",
DROP COLUMN "topicChatError",
DROP COLUMN "topicChatJobId",
DROP COLUMN "topicChatStartedAt",
DROP COLUMN "topicChatStatus",
DROP COLUMN "topicMessages",
ADD COLUMN     "contentForm" "ContentForm" NOT NULL DEFAULT 'image_cards',
ADD COLUMN     "coverImagePrompt" TEXT,
ADD COLUMN     "coverImageUrl" TEXT,
ADD COLUMN     "imagePrompts" JSONB,
ADD COLUMN     "imageUrls" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "qualityScore" JSONB,
ADD COLUMN     "scenePlan" JSONB,
ADD COLUMN     "videoDurationSec" DOUBLE PRECISION,
ADD COLUMN     "videoProps" JSONB,
ADD COLUMN     "videoRenderError" TEXT,
ADD COLUMN     "videoRenderStatus" "VideoRenderStatus" NOT NULL DEFAULT 'idle',
ADD COLUMN     "videoRenderedAt" TIMESTAMP(3),
ADD COLUMN     "videoType" "VideoType",
ADD COLUMN     "videoUrl" TEXT,
ADD COLUMN     "voiceNarrationGeneratedAt" TIMESTAMP(3),
ADD COLUMN     "voiceNarrationLen" INTEGER,
ADD COLUMN     "voiceNarrationUrl" TEXT;

-- AlterTable
ALTER TABLE "PostMetrics" ADD COLUMN     "cesScore" DOUBLE PRECISION;

-- DropTable
DROP TABLE "ImagePromptLibraryItem";

-- DropTable
DROP TABLE "PostMaterial";

-- DropTable
DROP TABLE "TopicSession";

-- CreateTable
CREATE TABLE "InviteCode" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "createdByUserId" TEXT NOT NULL,
    "usedByUserId" TEXT,
    "usedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revoked" BOOLEAN NOT NULL DEFAULT false,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InviteCode_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ApiToken" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "revoked" BOOLEAN NOT NULL DEFAULT false,
    "lastUsedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ApiToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HumanSample" (
    "id" TEXT NOT NULL,
    "accountId" TEXT,
    "source" TEXT NOT NULL,
    "vertical" TEXT NOT NULL,
    "skeleton" TEXT,
    "openingStyle" TEXT,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "ces" DOUBLE PRECISION,
    "saves" INTEGER,
    "notes" TEXT,
    "manualVerified" BOOLEAN NOT NULL DEFAULT false,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HumanSample_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AgentRun" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "accountId" TEXT,
    "postId" TEXT,
    "goal" TEXT NOT NULL,
    "title" TEXT NOT NULL DEFAULT '新对话',
    "currentStep" "ChatStep" NOT NULL DEFAULT 'brief',
    "meta" JSONB NOT NULL DEFAULT '{}',
    "kind" TEXT NOT NULL DEFAULT 'orchestrator',
    "systemMsg" TEXT,
    "status" TEXT NOT NULL DEFAULT 'running',
    "pausedQuestion" JSONB,
    "finalAnswer" JSONB,
    "errorMsg" TEXT,
    "totalTokens" INTEGER NOT NULL DEFAULT 0,
    "totalMs" INTEGER NOT NULL DEFAULT 0,
    "totalCostUsd" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3),

    CONSTRAINT "AgentRun_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AgentStep" (
    "id" TEXT NOT NULL,
    "runId" TEXT NOT NULL,
    "index" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "toolName" TEXT,
    "input" JSONB,
    "output" JSONB,
    "tokens" INTEGER NOT NULL DEFAULT 0,
    "ms" INTEGER NOT NULL DEFAULT 0,
    "errorMsg" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AgentStep_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserPreference" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "scope" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "evidence" JSONB NOT NULL DEFAULT '[]',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserPreference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FeedbackEvent" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "runId" TEXT,
    "stepId" TEXT,
    "kind" TEXT NOT NULL,
    "payload" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FeedbackEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChatMessage" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "type" "ChatMsgType" NOT NULL,
    "content" TEXT,
    "toolName" TEXT,
    "toolInput" JSONB,
    "toolOutput" JSONB,
    "step" "ChatStep",
    "tokens" INTEGER NOT NULL DEFAULT 0,
    "ms" INTEGER NOT NULL DEFAULT 0,
    "errorMsg" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ChatMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChatSession" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "postId" TEXT,
    "title" TEXT NOT NULL DEFAULT '新对话',
    "currentStep" "ChatStep" NOT NULL DEFAULT 'brief',
    "status" "ChatSessionStatus" NOT NULL DEFAULT 'active',
    "meta" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ChatSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "XhsTrendSnapshot" (
    "id" TEXT NOT NULL,
    "accountId" TEXT,
    "source" TEXT NOT NULL DEFAULT 'user_paste',
    "titles" TEXT[],
    "rawText" TEXT,
    "query" TEXT,
    "capturedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "XhsTrendSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "InviteCode_code_key" ON "InviteCode"("code");

-- CreateIndex
CREATE INDEX "InviteCode_code_revoked_idx" ON "InviteCode"("code", "revoked");

-- CreateIndex
CREATE INDEX "InviteCode_createdByUserId_idx" ON "InviteCode"("createdByUserId");

-- CreateIndex
CREATE UNIQUE INDEX "ApiToken_tokenHash_key" ON "ApiToken"("tokenHash");

-- CreateIndex
CREATE INDEX "ApiToken_userId_idx" ON "ApiToken"("userId");

-- CreateIndex
CREATE INDEX "ApiToken_tokenHash_revoked_idx" ON "ApiToken"("tokenHash", "revoked");

-- CreateIndex
CREATE INDEX "HumanSample_vertical_manualVerified_enabled_idx" ON "HumanSample"("vertical", "manualVerified", "enabled");

-- CreateIndex
CREATE INDEX "HumanSample_accountId_idx" ON "HumanSample"("accountId");

-- CreateIndex
CREATE UNIQUE INDEX "AgentRun_postId_key" ON "AgentRun"("postId");

-- CreateIndex
CREATE INDEX "AgentRun_userId_createdAt_idx" ON "AgentRun"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "AgentRun_userId_status_idx" ON "AgentRun"("userId", "status");

-- CreateIndex
CREATE INDEX "AgentRun_accountId_idx" ON "AgentRun"("accountId");

-- CreateIndex
CREATE INDEX "AgentRun_postId_idx" ON "AgentRun"("postId");

-- CreateIndex
CREATE INDEX "AgentStep_runId_idx" ON "AgentStep"("runId");

-- CreateIndex
CREATE INDEX "AgentStep_toolName_idx" ON "AgentStep"("toolName");

-- CreateIndex
CREATE UNIQUE INDEX "AgentStep_runId_index_key" ON "AgentStep"("runId", "index");

-- CreateIndex
CREATE INDEX "UserPreference_userId_scope_idx" ON "UserPreference"("userId", "scope");

-- CreateIndex
CREATE UNIQUE INDEX "UserPreference_userId_scope_key_key" ON "UserPreference"("userId", "scope", "key");

-- CreateIndex
CREATE INDEX "FeedbackEvent_userId_kind_createdAt_idx" ON "FeedbackEvent"("userId", "kind", "createdAt");

-- CreateIndex
CREATE INDEX "FeedbackEvent_runId_idx" ON "FeedbackEvent"("runId");

-- CreateIndex
CREATE INDEX "ChatMessage_sessionId_createdAt_idx" ON "ChatMessage"("sessionId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ChatSession_postId_key" ON "ChatSession"("postId");

-- CreateIndex
CREATE INDEX "ChatSession_accountId_status_idx" ON "ChatSession"("accountId", "status");

-- CreateIndex
CREATE INDEX "ChatSession_userId_accountId_updatedAt_idx" ON "ChatSession"("userId", "accountId", "updatedAt");

-- CreateIndex
CREATE INDEX "XhsTrendSnapshot_accountId_capturedAt_idx" ON "XhsTrendSnapshot"("accountId", "capturedAt");

-- CreateIndex
CREATE INDEX "XhsTrendSnapshot_source_capturedAt_idx" ON "XhsTrendSnapshot"("source", "capturedAt");

-- CreateIndex
CREATE INDEX "Post_accountId_contentForm_status_idx" ON "Post"("accountId", "contentForm", "status");

-- AddForeignKey
ALTER TABLE "ApiToken" ADD CONSTRAINT "ApiToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgentRun" ADD CONSTRAINT "AgentRun_postId_fkey" FOREIGN KEY ("postId") REFERENCES "Post"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgentRun" ADD CONSTRAINT "AgentRun_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgentStep" ADD CONSTRAINT "AgentStep_runId_fkey" FOREIGN KEY ("runId") REFERENCES "AgentRun"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserPreference" ADD CONSTRAINT "UserPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FeedbackEvent" ADD CONSTRAINT "FeedbackEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChatMessage" ADD CONSTRAINT "ChatMessage_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "ChatSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChatSession" ADD CONSTRAINT "ChatSession_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChatSession" ADD CONSTRAINT "ChatSession_postId_fkey" FOREIGN KEY ("postId") REFERENCES "Post"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChatSession" ADD CONSTRAINT "ChatSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "XhsTrendSnapshot" ADD CONSTRAINT "XhsTrendSnapshot_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- ============================================================
-- 2026-05-24 v3 部署 · 重置 _prisma_migrations
-- 清空 v2 的 12 条迁移记录，阶段 2 用 prisma migrate resolve 重建 23 条 v3 记录
-- ============================================================
TRUNCATE "_prisma_migrations";
