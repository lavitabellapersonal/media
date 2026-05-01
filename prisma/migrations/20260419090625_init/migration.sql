-- CreateEnum
CREATE TYPE "PostStatus" AS ENUM ('brief', 'draft', 'polishing', 'ready', 'published', 'archived');

-- CreateEnum
CREATE TYPE "Skeleton" AS ENUM ('hpss-i', 'list', 'anti-tutorial', 'case-study');

-- CreateTable
CREATE TABLE "Account" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slogan" TEXT NOT NULL,
    "positioning" TEXT NOT NULL,
    "audience" TEXT NOT NULL,
    "voice" TEXT NOT NULL,
    "niches" TEXT[],
    "avoidList" TEXT[],
    "goals" TEXT NOT NULL,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Post" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "theme" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "tags" TEXT[],
    "info" TEXT,
    "status" "PostStatus" NOT NULL DEFAULT 'draft',
    "skeleton" "Skeleton",
    "publishedAt" TIMESTAMP(3),
    "postNotes" TEXT,
    "buildsOn" TEXT,
    "aigcLabeled" BOOLEAN NOT NULL DEFAULT false,
    "cards" JSONB NOT NULL,
    "brief" JSONB,
    "selfCheck" JSONB,
    "critic" JSONB,
    "screenshotExt" TEXT,
    "screenshotUpdatedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Post_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PostMetrics" (
    "postId" TEXT NOT NULL,
    "impressions" INTEGER,
    "views" INTEGER,
    "coverCtr" DOUBLE PRECISION,
    "likes" INTEGER,
    "comments" INTEGER,
    "saves" INTEGER,
    "follows" INTEGER,
    "shares" INTEGER,
    "avgWatchSeconds" DOUBLE PRECISION,
    "source" TEXT,
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PostMetrics_pkey" PRIMARY KEY ("postId")
);

-- CreateTable
CREATE TABLE "BannedWordsOverride" (
    "id" TEXT NOT NULL,
    "accountId" TEXT,
    "disabledWords" TEXT[],
    "severityOverrides" JSONB NOT NULL,
    "customWords" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BannedWordsOverride_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DailyInsight" (
    "id" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "topPerformers" TEXT[],
    "suggestions" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DailyInsight_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Account_isDefault_idx" ON "Account"("isDefault");

-- CreateIndex
CREATE INDEX "Post_accountId_status_idx" ON "Post"("accountId", "status");

-- CreateIndex
CREATE INDEX "Post_accountId_publishedAt_idx" ON "Post"("accountId", "publishedAt");

-- CreateIndex
CREATE UNIQUE INDEX "BannedWordsOverride_accountId_key" ON "BannedWordsOverride"("accountId");

-- CreateIndex
CREATE INDEX "DailyInsight_accountId_createdAt_idx" ON "DailyInsight"("accountId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "DailyInsight_date_accountId_key" ON "DailyInsight"("date", "accountId");

-- AddForeignKey
ALTER TABLE "Post" ADD CONSTRAINT "Post_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PostMetrics" ADD CONSTRAINT "PostMetrics_postId_fkey" FOREIGN KEY ("postId") REFERENCES "Post"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BannedWordsOverride" ADD CONSTRAINT "BannedWordsOverride_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DailyInsight" ADD CONSTRAINT "DailyInsight_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE CASCADE ON UPDATE CASCADE;
