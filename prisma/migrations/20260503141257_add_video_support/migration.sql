-- CreateEnum
CREATE TYPE "MediaType" AS ENUM ('image', 'video');

-- CreateEnum
CREATE TYPE "VideoRenderStatus" AS ENUM ('idle', 'queued', 'rendering', 'done', 'failed');

-- AlterTable
ALTER TABLE "Post" ADD COLUMN     "mediaType" "MediaType" NOT NULL DEFAULT 'image',
ADD COLUMN     "videoDurationSec" DOUBLE PRECISION,
ADD COLUMN     "videoProps" JSONB,
ADD COLUMN     "videoRenderError" TEXT,
ADD COLUMN     "videoRenderStatus" "VideoRenderStatus" NOT NULL DEFAULT 'idle',
ADD COLUMN     "videoRenderedAt" TIMESTAMP(3),
ADD COLUMN     "videoUrl" TEXT;

-- CreateIndex
CREATE INDEX "Post_accountId_mediaType_status_idx" ON "Post"("accountId", "mediaType", "status");
